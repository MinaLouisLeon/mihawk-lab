#!/usr/bin/env node
// Compiles our firmware images (hub Launcher, ATmega helper, ESP32-CAM) with the pinned
// compiler files and our own libraries, into firmware/build/images/ (git-ignored).
// The desktop installer ships these images inside the app, and the release workflow
// also attaches them to the GitHub Release (D-025, D-026).
//
// Needs the compiler files first: pnpm bundle:tools
// Usage: pnpm firmware:build [--platform win32-x64|darwin-arm64|darwin-x64|linux-x64]

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { writeNanoImage } from "./nano-image.mjs";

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
rmSync(buildDir, { recursive: true, force: true });
mkdirSync(imagesDir, { recursive: true });

const { images } = JSON.parse(readFileSync(join(root, "firmware", "boards.json"), "utf8"));
for (const { name, sketch, fqbn } of images) {
  console.log(`Compiling ${name} (${fqbn})`);
  const out = join(buildDir, name);
  execFileSync(
    exe,
    ["--config-file", config, "compile", "--fqbn", fqbn, "--libraries", join(root, "firmware", "libraries"), "--output-dir", out, join(root, sketch)],
    { stdio: "inherit" },
  );
  for (const file of readdirSync(out).filter((f) => /\.(bin|hex)$/.test(f) && !f.includes("with_bootloader"))) {
    copyFileSync(join(out, file), join(imagesDir, `${name}-${file}`));
  }
  // The hub updates the Nano by itself, so the hub firmware carries the Nano's image (D-028).
  if (name === "atmega") writeNanoImage(join(out, "atmega.ino.hex"), join(root, "firmware", "hub", "nano_image.h"));
}

console.log(`\nFirmware images in ${imagesDir}:`);
for (const file of readdirSync(imagesDir)) console.log(`  ${file}`);
