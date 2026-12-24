#!/usr/bin/env node
// Checks for new releases of the pinned compiler files and changes nothing (D-026).
// Switching to a new release happens only when the owner confirms it:
//
//   pnpm bundle:check                     list pinned and latest versions
//   pnpm bundle:check --switch <name>     pin the latest release of <name>
//
// <name> is arduino-cli, clangd, esp32:esp32, arduino:avr, LovyanGFX, lvgl or NimBLE-Arduino.
// Switching updates the version and checksums in versions.json and raises the pack version, so
// the next `pnpm bundle:tools` builds a new pack. The three libraries are not in the pack. Set GITHUB_TOKEN to avoid API rate limits.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const versionsFile = join(here, "versions.json");
const versions = JSON.parse(readFileSync(versionsFile, "utf8"));

const repos = {
  "arduino-cli": "arduino/arduino-cli",
  clangd: "clangd/clangd",
  "esp32:esp32": "espressif/arduino-esp32",
  "arduino:avr": "arduino/ArduinoCore-avr",
  LovyanGFX: "lovyan03/LovyanGFX",
  lvgl: "lvgl/lvgl",
  "NimBLE-Arduino": "h2zero/NimBLE-Arduino",
};

async function github(path) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "mihawk-lab-bundle" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${path}`);
  return res.json();
}

const latest = (name) => github(`repos/${repos[name]}/releases/latest`);
const clean = (tag) => tag.replace(/^v/, "");

function pinned(name) {
  return versions.tools[name]?.version ?? versions.cores.platforms[name]?.version ?? versions.libraries[name]?.version;
}

async function newArduinoCli(release) {
  const v = clean(release.tag_name);
  const base = `https://github.com/arduino/arduino-cli/releases/download/${release.tag_name}`;
  const res = await fetch(`${base}/${v}-checksums.txt`);
  if (!res.ok) throw new Error(`No checksums file for arduino-cli ${v}`);
  const sums = Object.fromEntries(
    (await res.text())
      .trim()
      .split("\n")
      .map((line) => line.trim().split(/\s+/).reverse()),
  );
  const files = {
    "win32-x64": `arduino-cli_${v}_Windows_64bit.zip`,
    "darwin-arm64": `arduino-cli_${v}_macOS_ARM64.tar.gz`,
    "darwin-x64": `arduino-cli_${v}_macOS_64bit.tar.gz`,
    "linux-x64": `arduino-cli_${v}_Linux_64bit.tar.gz`,
  };
  return Object.fromEntries(
    Object.entries(files).map(([p, f]) => {
      if (!sums[f]) throw new Error(`No checksum for ${f}`);
      return [p, { url: `${base}/${f}`, sha256: sums[f] }];
    }),
  );
}

function newClangd(release) {
  const v = release.tag_name;
  const asset = (os) => {
    const a = release.assets.find((x) => x.name === `clangd-${os}-${v}.zip`);
    if (!a?.digest?.startsWith("sha256:")) throw new Error(`No checksum for clangd-${os}-${v}.zip`);
    return { url: a.browser_download_url, sha256: a.digest.slice(7) };
  };
  return { "win32-x64": asset("windows"), "darwin-arm64": asset("mac"), "darwin-x64": asset("mac"), "linux-x64": asset("linux") };
}

async function list() {
  console.log("Name           Pinned     Latest");
  for (const name of Object.keys(repos)) {
    const now = pinned(name);
    const next = clean((await latest(name)).tag_name);
    const mark = now === next ? "" : "   <- new release";
    console.log(`${name.padEnd(14)} ${String(now).padEnd(10)} ${next}${mark}`);
  }
  console.log("\nNothing was changed. To switch, run: pnpm bundle:check --switch <name>");
}

async function switchTo(name) {
  if (!repos[name]) throw new Error(`Unknown name "${name}". Use one of: ${Object.keys(repos).join(", ")}`);
  const release = await latest(name);
  const next = clean(release.tag_name);
  if (next === pinned(name)) return console.log(`${name} is already on ${next}.`);

  // The libraries ship inside the app, so the compiler pack stays the same (D-026).
  if (versions.libraries[name]) {
    versions.libraries[name].version = next;
    writeFileSync(versionsFile, JSON.stringify(versions, null, 2) + "\n");
    console.log(`${name}: switched to ${next}.`);
    return console.log("Next: pnpm bundle:tools, pnpm firmware:build, pnpm firmware:test, then commit versions.json.");
  }

  if (name === "arduino-cli") {
    versions.tools[name].downloads = await newArduinoCli(release);
    versions.tools[name].version = next;
  } else if (name === "clangd") {
    versions.tools[name].downloads = newClangd(release);
    versions.tools[name].version = next;
  } else {
    versions.cores.platforms[name].version = next;
  }

  const pack = String(Number(versions.pack.version) + 1);
  versions.pack.version = pack;
  versions.pack.releaseTag = `compiler-v${pack}`;
  writeFileSync(versionsFile, JSON.stringify(versions, null, 2) + "\n");
  console.log(`${name}: switched to ${next}. Pack version is now ${pack}.`);
  console.log("Next: pnpm bundle:tools, test the firmware compiles, then commit versions.json.");
}

const i = process.argv.indexOf("--switch");
(i > 0 ? switchTo(process.argv[i + 1]) : list()).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
