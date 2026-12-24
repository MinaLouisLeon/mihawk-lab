// Messages over a byte stream, the USB port, and a sentence for every error.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SerialPortMock } from "serialport";
import { framed, LONGEST } from "../dist/main/hub/link.js";
import { listPorts, openUsb } from "../dist/main/hub/usb.js";
import { errorKey, HUB_ERRORS } from "../dist/shared/hub.js";

function stream() {
  let data;
  const got = { messages: [], text: "", written: [] };
  const link = framed({
    write: async (bytes) => got.written.push(Buffer.from(bytes).toString("utf8")),
    onData: (listener) => (data = listener),
    onClose: () => {},
  });
  link.onMessage((m) => got.messages.push(m));
  link.onText((t) => (got.text += t));
  return { link, got, data: (s) => data(Buffer.from(s)) };
}

test("messages start with 0x1E; everything else is Serial Monitor text", async () => {
  const s = stream();
  const all = Buffer.from('héllo\r\n\x1e{"id":1,"ok":true}\nbye\x1e{"event":"button"}\n\x1e{"id":2,"ok":true}\n!');
  for (const size of [1, 3, 7, all.length]) {
    s.got.messages.length = 0;
    s.got.text = "";
    for (let at = 0; at < all.length; at += size) s.data(all.subarray(at, at + size));
    assert.deepEqual(s.got.messages.map((m) => m.id ?? m.event), [1, "button", 2], `pieces of ${size}`);
    assert.equal(s.got.text, "héllo\r\nbye!");
  }
  await s.link.send('{"id":3}');
  assert.deepEqual(s.got.written, ['\x1e{"id":3}\n']);
});

test("broken, unfinished and too long messages don't stop the next one", () => {
  const s = stream();
  s.data('\x1e{"id":1,"o\x1e{"id":2,"ok":true}\n');
  s.data("\x1enot json\n\x1e[1]\n");
  s.data(`\x1e${"x".repeat(LONGEST + 10)}`);
  s.data('\x1e{"id":3,"ok":true}\n');
  assert.deepEqual(s.got.messages.map((m) => m.id), [2, 3]);
  assert.ok(s.got.text.includes('{"id":1,"o') && s.got.text.includes("not json\n[1]\n"));
  assert.ok(s.got.text.includes("x".repeat(LONGEST + 10)));
});

test("the USB port: 115,200, the reset wires off, and only RTS to restart", async (t) => {
  SerialPortMock.binding.createPort("/dev/hub", { echo: true });
  const awake = setInterval(() => {}, 50); // the mock port alone doesn't keep the test running
  t.after(() => clearInterval(awake));
  const wires = [];
  const speeds = [];
  let options;
  class Port extends SerialPortMock {
    constructor(o) {
      super(o);
      options = o;
    }
    set(flags, done) {
      wires.push(`${+flags.dtr}${+flags.rts}`);
      super.set(flags, done);
    }
    update(o, done) {
      speeds.push(o.baudRate);
      super.update(o, done);
    }
  }
  const usb = await openUsb("/dev/hub", Port);
  assert.deepEqual([options.baudRate, options.hupcl], [115200, false]);
  assert.deepEqual(wires, ["00"]);
  await usb.reset(1);
  assert.deepEqual(wires, ["00", "01", "00"]);
  await usb.setSpeed(921600);
  assert.deepEqual(speeds, [921600]);
  let closed = false;
  usb.onClose(() => (closed = true));
  const echo = new Promise((done) => usb.onData((d) => done(String(d))));
  await usb.write(Buffer.from("abc"));
  assert.equal(await echo, "abc");
  await usb.close();
  assert.ok(closed);
  await assert.rejects(usb.write(Buffer.from("x")), { code: "lost" });
  await assert.rejects(openUsb("/dev/none", Port), { code: "port-failed" });
});

test("every error has a sentence", () => {
  const en = JSON.parse(readFileSync(new URL("../../../packages/i18n/src/locales/en.json", import.meta.url), "utf8"));
  const special = [errorKey("no-device", "motor.turn"), errorKey("no-card", "face.show"), errorKey("not-found", "face.show")];
  assert.deepEqual([...HUB_ERRORS, ...special].sort(), Object.keys(en.hub.errors).sort());
  assert.equal(errorKey("no-device", "read", { source: "distance" }), "no-device");
});

test("only our hubs are listed: the CH343 socket, not the chip's own USB or other devices", async () => {
  const ports = [
    { path: "COM3", vendorId: "1A86", productId: "55D3" },
    { path: "/dev/ttyACM0", vendorId: "1a86", productId: "55d3" },
    { path: "COM4", vendorId: "303A", productId: "1001" },
    { path: "COM5", vendorId: "1A86", productId: "7523" },
    { path: "COM6" },
  ];
  assert.deepEqual((await listPorts(async () => ports)).map((p) => p.path), ["COM3", "/dev/ttyACM0"]);
});
