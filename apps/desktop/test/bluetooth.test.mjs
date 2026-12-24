// The radio in the window, the list of hubs, and what is remembered on this computer.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Radio, sortHubs } from "../dist/main/hub/radio.js";
import { Settings } from "../dist/main/hub/settings.js";
import { BLUETOOTH } from "../dist/shared/hub.js";
import { startRadio } from "../src/renderer/bluetooth-radio.ts";

test("hubs this computer knows come first, then by name", () => {
  const found = ["Mihawk-C", "Mihawk-A", "Mihawk-D", "Mihawk-B"].map((deviceName, i) => ({ deviceName, deviceId: String(i) }));
  const sorted = sortHubs(found, ["Mihawk-D", "Mihawk-B"]);
  assert.deepEqual(sorted.map((h) => [h.name, h.known]), [["Mihawk-B", true], ["Mihawk-D", true], ["Mihawk-A", false], ["Mihawk-C", false]]);
});

test("the computer's name and each hub's key, encrypted where the system can", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "mihawk-settings-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const secrets = (available) => ({
    isEncryptionAvailable: () => available,
    encryptString: (s) => Buffer.from([...Buffer.from(s)].map((b) => b ^ 90)),
    decryptString: (d) => Buffer.from([...d].map((b) => b ^ 90)).toString(),
  });
  for (const available of [true, false]) {
    const file = join(folder, `${available}.json`);
    const settings = new Settings(file, secrets(available), "DESKTOP-1");
    assert.equal(settings.computerName(), "DESKTOP-1");
    settings.setComputerName("  Laptop 3 ");
    settings.setKey("Mihawk-4F2A", "ab".repeat(16));
    const again = new Settings(file, secrets(available), "DESKTOP-1");
    assert.equal(again.computerName(), "Laptop 3");
    assert.equal(again.key("Mihawk-4F2A"), "ab".repeat(16));
    assert.equal(again.key("Mihawk-0000"), undefined);
    assert.deepEqual(again.knownHubs(), ["Mihawk-4F2A"]);
    assert.equal(readFileSync(file, "utf8").includes("abab"), !available);
    again.setComputerName(" ");
    assert.equal(again.computerName(), "DESKTOP-1");
  }
});

// A pretend Web Bluetooth, between the window's part and the main process's part.
function radios({ mtu = 244, fail } = {}) {
  const writes = [];
  let notify, dropped;
  const incoming = { startNotifications: async () => {}, oncharacteristicvaluechanged: null };
  notify = () => incoming.oncharacteristicvaluechanged();
  const outgoing = {
    writeValueWithResponse: async (data) => {
      if (data.length > mtu) throw new Error("too long");
      writes.push(Buffer.from(data));
    },
  };
  const gatt = {
    connected: false,
    disconnect: () => (gatt.connected = false),
    connect: async () => {
      gatt.connected = true;
      return { getPrimaryService: async () => ({ getCharacteristic: async (id) => (id === BLUETOOTH.toHub ? outgoing : incoming) }) };
    },
  };
  const bluetooth = {
    requestDevice: async (options) => {
      if (fail) throw Object.assign(new Error("x"), { name: fail });
      assert.deepEqual(options, { filters: [{ services: [BLUETOOTH.service] }] });
      return { name: "Mihawk-4F2A", gatt, addEventListener: (_, l) => (dropped = l) };
    },
  };
  let command;
  const radio = new Radio((c) => command(c), 500);
  startRadio(
    { onCommand: (l) => (command = l), answer: (id, r) => radio.answer(id, r), data: (b) => radio.received(b), closed: () => radio.lost() },
    BLUETOOTH,
    bluetooth,
  );
  return {
    radio,
    writes,
    notify: (bytes) => {
      incoming.value = new DataView(Uint8Array.from(bytes).buffer);
      notify();
    },
    drop: () => dropped(),
  };
}

test("the window's radio: search, connect, write in pieces, receive and lose the link", async () => {
  for (const mtu of [244, 100]) {
    const r = radios({ mtu });
    assert.equal(await r.radio.find(), "Mihawk-4F2A");
    const link = await r.radio.open();
    let got = "";
    let closed = false;
    link.onData((d) => (got += Buffer.from(d)));
    link.onClose(() => (closed = true));
    const message = Buffer.from("x".repeat(600));
    await link.write(message);
    assert.deepEqual(Buffer.concat(r.writes), message);
    assert.equal(r.writes[0].length, mtu === 244 ? 244 : 20);
    r.notify([104, 105]);
    assert.equal(got, "hi");
    r.drop();
    assert.ok(closed);
    await assert.rejects(link.write(message), { code: "lost" });
  }
});

test("a search that is ended, and a computer without Bluetooth", async () => {
  await assert.rejects(radios({ fail: "NotFoundError" }).radio.find(), { code: "cancelled" });
  await assert.rejects(radios({ fail: "SecurityError" }).radio.find(), { code: "no-bluetooth" });
  const radio = new Radio(() => {});
  const searching = radio.find();
  radio.stop();
  await assert.rejects(searching, { code: "cancelled" });
});
