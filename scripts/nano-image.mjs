// Reads the compiled Nano firmware (.hex) and writes it as a C++ file for the hub firmware,
// because the hub updates the Nano by itself (D-028).
import { readFileSync, writeFileSync } from "node:fs";

export function readHex(file) {
  const flash = new Uint8Array(32768).fill(0xff);
  let size = 0;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!line.startsWith(":") || line.slice(7, 9) !== "00") continue;
    const count = parseInt(line.slice(1, 3), 16);
    const address = parseInt(line.slice(3, 7), 16);
    flash.set(Buffer.from(line.slice(9, 9 + count * 2), "hex"), address);
    size = Math.max(size, address + count);
  }
  return { flash, size };
}

export function crc32(bytes) {
  let crc = ~0;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

export function writeNanoImage(hexFile, outFile) {
  const { flash, size } = readHex(hexFile);
  const bytes = flash.subarray(0, size);
  let text = "// Made by scripts/build-firmware.mjs from firmware/atmega. Don't edit or commit it.\n#pragma once\n#include <stdint.h>\n\n";
  text += `const uint16_t NANO_IMAGE_SIZE = ${size};\nconst uint32_t NANO_IMAGE_CHECK = 0x${crc32(bytes).toString(16)};\nconst uint8_t NANO_IMAGE[] = {\n`;
  for (let i = 0; i < size; i += 24) text += `    ${Array.from(bytes.subarray(i, i + 24)).join(",")},\n`;
  writeFileSync(outFile, `${text}};\n`);
}
