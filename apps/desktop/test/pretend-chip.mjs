// A pretend ESP32-S3 in its loader, for the real esptool (over `socket://`, instead of a USB port).
// It has 16 MB of flash and answers what esptool asks while it writes.
import { createHash } from "node:crypto";
import { createServer } from "node:net";
import { inflateSync } from "node:zlib";

const END = 0xc0;
const FLASH_ID = 0x1840ef; // 16 MB

export async function pretendChip() {
  const chip = { flash: Buffer.alloc(16 << 20, 0xff), written: [], baud: 115200, speeds: [], deaf: false, breakAt: undefined, onBreak: undefined, onBaud: undefined };

  const server = createServer((socket) => {
    socket.on("error", () => {});
    let rest = Buffer.alloc(0);
    let loader = "rom"; // or "stub", esptool's own small program
    let writing;

    const send = (packet) => {
      const out = [END];
      for (const byte of packet) out.push(...(byte === END ? [0xdb, 0xdc] : byte === 0xdb ? [0xdb, 0xdd] : [byte]));
      socket.write(Buffer.from([...out, END]));
    };
    const answer = (command, { value = 0, data = Buffer.alloc(0), wrong = 0 } = {}) => {
      const status = Buffer.alloc(loader === "rom" ? 4 : 2);
      status[0] = wrong;
      const head = Buffer.from([1, command, 0, 0, 0, 0, 0, 0]);
      head.writeUInt16LE(data.length + status.length, 2);
      head.writeUInt32LE(value >>> 0, 4);
      send(Buffer.concat([head, data, status]));
    };

    const begin = (command, packed) => (data) => {
      writing = { packed, at: data.readUInt32LE(12), parts: [] };
      chip.written.push(writing.at);
      answer(command);
    };
    const part = (command) => (data) => {
      if (chip.breakAt === writing.at) {
        socket.destroy(); // the cable is pulled out
        return void chip.onBreak?.();
      }
      writing.parts.push(data.subarray(16, 16 + data.readUInt32LE(0)));
      answer(command);
    };
    // Files that don't get smaller are sent as they are.
    const work = {
      0x02: begin(0x02, false),
      0x03: part(0x03),
      0x10: begin(0x10, true),
      0x11: part(0x11),
      0x08: () => { for (let i = 0; i < 8; i++) answer(0x08, { value: loader === "rom" ? 0x20120707 : 0 }); }, // hello
      0x0a: (data) => answer(0x0a, { value: data.readUInt32LE(0) >>> 12 === 0x60002 ? FLASH_ID : 0 }), // read a register
      0x14: () => { // which chip
        const about = Buffer.alloc(20);
        about.writeUInt32LE(9, 12);
        answer(0x14, { data: about });
      },
      0x06: () => { // the small program starts
        answer(0x06);
        loader = "stub";
        send(Buffer.from("OHAI"));
      },
      0x0f: (data) => {
        chip.speeds.push((chip.baud = data.readUInt32LE(0)));
        answer(0x0f);
        chip.onBaud?.(chip.baud, socket);
      },
      0x13: (data) => {
        if (writing?.parts.length) {
          const all = Buffer.concat(writing.parts);
          (writing.packed ? inflateSync(all) : all).copy(chip.flash, writing.at);
          writing = undefined;
        }
        const at = data.readUInt32LE(0);
        answer(0x13, { data: createHash("md5").update(chip.flash.subarray(at, at + data.readUInt32LE(4))).digest() });
      },
    };

    socket.on("data", (bytes) => {
      if (chip.deaf) return;
      rest = Buffer.concat([rest, bytes]);
      for (;;) {
        const from = rest.indexOf(END);
        const to = rest.indexOf(END, from + 1);
        if (from < 0 || to < 0) return;
        if (to === from + 1) { rest = rest.subarray(to); continue; }
        const packet = [];
        for (let i = from + 1; i < to; i++) packet.push(rest[i] === 0xdb ? (rest[++i] === 0xdc ? END : 0xdb) : rest[i]);
        rest = rest.subarray(to + 1);
        const [, command] = packet;
        (work[command] ?? (() => answer(command)))(Buffer.from(packet.slice(8)));
      }
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  chip.path = `socket://127.0.0.1:${server.address().port}`;
  chip.close = () => new Promise((done) => (server.close(done), server.unref()));
  return chip;
}
