// The projects in Documents/Mihawk Lab, saved automatically (D-029 point 8). A save writes a new file
// beside the old one and then swaps them, so a save that stops halfway leaves the old file.
import { randomUUID } from "node:crypto";
import { mkdir, open, readdir, readFile, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import {
  PROJECT_ENDING,
  type NewProject,
  type OpenedProject,
  type Project,
  type ProjectEntry,
  type ProjectErrorCode,
} from "../../shared/project";
import { FORMAT, pack, ProjectError, unpack, unpackInfo } from "./format";

export function projectErrorCode(error: unknown): ProjectErrorCode {
  if (error instanceof ProjectError) return error.code;
  const code = (error as { code?: string } | null)?.code;
  if (code === "ENOSPC") return "no-space";
  if (code === "ENOENT") return "project-not-found";
  return "failed";
}

const asProjectError = (error: unknown): never => {
  throw new ProjectError(projectErrorCode(error));
};

const isProject = (file: string) => file.toLowerCase().endsWith(PROJECT_ENDING.toLowerCase());

/** A file name from a project's name, in any language, that every system accepts. */
export function fileName(name: string): string {
  let clean = name
    .normalize("NFC")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[ .]+|[ .]+$/g, "");
  // Short enough for any system, without cutting a letter in two.
  let short = "";
  for (const { segment } of new Intl.Segmenter().segment(clean)) {
    if (Buffer.byteLength(short + segment) > 150) break;
    short += segment;
  }
  clean = short.replace(/[ .]+$/g, "") || "project";
  return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(clean) ? `_${clean}` : clean;
}

export interface StoreOptions {
  folder: string;
  delayMs?: number; // quiet time before a save
  longestMs?: number; // a change is never older than this when saved
  onSaveError?: (path: string, error: ProjectErrorCode) => void;
  write?: (file: string, data: Uint8Array) => Promise<void>;
  trash(file: string): Promise<void>; // to the recycle bin
}

// Written through to the disk before the swap.
async function writeNew(file: string, data: Uint8Array): Promise<void> {
  const handle = await open(file, "wx");
  try {
    await handle.writeFile(data);
    await handle.sync();
  } finally {
    await handle.close();
  }
}

export class ProjectStore {
  private known = new Map<string, { id: string; mode: string }>(); // opened or made in this run
  private waiting = new Map<string, { project: Project; since: number; timer?: NodeJS.Timeout }>();
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private options: StoreOptions) {}

  async list(): Promise<ProjectEntry[]> {
    await mkdir(this.options.folder, { recursive: true });
    const names = (await readdir(this.options.folder)).filter(isProject);
    const entries = await Promise.all(
      names.map(async (name): Promise<ProjectEntry> => {
        const file = path.join(this.options.folder, name);
        const modified = (await stat(file).catch(() => null))?.mtimeMs ?? 0;
        try {
          return { path: file, modified, info: unpackInfo(await readFile(file)) };
        } catch (error) {
          return { path: file, modified, error: projectErrorCode(error) };
        }
      }),
    );
    return entries.sort((a, b) => b.modified - a.modified);
  }

  create({ name, kit, mode, board }: NewProject): Promise<OpenedProject> {
    return this.turn(async () => {
      const project: Project = { info: { format: FORMAT, name: name?.trim(), id: randomUUID(), kit, mode, board }, files: {} };
      const data = pack(project);
      const where = await this.free(name);
      await this.save(where, data);
      this.known.set(where, { id: project.info.id, mode });
      return { path: where, project };
    });
  }

  open(file: string): Promise<OpenedProject> {
    return this.turn(async () => {
      const where = this.inside(file);
      const project = await this.newest(where);
      this.known.set(where, { id: project.info.id, mode: project.info.mode });
      return { path: where, project };
    });
  }

  /** The file gets the new name too (D-029 point 17). */
  rename(file: string, name: string): Promise<OpenedProject> {
    return this.turn(async () => {
      const where = this.inside(file);
      const old = await this.newest(where);
      const project: Project = { ...old, info: { ...old.info, name: name.trim() } };
      const data = pack(project);
      const to = await this.free(name, where);
      // Only small and capital letters changed: for most systems that is the same file.
      if (to.toLowerCase() === where.toLowerCase()) {
        if (to !== where) await rename(where, to);
        await this.save(to, data);
      } else {
        await this.save(to, data);
        try {
          await rm(where, { force: true });
        } catch (error) {
          await rm(to, { force: true });
          throw error;
        }
      }
      this.forget(where);
      this.known.set(to, { id: project.info.id, mode: project.info.mode });
      return { path: to, project };
    });
  }

  /** "Dancer" gives "Dancer (2)". It is a new project, so it gets its own place on the hub. */
  copy(file: string): Promise<OpenedProject> {
    return this.turn(async () => {
      const old = await this.newest(this.inside(file));
      const base = old.info.name.replace(/ \(\d+\)$/, "");
      const taken = await this.taken();
      let n = 2;
      while (taken.has(`${fileName(`${base} (${n})`)}${PROJECT_ENDING}`.toLowerCase())) n++;
      const name = `${base} (${n})`;
      const project: Project = { ...old, info: { ...old.info, name, id: randomUUID() } };
      const where = await this.free(name);
      await this.save(where, pack(project));
      this.known.set(where, { id: project.info.id, mode: project.info.mode });
      return { path: where, project };
    });
  }

  /** Damaged files too. */
  remove(file: string): Promise<void> {
    return this.turn(async () => {
      const where = this.inside(file);
      await stat(where).catch(asProjectError);
      await this.options.trash(where);
      this.forget(where);
    });
  }

  /** Takes the newest state of an open project and saves it a moment later. */
  change(file: string, project: Project): void {
    const where = this.inside(file);
    const known = this.known.get(where);
    if (!known || project.info.id !== known.id) throw new ProjectError("failed");
    if (known.mode !== project.info.mode && !(known.mode === "picture" && project.info.mode === "block")) throw new ProjectError("picture-mode"); // D-029 point 2
    pack({ info: project.info, files: {} }); // says now what is wrong with it
    known.mode = project.info.mode;
    const before = this.waiting.get(where);
    clearTimeout(before?.timer);
    const since = before?.since ?? Date.now();
    const { delayMs = 1000, longestMs = 5000 } = this.options;
    const wait = Math.max(0, Math.min(delayMs, since + longestMs - Date.now()));
    const timer = setTimeout(() => void this.saveWaiting(where).catch(() => {}), wait);
    this.waiting.set(where, { project, since, timer });
  }

  get unsaved(): boolean {
    return this.waiting.size > 0;
  }

  /** Saves everything that waits. Fails with the first error. */
  async flush(): Promise<void> {
    const results = await Promise.allSettled([...this.waiting.keys()].map((file) => this.saveWaiting(file)));
    await this.chain;
    const failed = results.find((r) => r.status === "rejected");
    if (failed) throw failed.reason;
  }

  // What waits to be saved is newer than the file.
  private async newest(where: string): Promise<Project> {
    return this.waiting.get(where)?.project ?? unpack(await readFile(where).catch(asProjectError));
  }

  private forget(where: string): void {
    clearTimeout(this.waiting.get(where)?.timer);
    this.waiting.delete(where);
    this.known.delete(where);
  }

  private async taken(): Promise<Set<string>> {
    await mkdir(this.options.folder, { recursive: true });
    return new Set((await readdir(this.options.folder)).map((n) => n.toLowerCase()));
  }

  // Two projects may have one name: the second file gets a number. `own`: the file that gets a new name.
  private async free(name: string, own?: string): Promise<string> {
    const taken = await this.taken();
    if (own) taken.delete(path.basename(own).toLowerCase());
    const base = fileName(name);
    let file = `${base}${PROJECT_ENDING}`;
    for (let n = 2; taken.has(file.toLowerCase()); n++) file = `${base} (${n})${PROJECT_ENDING}`;
    return path.join(this.options.folder, file);
  }

  private saveWaiting(file: string): Promise<void> {
    return this.turn(async () => {
      const entry = this.waiting.get(file);
      if (!entry) return;
      clearTimeout(entry.timer);
      try {
        await this.save(file, pack(entry.project));
      } catch (error) {
        const code = projectErrorCode(error);
        const shown = code === "no-space" ? code : "save-failed";
        this.options.onSaveError?.(file, shown);
        throw new ProjectError(shown); // it stays waiting, for the next change or flush
      }
      if (this.waiting.get(file) === entry) this.waiting.delete(file);
    });
  }

  private async save(file: string, data: Uint8Array): Promise<void> {
    await mkdir(path.dirname(file), { recursive: true });
    const work = path.join(path.dirname(file), `.saving-${randomUUID()}.tmp`);
    try {
      await (this.options.write ?? writeNew)(work, data);
      for (let tries = 1; ; tries++) {
        try {
          await rename(work, file);
          break;
        } catch (error) {
          // Windows: a virus scanner may hold the file for a moment.
          if (tries >= 5) throw error;
          await new Promise((done) => setTimeout(done, 100));
        }
      }
    } finally {
      await rm(work, { force: true }).catch(() => {});
    }
  }

  // Only project files in our folder are read or written for the screens.
  private inside(file: string): string {
    const where = path.resolve(file);
    if (path.relative(this.options.folder, path.dirname(where)) !== "" || !isProject(where)) throw new ProjectError("project-not-found");
    return where;
  }

  // One after the other, so two saves never meet.
  private turn<T>(work: () => Promise<T>): Promise<T> {
    const next = this.chain.then(work);
    this.chain = next.catch(() => {});
    return next;
  }
}
