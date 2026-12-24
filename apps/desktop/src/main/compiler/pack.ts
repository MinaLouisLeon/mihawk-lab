// The compiler pack this app is built for (D-026). The version and tag are those of
// tools/bundle/versions.json. The checksums are pinned here once the packs are built; until then
// nothing is downloaded or installed.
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

export const PACK: Pack = { version: "1", releaseTag: "compiler-v1", files: {} };

export const RELEASES = "https://github.com/MinaLouisLeon/mihawk-lab/releases/download";

/** The longest path inside the pack, measured on pack 1 for Windows. */
export const LONGEST_INSIDE = 224;

export const packName = (pack: Pack, platform: string) => `mihawk-compiler-${pack.version}-${platform}.tar.gz`;
