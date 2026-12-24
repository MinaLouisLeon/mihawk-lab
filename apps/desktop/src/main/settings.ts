// What the app remembers on this computer: its name for the hubs (D-028 point 37), each hub's secret
// key (point 33), encrypted by the system where it can, and a chosen compiler folder (D-026).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export interface Secrets {
  isEncryptionAvailable(): boolean;
  encryptString(text: string): Buffer;
  decryptString(data: Buffer): string;
}

interface Saved {
  computerName?: string;
  compilerFolder?: string;
  hubs?: Record<string, { key: string; encrypted: boolean }>;
}

export class Settings {
  private saved: Saved = {};

  constructor(
    private file: string,
    private secrets: Secrets,
    private hostname: string,
  ) {
    try {
      this.saved = (JSON.parse(readFileSync(file, "utf8")) as Saved) ?? {};
    } catch {
      // nothing saved yet
    }
  }

  computerName(): string {
    return this.saved.computerName || this.hostname;
  }

  /** An empty name goes back to the computer's own. */
  setComputerName(name: string): void {
    this.saved.computerName = name.trim() || undefined;
    this.write();
  }

  compilerFolder(): string | undefined {
    return this.saved.compilerFolder || undefined;
  }

  setCompilerFolder(folder: string | null): void {
    this.saved.compilerFolder = folder ?? undefined;
    this.write();
  }

  knownHubs(): string[] {
    return Object.keys(this.saved.hubs ?? {});
  }

  key(hub: string): string | undefined {
    const entry = this.saved.hubs?.[hub];
    if (!entry) return undefined;
    try {
      return entry.encrypted ? this.secrets.decryptString(Buffer.from(entry.key, "base64")) : entry.key;
    } catch {
      return undefined; // the hub asks "Connect?" again
    }
  }

  setKey(hub: string, key: string): void {
    const encrypted = this.secrets.isEncryptionAvailable();
    const stored = encrypted ? this.secrets.encryptString(key).toString("base64") : key;
    this.saved.hubs = { ...this.saved.hubs, [hub]: { key: stored, encrypted } };
    this.write();
  }

  private write(): void {
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify(this.saved, null, 2));
  }
}
