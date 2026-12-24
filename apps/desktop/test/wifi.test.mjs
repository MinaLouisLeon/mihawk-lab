// Wi-Fi: a pretend hub web server on this computer only, with the real hub code behind it.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { HubSession } from "../dist/main/hub/session.js";
import { openWifi, WIFI_URL } from "../dist/main/hub/wifi.js";
import { server } from "./hub-web.mjs";
import { pretendHub } from "./pretend-hub.mjs";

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
