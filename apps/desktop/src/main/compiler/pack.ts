// The compiler pack this app is built for (D-026). The version and tag come from
// tools/bundle/versions.json when the app is built. The checksums are pinned here once the packs are
// built; until then nothing is downloaded or installed.
import { readFileSync } from "node:fs";
import path from "node:path";

export interface PackFile {
  sha256: string;
  size: number; // bytes of the pack file
  unpackedSize: number;
}

export interface Pack {
  version: string;
  releaseTag: string;
  files: Partial<Record<string, PackFile>>; // by platform, for example "win32-x64"
}

const FILES: Pack["files"] = {};

export function builtPack(): Pack {
  const built = JSON.parse(readFileSync(path.join(__dirname, "pack-version.json"), "utf8")) as Pick<Pack, "version" | "releaseTag">;
  return { ...built, files: FILES };
}

export const RELEASES = "https://github.com/MinaLouisLeon/mihawk-lab/releases/download";

/** The longest path inside the pack, measured on the Windows files with the ESP32-S3 libraries. */
export const LONGEST_INSIDE = 226;

export const packName = (pack: Pack, platform: string) => `mihawk-compiler-${pack.version}-${platform}.tar.gz`;
