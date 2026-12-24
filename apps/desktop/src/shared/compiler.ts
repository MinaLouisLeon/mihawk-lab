// What the app's two sides share about the compiler files (D-026). Each error has a sentence in the
// translation files.
export const COMPILER_ERRORS = [
  "pack-not-published", "no-space", "download-failed", "bad-pack", "needs-admin", "drive-not-connected",
  "arabic-letters", "path-too-long", "folder-not-empty", "busy", "no-files", "cancelled", "failed",
] as const;
export type CompilerErrorCode = (typeof COMPILER_ERRORS)[number];

export interface CompilerStatus {
  ready: boolean; // the files are there and complete
  version: string; // of the compiler pack
  folder: string; // where this version is, or goes
  chosen: boolean; // the folder was set in Settings
  published: boolean; // this app knows the pack's checksum for this computer
  problems: CompilerErrorCode[]; // with the folder
}

export interface CompilerProgress {
  step: "download" | "check" | "unpack";
  fraction?: number;
}

export type CompilerResult<T = CompilerStatus> = { ok: true; value: T } | { ok: false; error: CompilerErrorCode };

/** `window.compiler` in the screens. */
export interface CompilerApi {
  status(): Promise<CompilerResult>;
  download(): Promise<CompilerResult>;
  /** Asks for the file. */
  installFromFile(): Promise<CompilerResult>;
  /** Ends the download, the installation, or the compiling. */
  cancel(): Promise<void>;
  /** Makes the program file for the hub from C++. */
  compile(cpp: string): Promise<CompilerResult<Uint8Array>>;
  /** After the files are installed: compiles a small program, so the first "Save to robot" is quick
   *  (D-029 point 22). Ends at once when that is already done. */
  getReady(cpp: string): Promise<void>;
  /** Asks for the folder. */
  chooseFolder(): Promise<CompilerResult>;
  defaultFolder(): Promise<CompilerResult>;
  onProgress(listener: (progress: CompilerProgress) => void): () => void;
}
