// The file that makes a new hub start in the Launcher, checked against the one from the ESP32 tools.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { launcherFirst, startChoice } from "../../scripts/start-choice.mjs";

const esp32 = resolve(import.meta.dirname, "../../downloaded-sources/compiler", `${process.platform}-${process.arch}`, "arduino-data/packages/esp32/hardware/esp32");
const versions = JSON.parse(readFileSync(resolve(import.meta.dirname, "../../tools/bundle/versions.json"), "utf8"));

test("our maker gives the same entry as the ESP32 tools' own file for the first space", () => {
  const theirs = readFileSync(join(esp32, versions.cores.platforms["esp32:esp32"].version, "tools/partitions/boot_app0.bin"));
  const ours = startChoice(1);
  assert.equal(ours.length, theirs.length);
  assert.deepEqual(ours.subarray(0, 32), theirs.subarray(0, 32));
});

test("the hub's file chooses the second space, and marks the Launcher as good", () => {
  const file = launcherFirst();
  assert.equal((file.readUInt32LE(0) - 1) % 2, 1);
  assert.equal(file.readUInt32LE(24), 2);
});

test("the flash layout: programs where the Arduino IDE writes, everything inside 16 MB, no overlaps", () => {
  const rows = readFileSync(resolve(import.meta.dirname, "../hub/partitions.csv"), "utf8")
    .split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").map((c) => c.trim()));
  const parts = Object.fromEntries(rows.map(([name, , , at, size]) => [name, { at: Number(at), size: Number(size) }]));
  assert.equal(parts.program.at, 0x10000);
  assert.equal(parts.otadata.at, 0xe000);
  let end = 0x9000;
  for (const { at, size } of Object.values(parts)) {
    assert.ok(at >= end);
    end = at + size;
  }
  assert.ok(end <= 16 * 1024 * 1024);
});
