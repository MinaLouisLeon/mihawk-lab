// What the app's two sides share about project files (D-029 points 8 and 13). Each error has a
// sentence in the translation files.
export const PROJECT_ENDING = ".mihawkLab";

export const PROJECT_ERRORS = ["project-damaged", "project-newer", "project-not-found", "no-name", "picture-mode", "no-space", "save-failed", "failed"] as const;
export type ProjectErrorCode = (typeof PROJECT_ERRORS)[number];

export type ProjectMode = "picture" | "block" | "phone"; // phone: a phone page (D-029 point 16)

/** project.json. `id` is the hidden ID that finds the project's slot on the hub. */
export interface ProjectInfo {
  format: number;
  name: string;
  id: string;
  kit: number;
  mode: ProjectMode;
  board: string;
  [more: string]: unknown;
}

export interface Project {
  info: ProjectInfo;
  /** The other files in the project, by their path inside it, for example "web/index.html". */
  files: Record<string, Uint8Array>;
}

export interface OpenedProject {
  path: string;
  project: Project;
}

export interface ProjectEntry {
  path: string;
  modified: number;
  info?: ProjectInfo;
  error?: ProjectErrorCode; // shown, not hidden, so nobody thinks the project is gone
}

export type NewProject = Pick<ProjectInfo, "name" | "kit" | "mode" | "board">;

export type ProjectResult<T> = { ok: true; value: T } | { ok: false; error: ProjectErrorCode };

/** `window.projects` in the screens. */
export interface ProjectApi {
  list(): Promise<ProjectResult<ProjectEntry[]>>;
  create(project: NewProject): Promise<ProjectResult<OpenedProject>>;
  open(path: string): Promise<ProjectResult<OpenedProject>>;
  /** The file gets the new name too, so the path changes. */
  rename(path: string, name: string): Promise<ProjectResult<OpenedProject>>;
  copy(path: string): Promise<ProjectResult<OpenedProject>>;
  /** To the recycle bin. */
  remove(path: string): Promise<ProjectResult<void>>;
  /** Call it after every change; the app saves a moment later. */
  change(path: string, project: Project): Promise<ProjectResult<void>>;
  /** Saves now what is waiting. */
  flush(): Promise<ProjectResult<void>>;
  onSaveError(listener: (failed: { path: string; error: ProjectErrorCode }) => void): () => void;
}
