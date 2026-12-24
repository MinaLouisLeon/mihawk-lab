// The hub's web server, on this computer only, with the real hub code behind it.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";

// Just enough of a WebSocket server: short and medium text frames, and closing.
export async function server(hub) {
  const http = createServer(async (request, response) => {
    // The hub's own code says which file an address means (firmware/hub/hub_wifi.cpp does the rest like this).
    const [path, type] = (await hub.cmd(`page ${request.url}`))[0].split("|");
    const packed = path !== "-" && hub.has(`${path}.gz`);
    if (!packed && (path === "-" || !hub.has(path))) return response.writeHead(404).end();
    response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache", ...(packed && { "Content-Encoding": "gzip" }) });
    response.end(hub.read(packed ? `${path}.gz` : path));
  });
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
    page: `http://127.0.0.1:${http.address().port}/p/`,
    url: `ws://127.0.0.1:${http.address().port}/ws`,
    drop: () => sockets.forEach((s) => s.destroy()),
    close: () => {
      sockets.forEach((s) => s.destroy());
      return new Promise((done) => http.close(done));
    },
  };
}
