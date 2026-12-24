#!/usr/bin/env node
// Builds the compiler files for one platform (D-014, D-025, D-026):
//   1. downloads arduino-cli and clangd and checks their SHA-256 checksums;
//   2. installs the pinned ESP32 and AVR cores with that arduino-cli;
//   3. removes the parts for chips we do not use and the files whose paths are too long
//      for Windows (versions.json: cores.keep and cores.remove);
//   4. installs the pinned Arduino libraries of our firmware (not part of the pack);
//   5. with --pack, packs the result into one file for a GitHub Release.
//
// Everything goes into downloaded-sources/ (git-ignored). Downloads are kept there
// and reused, so nothing is downloaded again until versions.json changes.
//
// Usage: node tools/bundle/fetch.mjs [--platform win32-x64|darwin-arm64|darwin-x64|linux-x64] [--pack]

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..", "..");
const sources = join(root, "downloaded-sources");
const archives = join(sources, "archives");
const versions = JSON.parse(readFileSync(join(here, "versions.json"), "utf8"));

const argIndex = process.argv.indexOf("--platform");
const platform = argIndex > 0 ? process.argv[argIndex + 1] : `${process.platform}-${process.arch}`;
const makePack = process.argv.includes("--pack");
const outDir = join(sources, "compiler", platform);
const windowsTar = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
// Use Windows' own tar.exe by full path, so a GNU tar from Git Bash is never picked up.
const tar = process.platform === "win32" ? windowsTar : "tar";

/** A fingerprint of everything that goes into the pack, so a finished build is never redone. */
const fingerprint = createHash("sha256")
  .update(JSON.stringify({ platform, tools: versions.tools, cores: versions.cores, pack: versions.pack }))
  .digest("hex");

function sha256File(file) {
  return new Promise((ok, fail) => {
    const hash = createHash("sha256");
    createReadStream(file)
      .on("data", (d) => hash.update(d))
      .on("end", () => ok(hash.digest("hex")))
      .on("error", fail);
  });
}

async function download(url, sha256) {
  mkdirSync(archives, { recursive: true });
  const file = join(archives, url.split("/").pop());
  if (existsSync(file)) {
    console.log(`  using downloaded ${file.split(/[\\/]/).pop()}`);
  } else {
    console.log(`  downloading ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const actual = await sha256File(file);
  if (actual !== sha256) {
    rmSync(file);
    throw new Error(`Checksum mismatch for ${url}\n  expected ${sha256}\n  got      ${actual}`);
  }
  return file;
}

function extract(file, dest) {
  mkdirSync(dest, { recursive: true });
  if (file.endsWith(".zip") && process.platform === "linux") {
    execFileSync("unzip", ["-q", "-o", file, "-d", dest], { stdio: "inherit" });
  } else {
    // bsdtar on Windows and macOS reads both .zip and .tar.gz
    execFileSync(tar, ["-xf", file, "-C", dest], { stdio: "inherit" });
  }
}

async function installTools() {
  for (const [name, tool] of Object.entries(versions.tools)) {
    if (!tool.version) {
      console.warn(`Skipping ${name}: no version pinned yet.`);
      continue;
    }
    const entry = tool.downloads[platform];
    if (!entry) throw new Error(`${name} ${tool.version} has no download for ${platform}`);
    if (!/^[0-9a-f]{64}$/.test(entry.sha256 ?? "")) throw new Error(`${name}: missing SHA-256 for ${platform}`);
    const dest = join(outDir, name);
    rmSync(dest, { recursive: true, force: true });
    extract(await download(entry.url, entry.sha256), dest);
    console.log(`${name} ${tool.version}: ok`);
  }
}

function installCores() {
  const exe = join(outDir, "arduino-cli", platform.startsWith("win32") ? "arduino-cli.exe" : "arduino-cli");
  // Machine-specific settings: written next to the pack, never put inside it.
  const config = join(sources, `arduino-cli-${platform}.yaml`);
  const { additionalUrls, platforms } = versions.cores;
  writeFileSync(
    config,
    [
      "board_manager:",
      "  additional_urls:",
      ...additionalUrls.map((u) => `    - ${u}`),
      "directories:",
      `  data: ${JSON.stringify(join(outDir, "arduino-data"))}`,
      `  downloads: ${JSON.stringify(join(archives, "arduino"))}`,
      `  user: ${JSON.stringify(join(sources, "arduino-user"))}`,
      "",
    ].join("\n"),
  );
  const cli = (...args) => execFileSync(exe, ["--config-file", config, ...args], { stdio: "inherit" });
  cli("core", "update-index");
  for (const [id, core] of Object.entries(platforms)) {
    if (id.startsWith("$")) continue;
    cli("core", "install", `${id}@${core.version}`);
    console.log(`${id} ${core.version}: ok`);
  }
}

/** Our firmware's Arduino libraries, at the pinned versions. They are not part of the pack (D-026). */
function installLibraries() {
  const exe = join(outDir, "arduino-cli", platform.startsWith("win32") ? "arduino-cli.exe" : "arduino-cli");
  const config = join(sources, `arduino-cli-${platform}.yaml`);
  const wanted = Object.entries(versions.libraries).filter(([name]) => !name.startsWith("$"));
  const missing = wanted.filter(([name, { version }]) => {
    const info = join(sources, "arduino-user", "libraries", name, "library.properties");
    return !existsSync(info) || !readFileSync(info, "utf8").split(/\r?\n/).includes(`version=${version}`);
  });
  if (missing.length) {
    const cli = (...args) => execFileSync(exe, ["--config-file", config, "lib", ...args], { stdio: "inherit" });
    cli("update-index");
    cli("install", "--no-deps", ...missing.map(([name, { version }]) => `${name}@${version}`));
  }
  console.log(`Arduino libraries: ${wanted.map(([name, { version }]) => `${name} ${version}`).join(", ")}`);
}

/** Removes every core tool that is not on the keep list (D-026: only the chips our boards use). */
function prune() {
  const packages = join(outDir, "arduino-data", "packages");
  for (const [vendor, keep] of Object.entries(versions.cores.keep)) {
    if (keep === "*") continue;
    const toolsDir = join(packages, vendor, "tools");
    if (!existsSync(toolsDir)) continue;
    for (const tool of readdirSync(toolsDir)) {
      if (!keep.includes(tool)) {
        rmSync(join(toolsDir, tool), { recursive: true, force: true });
        console.log(`  removed ${vendor}/${tool} (not used by our boards)`);
      }
    }
  }
}

/** The files and folders below `folder` that match a path in which `*` stands for any part of one name. */
function matching(folder, pattern) {
  const [first, ...rest] = pattern.split("/");
  const name = new RegExp(`^${first.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`);
  const found = (existsSync(folder) ? readdirSync(folder) : []).filter((n) => name.test(n)).map((n) => join(folder, n));
  return rest.length ? found.flatMap((f) => (statSync(f).isDirectory() ? matching(f, rest.join("/")) : [])) : found;
}

/** Removes the files we do not use whose paths are too long for Windows (D-026). */
function removeLongPaths() {
  for (const [vendor, patterns] of Object.entries(versions.cores.remove)) {
    if (vendor.startsWith("$")) continue;
    const toolsDir = join(outDir, "arduino-data", "packages", vendor, "tools");
    for (const pattern of patterns) {
      const found = matching(toolsDir, pattern);
      for (const f of found) rmSync(f, { recursive: true, force: true });
      console.log(`  removed ${found.length} × ${vendor}/${pattern}`);
    }
  }
}

/** Stops when a path is too long: with the app's folder in front, Windows could not write the file (D-026). */
function checkLongestPath() {
  const longest = readdirSync(outDir, { recursive: true }).reduce((a, b) => (b.length > a.length ? b : a), "");
  console.log(`Longest path inside: ${longest.length} letters`);
  if (longest.length > versions.cores.longestPath) {
    throw new Error(`A path has ${longest.length} letters; at most ${versions.cores.longestPath} are allowed:\n  ${longest}`);
  }
}

async function pack() {
  const packsDir = join(sources, "packs");
  mkdirSync(packsDir, { recursive: true });
  const name = `mihawk-compiler-${versions.pack.version}-${platform}.tar.gz`;
  const file = join(packsDir, name);
  console.log(`Packing ${name}`);
  execFileSync(tar, ["-czf", file, "-C", outDir, "."], { stdio: "inherit" });
  const sha256 = await sha256File(file);
  writeFileSync(`${file}.sha256`, `${sha256}  ${name}\n`);
  console.log(`  ${file}\n  sha256 ${sha256}`);
}

async function main() {
  const stamp = join(outDir, "pack.json");
  const done = existsSync(stamp) && JSON.parse(readFileSync(stamp, "utf8")).fingerprint === fingerprint;

  if (done) {
    console.log(`Compiler files for ${platform} are up to date in ${outDir}`);
  } else {
    console.log(`Building compiler files for ${platform} in ${outDir}`);
    rmSync(stamp, { force: true });
    await installTools();
    installCores();
    prune();
    removeLongPaths();
    checkLongestPath();
    writeFileSync(
      stamp,
      JSON.stringify(
        {
          pack: versions.pack.version,
          platform,
          fingerprint,
          tools: Object.fromEntries(Object.entries(versions.tools).map(([k, v]) => [k, v.version])),
          cores: Object.fromEntries(
            Object.entries(versions.cores.platforms)
              .filter(([k]) => !k.startsWith("$"))
              .map(([k, v]) => [k, v.version]),
          ),
        },
        null,
        2,
      ) + "\n",
    );
  }

  installLibraries();
  if (makePack) await pack();
  console.log("Done.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
