#!/usr/bin/env node
// Compiles our firmware images (hub Launcher, ATmega helper, ESP32-CAM) with the pinned
// compiler files and our own libraries, into firmware/build/images/ (git-ignored).
// The desktop installer ships these images inside the app, and the release workflow
// also attaches them to the GitHub Release (D-025, D-026).
//
// Needs the compiler files first: pnpm bundle:tools
// Usage: pnpm firmware:build [--platform win32-x64|darwin-arm64|darwin-x64|linux-x64]

import { execFile } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { writeNanoImage } from "./nano-image.mjs";
import { launcherFirst } from "./start-choice.mjs";

const root = resolve(import.meta.dirname, "..");
const argIndex = process.argv.indexOf("--platform");
const platform = argIndex > 0 ? process.argv[argIndex + 1] : `${process.platform}-${process.arch}`;

const sources = join(root, "downloaded-sources");
const exe = join(sources, "compiler", platform, "arduino-cli", platform.startsWith("win32") ? "arduino-cli.exe" : "arduino-cli");
const config = join(sources, `arduino-cli-${platform}.yaml`);
if (!existsSync(exe) || !existsSync(config)) {
  console.error(`No compiler files for ${platform}. Run: pnpm bundle:tools --platform ${platform}`);
  process.exit(1);
}

const buildDir = join(root, "firmware", "build");
const imagesDir = join(buildDir, "images");
rmSync(imagesDir, { recursive: true, force: true });
mkdirSync(imagesDir, { recursive: true });

const run = promisify(execFile);
const { images } = JSON.parse(readFileSync(join(root, "firmware", "boards.json"), "utf8"));

const BLUETOOTH = ["CONFIG_BT_NIMBLE_ROLE_CENTRAL_DISABLED", "CONFIG_BT_NIMBLE_ROLE_OBSERVER_DISABLED", "CONFIG_BT_NIMBLE_MAX_CONNECTIONS=1"];

async function build({ name, sketch, fqbn }) {
  const out = join(buildDir, name);
  rmSync(out, { recursive: true, force: true });
  // LVGL looks for our settings (lv_conf.h) in this folder.
  // The hub answers one computer at a time and never looks for other devices: a smaller Bluetooth library.
  const lvgl = `"-I${join(root, "firmware", "lvgl").replaceAll("\\", "/")}" ${BLUETOOTH.map((d) => `-D${d}`).join(" ")}`;
  const settings = fqbn.startsWith("esp32:") ? ["compiler.c.extra_flags", "compiler.cpp.extra_flags"].flatMap((k) => ["--build-property", `${k}=${lvgl}`]) : [];
  const from = Date.now();
  // The work folder is kept, so only changed files are compiled again.
  const { stdout } = await run(
    exe,
    ["--config-file", config, "compile", "--fqbn", fqbn, "--jobs", "0", "--libraries", join(root, "firmware", "libraries"), ...settings,
      "--build-path", join(buildDir, "work", name), "--output-dir", out, join(root, sketch)],
    { maxBuffer: 64 * 1024 * 1024 },
  ).catch((e) => {
    throw new Error(`${name} doesn't compile:\n${e.stderr}`);
  });
  console.log(`${name} (${fqbn}, ${Math.round((Date.now() - from) / 1000)} s)\n${stdout.trim()}`);
  // The hub's "merged" file is left out: it puts the Launcher where programs belong.
  for (const file of readdirSync(out).filter((f) => /\.(bin|hex)$/.test(f) && !f.includes("with_bootloader") && !(name === "hub" && f.includes("merged")))) {
    copyFileSync(join(out, file), join(imagesDir, `${name}-${file}`));
  }
  // The hub updates the Nano by itself, so the hub firmware carries the Nano's image (D-028).
  if (name === "atmega") writeNanoImage(join(out, "atmega.ino.hex"), join(root, "firmware", "hub", "nano_image.h"));
}

try {
  // The Nano first, because its image goes inside the hub firmware. The others don't wait for each other.
  await build(images.find((i) => i.name === "atmega"));
  await Promise.all(images.filter((i) => i.name !== "atmega").map(build));
  // Makes a new or restored hub start in the Launcher.
  writeFileSync(join(imagesDir, "hub-otadata.bin"), launcherFirst());
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

console.log(`\nFirmware images in ${imagesDir}:`);
for (const file of readdirSync(imagesDir)) console.log(`  ${file}`);
