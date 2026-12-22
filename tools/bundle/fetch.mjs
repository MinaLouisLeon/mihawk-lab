#!/usr/bin/env node
// Downloads the pinned tools, checks their SHA-256 checksums and unpacks them into
// apps/desktop/resources/, then installs the pinned board cores with the bundled
// arduino-cli (D-014, D-025). Nothing it writes is committed.
//
// Usage: node tools/bundle/fetch.mjs [--platform win32-x64|darwin-arm64|darwin-x64|linux-x64] [--skip-cores]

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..", "..");
const outDir = join(root, "apps", "desktop", "resources");
const cacheDir = join(here, ".cache");
const versions = JSON.parse(readFileSync(join(here, "versions.json"), "utf8"));

const argIndex = process.argv.indexOf("--platform");
const platform = argIndex > 0 ? process.argv[argIndex + 1] : `${process.platform}-${process.arch}`;

async function download(url, sha256) {
  mkdirSync(cacheDir, { recursive: true });
  const file = join(cacheDir, url.split("/").pop());
  if (!existsSync(file)) {
    console.log(`Downloading ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const actual = createHash("sha256").update(readFileSync(file)).digest("hex");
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
    // Use Windows' own tar.exe by full path, so a GNU tar from Git Bash is never picked up.
    const tar = process.platform === "win32" ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe") : "tar";
    execFileSync(tar, ["-xf", file, "-C", dest], { stdio: "inherit" });
  }
}

async function main() {
  console.log(`Bundling tools for ${platform} into ${outDir}`);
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
    console.log(`  ${name} ${tool.version}: ok`);
  }

  if (process.argv.includes("--skip-cores")) return console.log("Skipping board cores.");

  // Board cores, installed into a portable data folder next to arduino-cli.
  const exe = join(outDir, "arduino-cli", platform.startsWith("win32") ? "arduino-cli.exe" : "arduino-cli");
  const dataDir = join(outDir, "arduino-data");
  const config = join(outDir, "arduino-cli.yaml");
  const { additionalUrls, platforms } = versions.cores;
  writeFileSync(
    config,
    [
      "board_manager:",
      "  additional_urls:",
      ...additionalUrls.map((u) => `    - ${u}`),
      "directories:",
      `  data: ${JSON.stringify(dataDir)}`,
      `  downloads: ${JSON.stringify(join(cacheDir, "arduino-downloads"))}`,
      `  user: ${JSON.stringify(join(outDir, "arduino-user"))}`,
      "",
    ].join("\n"),
  );
  const cli = (...args) => execFileSync(exe, ["--config-file", config, ...args], { stdio: "inherit" });
  cli("core", "update-index");
  for (const [id, core] of Object.entries(platforms)) {
    if (id.startsWith("$")) continue;
    cli("core", "install", `${id}@${core.version}`);
  }
  console.log("Done.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
