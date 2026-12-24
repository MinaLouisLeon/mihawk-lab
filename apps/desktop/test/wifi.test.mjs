// Wi-Fi: a pretend hub web server on this computer only, with the real hub code behind it.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { test } from "node:test";
import { HubSession } from "../dist/main/hub/session.js";
import { openWifi, WIFI_URL } from "../dist/main/hub/wifi.js";
import { pretendHub } from "./pretend-hub.mjs";

// Just enough of a WebSocket server: short and medium text frames, and closing.
async function server(hub) {
  const http = createServer();
  const sockets = new Set();
  const frame = (opcode, data) => {
    const head = data.length < 126 ? [0x80 | opcode, data.length] : [0x80 | opcode, 126, data.length >> 8, data.length & 255];
    return Buffer.concat([Buffer.from(head), data]);
  };
  http.on("upgrade", (request, socket) => {
    assert.equal(request.url, "/ws");
    const accept = createHash("sha1").update(`${request.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    sockets.add(socket);
    socket.on("error", () => {});
    hub.toPhone = (json) => socket.write(frame(1, Buffer.from(json)));
    let waiting = Buffer.alloc(0);
    socket.on("data", (data) => {
      waiting = Buffer.concat([waiting, data]);
      for (;;) {
        if (waiting.length < 2) return;
        let length = waiting[1] & 127;
        let at = 2;
        if (length === 126) {
          if (waiting.length < 4) return;
          length = waiting.readUInt16BE(2);
          at = 4;
        }
        if (waiting.length < at + 4 + length) return;
        const mask = waiting.subarray(at, at + 4);
        const body = Buffer.from(waiting.subarray(at + 4, at + 4 + length)).map((b, i) => b ^ mask[i % 4]);
        const opcode = waiting[0] & 15;
        waiting = waiting.subarray(at + 4 + length);
        if (opcode === 1) hub.fromPhone(body.toString("utf8"));
        if (opcode === 8) {
          socket.end(frame(8, body));
          sockets.delete(socket);
          void hub.cmd("phoneDown 0");
        }
      }
    });
  });
  await new Promise((done) => http.listen(0, "127.0.0.1", done));
  return {
    url: `ws://127.0.0.1:${http.address().port}/ws`,
    drop: () => sockets.forEach((s) => s.destroy()),
    close: () => {
      sockets.forEach((s) => s.destroy());
      return new Promise((done) => http.close(done));
    },
  };
}

test("over Wi-Fi: hello, messages, saving without a speed change, and a lost network", async (t) => {
  assert.equal(WIFI_URL, "ws://192.168.4.1/ws");
  const hub = await pretendHub();
  const web = await server(hub);
  const session = new HubSession({
    open: hub.open,
    list: async () => [],
    computerName: () => "Laptop 3",
    wifi: () => openWifi(web.url),
    pictures: async () => null,
    firmwareVersion: async () => "0.0.0",
    timing: { pingMs: 40, answerMs: 500, cardMs: 800 },
  });
  t.after(async () => {
    await session.disconnect().catch(() => {});
    await web.close();
    await hub.close();
  });
  await session.connectWifi();
  assert.deepEqual([session.state().status, session.state().via, session.state().update], ["connected", "wifi", "same"]);
  assert.equal(hub.sent[0].app, "Laptop 3");
  assert.equal(hub.sent[0].key, undefined);

  const data = Buffer.alloc(20_000, "abc");
  assert.equal((await session.saveProgram({ project: "p1", name: "Car", icon: "car", program: data })).folder, "01-car");
  assert.deepEqual(hub.read("slots/01-car/program.bin"), data);
  assert.ok(!hub.sent.some((m) => m.do === "usb.speed"));
  assert.equal(hub.restarts, 0);

  await assert.rejects(session.request("wifi.info"), { code: "wrong-mode" });
  await session.restart();
  assert.ok(hub.sent.some((m) => m.do === "launcher"));

  web.drop();
  await new Promise((done) => setTimeout(done, 100));
  assert.deepEqual([session.state().status, session.state().reason], ["closed", "lost"]);
});

test("no hub at the address: the app says to join its network", async () => {
  const web = createServer();
  await new Promise((done) => web.listen(0, "127.0.0.1", done));
  const { port } = web.address();
  await new Promise((done) => web.close(done));
  await assert.rejects(openWifi(`ws://127.0.0.1:${port}/ws`, 3000), { code: "wifi-failed" });
});
