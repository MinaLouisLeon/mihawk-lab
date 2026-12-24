// "Restore hub" and hub updates: the real esptool writes to a pretend ESP32-S3 (test/pretend-chip.mjs).
// Get esptool first: node scripts/get-esptool.mjs
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { writeFirmware } from "../dist/main/hub/firmware.js";
import { pretendChip } from "./pretend-chip.mjs";

const esptool = join(import.meta.dirname, "../../../downloaded-sources/esptool", `${process.platform}-${process.arch}`, process.platform === "win32" ? "esptool.exe" : "esptool");
const options = { skip: !existsSync(esptool) && "no esptool: node scripts/get-esptool.mjs", timeout: 60_000 };

// A learner's name may be Arabic, and a folder's name may have a space.
const folder = mkdtempSync(join(tmpdir(), "mihawk "));
const images = join(folder, "سارة");
const files = {
  "hub-hub.ino.bootloader.bin": [0x0, Buffer.alloc(20_000, 1)],
  "hub-hub.ino.partitions.bin": [0x8000, Buffer.alloc(3072, 2)],
  "hub-otadata.bin": [0xe000, Buffer.alloc(8192, 3)],
  "hub-hub.ino.bin": [0x310000, Buffer.concat([randomBytes(300_000), Buffer.alloc(400_000, "Mihawk")])],
};
before(() => {
  mkdirSync(images);
  for (const [name, [, data]] of Object.entries(files)) writeFileSync(join(images, name), data);
});
after(() => rmSync(folder, { recursive: true, force: true }));

const loud = console.error; // what esptool says about an error
const quietly = async (work) => {
  if (!process.env.LOUD) console.error = () => {};
  await work().finally(() => (console.error = loud));
};

test("the places are the ones in the hub's partition table", () => {
  const table = readFileSync(new URL("../../../firmware/hub/partitions.csv", import.meta.url), "utf8");
  for (const [name, file] of [["otadata", "hub-otadata.bin"], ["launcher", "hub-hub.ino.bin"]])
    assert.equal(parseInt(table.match(new RegExp(`^${name},.*?(0x[0-9a-f]+)`, "im"))[1], 16), files[file][0]);
});

test("the firmware is written, with its progress, and nothing else changes", options, async () => {
  const chip = await pretendChip();
  chip.flash.fill(0x55);
  const seen = [];
  await writeFirmware({ esptool, images }, chip.path, (fraction) => seen.push(fraction));
  const expected = Buffer.alloc(chip.flash.length, 0x55);
  for (const [place, data] of Object.values(files)) data.copy(expected, place);
  // esptool fills the last piece of a file up to 4 bytes.
  assert.ok(chip.flash.equals(expected));
  assert.equal(chip.baud, 921_600);
  assert.ok(seen.length > 5, `progress: ${seen}`);
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
  assert.equal(seen.at(-1), 1);
  await chip.close();
});

test("a cable that is bad at 921,600 is tried at 115,200", options, async () => {
  const chip = await pretendChip();
  chip.onBaud = (_baud, socket) => socket.destroy();
  await quietly(() => writeFirmware({ esptool, images }, chip.path));
  assert.equal(chip.speeds.length, 1);
  assert.ok(chip.flash.subarray(0, 20_000).equals(files["hub-hub.ino.bootloader.bin"][1]));
  await chip.close();
});

test("a cable that is pulled out, a hub that says nothing, and a port that isn't there", options, async () => {
  const chip = await pretendChip();
  await quietly(async () => {
    chip.breakAt = 0x310000;
    chip.onBreak = () => chip.close();
    await assert.rejects(writeFirmware({ esptool, images }, chip.path), { code: "lost" });
    await assert.rejects(writeFirmware({ esptool, images }, chip.path), { code: "port-failed" });
    const silent = await pretendChip();
    silent.deaf = true;
    await assert.rejects(writeFirmware({ esptool, images }, silent.path), { code: "no-answer" });
    await silent.close();
  });
});
