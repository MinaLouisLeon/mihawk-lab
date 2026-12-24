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

const FILES: Pack["files"] = {
  "win32-x64": { sha256: "eed97e8c94085a8368130f3f93bcef16c78b34501d5f4f96cacb6ac1ee881bef", size: 771_308_294, unpackedSize: 2_488_776_900 },
};

export function builtPack(): Pack {
  const built = JSON.parse(readFileSync(path.join(__dirname, "pack-version.json"), "utf8")) as Pick<Pack, "version" | "releaseTag">;
  return { ...built, files: FILES };
}

export const RELEASES = "https://github.com/MinaLouisLeon/mihawk-lab/releases/download";

/** The longest path inside the pack, measured on the Windows files with the ESP32-S3 libraries. */
export const LONGEST_INSIDE = 175;

export const packName = (pack: Pack, platform: string) => `mihawk-compiler-${pack.version}-${platform}.tar.gz`;
