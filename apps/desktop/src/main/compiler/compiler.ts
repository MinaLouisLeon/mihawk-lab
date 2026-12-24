// The compiler files: checked at start, downloaded with resume, or installed from a file (D-026).
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, open, rename, rm, stat, statfs } from "node:fs/promises";
import path from "node:path";
import type { CompilerErrorCode, CompilerProgress, CompilerStatus } from "../../shared/compiler";
import { existing, folderProblems } from "./folders";
import { LONGEST_INSIDE, packName, type Pack, type PackFile } from "./pack";

export class CompilerError extends Error {
  constructor(readonly code: CompilerErrorCode) {
    super(code);
  }
}

export function compilerErrorCode(error: unknown): CompilerErrorCode {
  if (error instanceof CompilerError) return error.code;
  const { code, name } = (error ?? {}) as { code?: string; name?: string };
  if (name === "AbortError") return "cancelled";
  if (code === "ENOSPC") return "no-space";
  if (code === "EACCES" || code === "EPERM" || code === "EROFS") return "needs-admin";
  return "failed";
}

export interface CompilerOptions {
  platform: string; // "win32-x64"
  pack: Pack;
  releases: string; // address of the releases
  defaultRoot: string;
  folder: { compilerFolder(): string | undefined; setCompilerFolder(folder: string | null): void };
  freeBytes?: (folder: string) => Promise<number>;
  canWrite?: (folder: string) => boolean;
  progress?: (progress: CompilerProgress) => void;
}

const free = async (folder: string) => {
  const { bavail, bsize } = await statfs(folder);
  return bavail * bsize;
};

const sizeOf = async (file: string) => (await stat(file).catch(() => null))?.size ?? 0;

async function sha256(file: string, signal: AbortSignal): Promise<string> {
  const hash = createHash("sha256");
  for await (const piece of createReadStream(file, { signal })) hash.update(piece as Buffer);
  return hash.digest("hex");
}

/** Are the files of this pack version there, all of them? */
export function isComplete(folder: string, version: string, platform: string): boolean {
  const exe = platform.startsWith("win32") ? ".exe" : "";
  try {
    const stamp = JSON.parse(readFileSync(path.join(folder, "pack.json"), "utf8")) as { pack?: string; platform?: string };
    if (stamp.pack !== version || stamp.platform !== platform) return false;
    const clangd = readdirSync(path.join(folder, "clangd")).some((d) => existsSync(path.join(folder, "clangd", d, "bin", `clangd${exe}`)));
    return (
      clangd &&
      existsSync(path.join(folder, "arduino-cli", `arduino-cli${exe}`)) &&
      ["esp32", "arduino"].every((vendor) => existsSync(path.join(folder, "arduino-data", "packages", vendor, "hardware")))
    );
  } catch {
    return false;
  }
}

export class CompilerFiles {
  private running: AbortController | undefined;

  constructor(private options: CompilerOptions) {}

  status(): CompilerStatus {
    const { platform, pack, defaultRoot, folder, canWrite } = this.options;
    const chosen = folder.compilerFolder();
    const where = path.join(chosen ?? defaultRoot, pack.version);
    return {
      ready: isComplete(where, pack.version, platform),
      version: pack.version,
      folder: where,
      chosen: chosen !== undefined,
      published: pack.files[platform] !== undefined,
      problems: folderProblems(where, { platform, chosen: chosen !== undefined, longest: LONGEST_INSIDE, canWrite }),
    };
  }

  setFolder(folder: string | null): CompilerStatus {
    if (this.running) throw new CompilerError("busy");
    if (folder !== null && !path.isAbsolute(folder)) throw new CompilerError("failed");
    this.options.folder.setCompilerFolder(folder);
    return this.status();
  }

  cancel(): void {
    this.running?.abort();
  }

  /** Downloads the pack. An interrupted download goes on where it stopped. */
  download(): Promise<CompilerStatus> {
    return this.work(async (file, folder, signal) => {
      const { platform, pack, releases } = this.options;
      const part = path.join(path.dirname(folder), `${packName(pack, platform)}.part`);
      if ((await sizeOf(part)) > file.size) await rm(part);
      await this.needSpace(folder, file.size - (await sizeOf(part)) + file.unpackedSize);
      if ((await sizeOf(part)) < file.size) await this.fetch(`${releases}/${pack.releaseTag}/${packName(pack, platform)}`, part, file.size, signal);
      await this.check(part, file, signal).catch(async (error) => {
        if (compilerErrorCode(error) === "bad-pack") await rm(part);
        throw error;
      });
      await this.unpack(part, folder, signal);
      await rm(part);
    });
  }

  /** Installs a pack file, for example from a USB stick. */
  installFromFile(source: string): Promise<CompilerStatus> {
    return this.work(async (file, folder, signal) => {
      await this.check(source, file, signal);
      await this.needSpace(folder, file.unpackedSize);
      await this.unpack(source, folder, signal);
    });
  }

  private async work(job: (file: PackFile, folder: string, signal: AbortSignal) => Promise<void>): Promise<CompilerStatus> {
    if (this.running) throw new CompilerError("busy");
    const running = (this.running = new AbortController());
    try {
      const { folder, problems } = this.status();
      const file = this.options.pack.files[this.options.platform];
      if (!file) throw new CompilerError("pack-not-published");
      if (problems.length) throw new CompilerError(problems[0]!);
      await mkdir(path.dirname(folder), { recursive: true });
      await job(file, folder, running.signal);
    } catch (error) {
      throw new CompilerError(running.signal.aborted ? "cancelled" : compilerErrorCode(error));
    } finally {
      this.running = undefined;
    }
    return this.status();
  }

  private async needSpace(folder: string, bytes: number): Promise<void> {
    if ((await (this.options.freeBytes ?? free)(existing(folder))) < bytes) throw new CompilerError("no-space");
  }

  private async fetch(url: string, part: string, size: number, signal: AbortSignal): Promise<void> {
    let have = await sizeOf(part);
    let response: Response;
    try {
      response = await fetch(url, { signal, headers: have ? { Range: `bytes=${have}-` } : {} });
    } catch {
      throw new CompilerError("download-failed");
    }
    // 206: the rest. 200: the server sends everything again.
    const rest = response.status === 206 && response.headers.get("content-range")?.startsWith(`bytes ${have}-`);
    if (!response.body || (!rest && response.status !== 200)) throw new CompilerError("download-failed");
    if (!rest) have = 0;
    const file = await open(part, rest ? "a" : "w");
    try {
      for await (const piece of response.body) {
        await file.write(piece);
        have += piece.length;
        if (have > size) throw new CompilerError("bad-pack");
        this.options.progress?.({ step: "download", fraction: have / size });
      }
    } catch (error) {
      if (error instanceof CompilerError || (error as { code?: string }).code === "ENOSPC") throw error;
      throw new CompilerError("download-failed"); // what arrived stays for next time
    } finally {
      await file.close();
      if (have > size) await rm(part);
    }
    if (have < size) throw new CompilerError("download-failed");
  }

  private async check(file: string, pinned: PackFile, signal: AbortSignal): Promise<void> {
    this.options.progress?.({ step: "check" });
    if ((await sizeOf(file)) !== pinned.size || (await sha256(file, signal)) !== pinned.sha256) throw new CompilerError("bad-pack");
  }

  // Into a work folder first, so the real one is complete or not there.
  private async unpack(file: string, folder: string, signal: AbortSignal): Promise<void> {
    // Only our own files are ever replaced: the learner may have chosen any folder.
    if (existsSync(folder) && readdirSync(folder).length && !existsSync(path.join(folder, "pack.json"))) throw new CompilerError("folder-not-empty");
    // A short name: Windows limits how long the paths inside may be.
    const work = path.join(path.dirname(folder), `${path.basename(folder)}.mhk`);
    await rm(work, { recursive: true, force: true });
    await mkdir(work);
    try {
      this.options.progress?.({ step: "unpack" });
      // The system's own tar; on Windows by its full path, so no other one is picked up.
      const tar = process.platform === "win32" ? path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe") : "tar";
      await new Promise<void>((done, fail) =>
        execFile(tar, ["-xzf", file, "-C", work], { signal, maxBuffer: 1 << 20 }, (error, _out, words) =>
          error ? fail(/no space/i.test(words) ? new CompilerError("no-space") : error) : done(),
        ),
      );
      if (!isComplete(work, this.options.pack.version, this.options.platform)) throw new CompilerError("bad-pack");
      await rm(folder, { recursive: true, force: true });
      await rename(work, folder);
    } finally {
      await rm(work, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}
