// Compiles a learner's program for the hub (D-014 stack 5, D-026). The hub library is ready-made
// (scripts/ready-library.mjs) and says by itself which board and settings it was made for.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { compilerErrorCode, CompilerError } from "./compiler";

interface Ready {
  fqbn: string;
  properties: string[];
}

export interface ProgramCompilerOptions {
  /** The compiler files, or undefined while they are missing. */
  files(): string | undefined;
  ready: string; // the ready-made hub library in the app
  exe: string; // "arduino-cli.exe"
  run?: (exe: string, args: string[], signal: AbortSignal) => Promise<void>;
}

// The ESP32 files start this script in a way that breaks when the folder has a space, and ours is in
// "Mihawk Lab". This starts it so that Windows keeps the path in one piece.
const SPACE_IN_PATH = 'tools.configure_link_libs.cmd=cmd /c call "{runtime.platform.path}\\tools\\configure_link_libs.cmd"';

const DONE = "compiled.txt"; // a program was compiled here with this library, by this version of the pack
const workFolder = (files: string) => path.join(path.dirname(files), "work");

const runTool = (exe: string, args: string[], signal: AbortSignal) =>
  new Promise<void>((done, fail) =>
    execFile(exe, args, { signal, windowsHide: true, maxBuffer: 64 << 20 }, (error, _out, words) => {
      if (!error) return done();
      if (error.name !== "AbortError") console.error(words); // our blocks always compile, so this is for us
      fail(error);
    }),
  );

export class ProgramCompiler {
  private running: AbortController | undefined;
  private preparing: { stop: AbortController; done: Promise<void> } | undefined;
  private libraryChecked = false;

  constructor(private options: ProgramCompilerOptions) {}

  cancel(): void {
    this.running?.abort();
  }

  /** The app closes. */
  close(): void {
    this.preparing?.stop.abort();
  }

  /** The first program takes long, because the board's own files are compiled too. This does it before
   *  the learner needs it (D-029 point 22). */
  async getReady(cpp: string): Promise<void> {
    const files = this.options.files();
    if (!files || this.running) return;
    const stop = new AbortController();
    this.preparing ??= {
      stop,
      done: (async () => {
        await this.library(workFolder(files));
        if ((await readFile(path.join(workFolder(files), DONE), "utf8").catch(() => "")) !== path.basename(files)) await this.build(files, cpp, stop.signal);
      })()
        .catch((error) => void console.error(error)) // "Save to robot" says what is wrong
        .finally(() => (this.preparing = undefined)),
    };
    await this.preparing.done;
  }

  /** Gives the file for the hub's card. */
  async compile(cpp: string): Promise<Uint8Array> {
    if (this.running) throw new CompilerError("busy");
    const files = this.options.files();
    if (!files) throw new CompilerError("no-files");
    const { signal } = (this.running = new AbortController());
    try {
      if (this.preparing) await Promise.race([this.preparing.done, new Promise((done) => signal.addEventListener("abort", done))]);
      signal.throwIfAborted();
      return await this.build(files, cpp, signal);
    } catch (error) {
      throw new CompilerError(signal.aborted ? "cancelled" : compilerErrorCode(error));
    } finally {
      this.running = undefined;
    }
  }

  private async build(files: string, cpp: string, signal: AbortSignal): Promise<Uint8Array> {
    // Always the same folders, and never cleared: so the board's own files are compiled only once.
    const work = workFolder(files);
    const sketch = path.join(work, "program");
    const build = path.join(work, "build");
    const output = path.join(build, "program.ino.bin");
    await mkdir(sketch, { recursive: true });
    await mkdir(build, { recursive: true });
    const libraries = await this.library(work);
    const config = path.join(work, "arduino-cli.yaml");
    await writeFile(config, settings(files, work));
    await writeFile(path.join(sketch, "program.ino"), cpp);
    await rm(output, { force: true }); // never an older program
    const { fqbn, properties } = JSON.parse(await readFile(path.join(this.options.ready, "settings.json"), "utf8")) as Ready;
    const args = ["--config-file", config, "compile", "--fqbn", fqbn, "--libraries", libraries];
    if (process.platform === "win32") properties.push(SPACE_IN_PATH);
    for (const property of properties) args.push("--build-property", property);
    args.push("--build-path", build, sketch);
    signal.throwIfAborted();
    await (this.options.run ?? runTool)(path.join(files, "arduino-cli", this.options.exe), args, signal);
    const program = await readFile(output);
    await writeFile(path.join(work, DONE), path.basename(files));
    return program;
  }

  // The library goes next to the compiler files. The app's own folder can have Arabic letters, which the
  // compiler can't use, or change its place, and then everything would be compiled again.
  private async library(work: string): Promise<string> {
    const from = path.join(this.options.ready, "libraries");
    const to = path.join(work, "libraries");
    if (this.libraryChecked && existsSync(to)) return to;
    const hash = createHash("sha256");
    for (const file of ["library.properties", "src/Mihawk.h", "src/esp32s3/libMihawk.a"]) hash.update(await readFile(path.join(from, "Mihawk", file)));
    const now = hash.digest("hex");
    const stamp = path.join(work, "library.txt");
    if ((await readFile(stamp, "utf8").catch(() => "")) !== now || !existsSync(to)) {
      await rm(stamp, { force: true });
      await rm(path.join(work, DONE), { force: true });
      await rm(to, { recursive: true, force: true });
      await cp(from, to, { recursive: true });
      await writeFile(stamp, now);
    }
    this.libraryChecked = true;
    return to;
  }
}

const settings = (files: string, work: string) =>
  [
    "directories:",
    `  data: ${JSON.stringify(path.join(files, "arduino-data"))}`,
    `  downloads: ${JSON.stringify(path.join(work, "downloads"))}`,
    `  user: ${JSON.stringify(path.join(work, "user"))}`,
    "build_cache:",
    `  path: ${JSON.stringify(path.join(work, "cache"))}`,
    "updater:",
    "  enable_notification: false",
    "",
  ].join("\n");
