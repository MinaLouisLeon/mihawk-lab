// Where the compiler files go, and what can be wrong with a folder (D-026).
import { existsSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CompilerErrorCode } from "../../shared/compiler";

export function defaultRoot(platform: string, env: Record<string, string | undefined>, home: string): string {
  if (platform === "win32") return path.win32.join(env.LOCALAPPDATA || path.win32.join(home, "AppData", "Local"), "Mihawk Lab", "compiler");
  if (platform === "darwin") return path.posix.join(home, "Library", "Application Support", "Mihawk Lab", "compiler");
  return path.posix.join(env.XDG_DATA_HOME || path.posix.join(home, ".local", "share"), "mihawk-lab", "compiler");
}

/** The folder itself, or the nearest one above it that is there. */
export function existing(folder: string): string {
  let at = folder;
  while (!existsSync(at) && path.dirname(at) !== at) at = path.dirname(at);
  return at;
}

export function canWrite(folder: string): boolean {
  const probe = path.join(folder, `.mihawk-write-${process.pid}`);
  try {
    writeFileSync(probe, "");
    rmSync(probe);
    return true;
  } catch {
    return false;
  }
}

export interface Check {
  platform: string;
  chosen: boolean;
  longest: number;
  canWrite?: (folder: string) => boolean;
}

export function folderProblems(folder: string, { platform, chosen, longest, canWrite: write = canWrite }: Check): CompilerErrorCode[] {
  if (!existsSync(path.parse(folder).root)) return ["drive-not-connected"];
  const problems: CompilerErrorCode[] = [];
  if (/\p{Script=Arabic}/u.test(folder)) problems.push("arabic-letters");
  // Windows stops at 260 letters. Only for a chosen folder: the learner can't change the default one.
  if (platform === "win32" && chosen && folder.length + 1 + longest >= 260) problems.push("path-too-long");
  const there = existing(folder);
  if (!statSync(there).isDirectory()) problems.push("failed");
  else if (!write(there)) problems.push("needs-admin");
  return problems;
}
