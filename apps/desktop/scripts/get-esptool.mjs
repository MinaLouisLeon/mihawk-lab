// Brings esptool, which writes the hub's firmware and ships inside the app (D-029 point 9), into
// downloaded-sources/esptool/<platform>/ (git-ignored). A download that is already there is used again (D-026).
// Usage: node scripts/get-esptool.mjs [--platform win32-x64|darwin-arm64|darwin-x64|linux-x64]
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

// The same version, files and checksums as in the ESP32 core 4.0.0 (tools/bundle/versions.json).
const VERSION = "5.3.1";
const FILES = {
  "win32-x64": ["windows-amd64.zip", "2b4a73c45db27426685896f64ce3e557f63a64f43cc100cb65c0cc3486af96d3"],
  "darwin-arm64": ["macos-arm64.tar.gz", "f63f7203d88cfe4c17aea34d6cf82769458ce204e49a05816c6384c2d299e6ca"],
  "darwin-x64": ["macos-amd64.tar.gz", "f8ec4fcaf7d79845a0e8ad60b24be9f584d8fe03f341b5ad4ec0df0ec855e670"],
  "linux-x64": ["linux-amd64.tar.gz", "e9cc641f8e4a0b644b52836d7a6b59f3c6d3261213c5ccc41f8f3c3035d06aa4"],
};

const at = process.argv.indexOf("--platform");
const platform = at > 0 ? process.argv[at + 1] : `${process.platform}-${process.arch}`;
if (!FILES[platform]) throw new Error(`No esptool for ${platform}`);
const [ending, sha256] = FILES[platform];
const name = `esptool-v${VERSION}-${ending}`;

const sources = resolve(import.meta.dirname, "../../../downloaded-sources");
const out = join(sources, "esptool", platform);
const exe = platform.startsWith("win32") ? "esptool.exe" : "esptool";
const done = join(out, "version.txt");
if (existsSync(done) && readFileSync(done, "utf8") === VERSION && existsSync(join(out, exe))) process.exit(0);

// arduino-cli may have downloaded it already, for the compiler pack.
const places = [join(sources, "archives", "arduino", "packages", name), join(sources, "archives", name)];
let archive = places.find(existsSync);
if (!archive) {
  const url = `https://github.com/espressif/esptool/releases/download/v${VERSION}/${name}`;
  console.log(`Downloading ${url}`);
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  mkdirSync(join(sources, "archives"), { recursive: true });
  archive = places[1];
  writeFileSync(`${archive}.part`, Buffer.from(await answer.arrayBuffer()));
  renameSync(`${archive}.part`, archive);
}
if (createHash("sha256").update(readFileSync(archive)).digest("hex") !== sha256) throw new Error(`Wrong checksum: ${archive}`);

// Windows' own tar by its full path: Git's tar doesn't read .zip.
const tar = process.platform === "win32" ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe") : "tar";
const folder = `esptool-${ending.replace(/\.(zip|tar\.gz)$/, "")}`;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
execFileSync(tar, ["-xf", archive, "-C", out, "--strip-components", "1", ...[exe, "LICENSE", "README.md"].map((file) => `${folder}/${file}`)], { stdio: "inherit" });
if (!platform.startsWith("win32")) chmodSync(join(out, exe), 0o755);
// GPL: the source is offered with the program (D-002, D-014).
writeFileSync(
  join(out, "SOURCE.txt"),
  `esptool ${VERSION} is a separate program, by Espressif Systems and others.\nLicence: GNU General Public License, version 2 or later. See LICENSE.\nSource code: https://github.com/espressif/esptool/tree/v${VERSION}\n`,
);
writeFileSync(done, VERSION);
console.log(`esptool ${VERSION} for ${platform} in ${out}`);
