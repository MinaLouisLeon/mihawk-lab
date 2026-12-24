#!/usr/bin/env node
// Compiles our firmware images (hub Launcher, ATmega helper, ESP32-CAM) with the pinned
// compiler files and our own libraries, into firmware/build/images/ (git-ignored).
// The desktop installer ships these images inside the app, and the release workflow
// also attaches them to the GitHub Release (D-025, D-026).
//
// Needs the compiler files first: pnpm bundle:tools
// Usage: pnpm firmware:build [--platform win32-x64|darwin-arm64|darwin-x64|linux-x64] [--jobs 8]
//        pnpm firmware:build --program firmware/tests/slot-program   only this program for the card
//        pnpm firmware:build --ready                                 the ready-made hub library for the app

import { execFile } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { writeNanoImage } from "./nano-image.mjs";
import { packLibrary } from "./ready-library.mjs";
import { launcherFirst } from "./start-choice.mjs";

const root = resolve(import.meta.dirname, "..");
const option = (name, otherwise) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : otherwise);
const platform = option("--platform", `${process.platform}-${process.arch}`);
const ready = process.argv.includes("--ready");
const program = ready ? "firmware/tests/slot-program" : option("--program");

const sources = join(root, "downloaded-sources");
const exe = join(sources, "compiler", platform, "arduino-cli", platform.startsWith("win32") ? "arduino-cli.exe" : "arduino-cli");
const config = join(sources, `arduino-cli-${platform}.yaml`);
if (!existsSync(exe) || !existsSync(config)) {
  console.error(`No compiler files for ${platform}. Run: pnpm bundle:tools --platform ${platform}`);
  process.exit(1);
}

const buildDir = join(root, "firmware", "build");
const imagesDir = join(buildDir, "images");
if (!program) rmSync(imagesDir, { recursive: true, force: true });
mkdirSync(imagesDir, { recursive: true });

const run = promisify(execFile);
const { images } = JSON.parse(readFileSync(join(root, "firmware", "boards.json"), "utf8"));

// The hub's version, as the hub itself says it. Read first, so a mistake stops the build at once.
const versionFile = join(root, "firmware", "libraries", "MihawkHub", "src", "HubVersion.h");
const version = readFileSync(versionFile, "utf8").match(/version\(\) \{ return "(\d+\.\d+\.\d+)"; \}/)?.[1];
if (!version) {
  console.error(`No version like "1.2.3" in ${versionFile}`);
  process.exit(1);
}

const BLUETOOTH = ["CONFIG_BT_NIMBLE_ROLE_CENTRAL_DISABLED", "CONFIG_BT_NIMBLE_ROLE_OBSERVER_DISABLED", "CONFIG_BT_NIMBLE_MAX_CONNECTIONS=1"];

// arduino-cli erases the whole work folder when the number of files in the sketch folder changes, and
// then compiles everything again (10 minutes for the hub). It writes that list in build.options.json as
// one "../.." for each file. So the list is corrected first, and only the new file is compiled.
function keepWork(work, sketchFolder) {
  const file = join(work, "build.options.json");
  if (!existsSync(file)) return;
  const options = JSON.parse(readFileSync(file, "utf8"));
  const [one, ...others] = (options.additionalFiles ?? "").split(",");
  if (!one || others.some((o) => o !== one)) return; // not as expected: arduino-cli decides
  const count = readdirSync(sketchFolder).filter((f) => /\.(c|cpp|S|h|hh|hpp)$/.test(f)).length;
  if (!count) return;
  options.additionalFiles = Array(count).fill(one).join(",");
  writeFileSync(file, JSON.stringify(options, null, 2));
  // It copies the sketch into the work folder, and would also compile the copies of files that are gone.
  const copies = join(work, "sketch");
  const now = new Set(readdirSync(sketchFolder));
  for (const f of existsSync(copies) ? readdirSync(copies) : []) {
    const source = f.replace(/(\.libsdetect)?\.(d|o)$/, "");
    if (/\.(c|cpp|S|h|hh|hpp)$/.test(source) && !source.endsWith(".ino.cpp") && !now.has(source)) rmSync(join(copies, f));
  }
}

async function build({ name, sketch, fqbn }) {
  const out = join(buildDir, name);
  rmSync(out, { recursive: true, force: true });
  // The hub answers one computer at a time and never looks for other devices: a smaller Bluetooth library.
  // LVGL looks for our settings (lv_conf.h) in this folder.
  const lvgl = `"-I${join(root, "firmware", "lvgl").replaceAll("\\", "/")}" ${BLUETOOTH.map((d) => `-D${d}`).join(" ")}`;
  const settings = fqbn.startsWith("esp32:") ? ["compiler.c.extra_flags", "compiler.cpp.extra_flags"].flatMap((k) => ["--build-property", `${k}=${lvgl}`]) : [];
  keepWork(join(buildDir, "work", name), join(root, sketch));
  const from = Date.now();
  // The work folder is kept, so only changed files are compiled again.
  const { stdout } = await run(
    exe,
    ["--config-file", config, "compile", "--fqbn", fqbn, "--jobs", option("--jobs", "0"), "--libraries", join(root, "firmware", "libraries"), ...settings,
      "--build-path", join(buildDir, "work", name), "--output-dir", out, join(root, sketch)],
    { maxBuffer: 64 * 1024 * 1024 },
  ).catch((e) => {
    throw new Error(`${name} doesn't compile:\n${e.stderr}`);
  });
  console.log(`${name} (${fqbn}, ${Math.round((Date.now() - from) / 1000)} s)\n${stdout.trim()}`);
  if (name === "program") return;
  // The hub's "merged" file is left out: it puts the Launcher where programs belong.
  for (const file of readdirSync(out).filter((f) => /\.(bin|hex)$/.test(f) && !f.includes("with_bootloader") && !(name === "hub" && f.includes("merged")))) {
    copyFileSync(join(out, file), join(imagesDir, `${name}-${file}`));
  }
  // The hub updates the Nano by itself, so the hub firmware carries the Nano's image (D-028).
  if (name === "atmega") writeNanoImage(join(out, "atmega.ino.hex"), join(root, "firmware", "hub", "nano_image.h"));
}

try {
  if (program) {
    const { fqbn } = images.find((i) => i.name === "hub");
    await build({ name: "program", sketch: program, fqbn });
    if (ready) {
      const flags = BLUETOOTH.map((d) => `-D${d}`).join(" ");
      const size = packLibrary({ root, work: join(buildDir, "work", "program"), out: join(buildDir, "ready"), tools: join(sources, "compiler", platform, "arduino-data", "packages", "esp32", "tools"), fqbn, flags });
      console.log(`Ready-made hub library: ${(size / 1e6).toFixed(1)} MB, in firmware/build/ready`);
    }
    process.exit(0);
  }
  // The Nano first, because its image goes inside the hub firmware. The others don't wait for each other.
  await build(images.find((i) => i.name === "atmega"));
  await Promise.all(images.filter((i) => i.name !== "atmega").map(build));
  // Makes a new or restored hub start in the Launcher.
  writeFileSync(join(imagesDir, "hub-otadata.bin"), launcherFirst());
  // The app compares this with the connected hub, to offer an update (D-029 point 10).
  writeFileSync(join(imagesDir, "hub-version.json"), JSON.stringify({ version }));
  // The app puts this one on the hub's card, as /system/pictures.bin (D-028 point 58).
  copyFileSync(join(root, "firmware", "card", "system", "pictures.bin"), join(imagesDir, "card-pictures.bin"));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

console.log(`\nFirmware images in ${imagesDir}:`);
for (const file of readdirSync(imagesDir)) console.log(`  ${file}`);
