// The "otadata" part of the hub's flash says which firmware starts first (D-014 stack 9, D-028).
// The ESP32 tools only bring a file that chooses the first space, where programs go. A new hub, and
// "Restore hub" in the app, need one that chooses the second space: the Launcher.
import { crc32 } from "node:zlib";

const SECTOR = 4096;
const GOOD = 2; // ESP_OTA_IMG_VALID: the ESP32 may always come back to this firmware

/** `turn` picks the space: 1 is the first, 2 the second. The ESP32 follows the highest turn. */
export function startChoice(turn, state) {
  const entry = Buffer.alloc(32, 0xff);
  entry.writeUInt32LE(turn, 0);
  if (state !== undefined) entry.writeUInt32LE(state, 24);
  entry.writeUInt32LE(crc32(entry.subarray(0, 4), 0xffffffff), 28);
  const both = Buffer.alloc(SECTOR * 2, 0xff);
  entry.copy(both);
  return both;
}

export const launcherFirst = () => startChoice(2, GOOD);
