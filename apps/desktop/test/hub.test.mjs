// The app's hub connection against the real hub code (see pretend-hub.mjs): lost and split messages,
// cut cables, a cancelled save, and a full, broken or missing card.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, before, test } from "node:test";
import { zipSync } from "fflate";
import { HubSession } from "../dist/main/hub/session.js";
import { chooseSlot, folderName } from "../dist/main/hub/files.js";
import { compareVersions, newestVersion, versionIn } from "../dist/main/hub/version.js";
import { pretendHub, robotProgram } from "./pretend-hub.mjs";

const ENGLISH = readFileSync(new URL("../../../firmware/card/system/lang/en.json", import.meta.url));
const PICTURES = readFileSync(new URL("../../../firmware/card/system/pictures.bin", import.meta.url));
const TIMING = { pingMs: 60_000, answerMs: 800, cardMs: 800, formatMs: 3000, speedMs: 300, helloMs: 300, startMs: 2500, resetMs: 1, askMs: 3000, reconnectMs: 1500, retryMs: 20 };

before(() => {
  robotProgram();
});
const open = [];
afterEach(async () => {
  for (const { hub, session } of open.splice(0)) {
    await session.disconnect().catch(() => {});
    await hub.close();
  }
});

async function start({ timing, pictures = true, setUp, connect = true, firmware = "0.1.0" } = {}) {
  const hub = await pretendHub();
  if (pictures) hub.put("system/pictures.bin", PICTURES);
  await hub.cmd(`pictures ${pictures ? 1 : 0}`);
  const keys = new Map();
  const session = new HubSession({
    open: hub.open,
    list: async () => [{ path: "USB" }],
    computerName: () => "Laptop 3",
    bluetooth: hub.radio,
    keys: { key: (name) => keys.get(name), setKey: (name, key) => keys.set(name, key) },
    pictures: async () => PICTURES,
    languages: async () => ({ en: ENGLISH }),
    firmwareVersion: async () => firmware,
    timing: { ...TIMING, ...timing },
    sleep: (ms) => hub.advance(ms),
  });
  const seen = { events: [], text: "", states: [] };
  session.on("event", (e) => seen.events.push(e));
  session.on("text", (t) => (seen.text += t));
  session.on("state", (s) => seen.states.push(s.status));
  open.push({ hub, session });
  await setUp?.(hub);
  if (connect) await session.connect("USB");
  return { hub, session, seen, keys };
}

const until = async (what, test) => {
  for (const end = Date.now() + 3000; !test(); await new Promise((done) => setTimeout(done, 5)))
    assert.ok(Date.now() < end, `never: ${what}`);
};
const fails = (promise, code) => assert.rejects(promise, { code });
const program = (size, letter = "a") => {
  const data = Buffer.alloc(size, letter.repeat(50) + "0123456789");
  for (let at = 0; at + 3000 < size; at += 9000) randomBytes(3000).copy(data, at);
  return data;
};
const save = (session, more = {}) => session.saveProgram({ project: "p1", name: "Line follower", icon: "line", program: program(30_000), ...more });
const LINE = "slots/01-line-follower";
const leftovers = (hub) => readdirSync(join(hub.card, "system")).filter((f) => f.startsWith("save."));
const count = (hub, what) => hub.sent.filter((m) => m.do === what).length;

test("hello: the hub's answer, and the computer's name", async () => {
  const { hub, session } = await start();
  const state = session.state();
  assert.equal(state.status, "connected");
  assert.equal(state.hub.name, "Mihawk-4F2A");
  assert.equal(state.hub.mode, "launcher");
  assert.equal(state.pictures, "current");
  assert.equal(hub.sent[0].app, "Laptop 3");
  assert.equal(hub.sent[0].protocol, "1.0");
  assert.equal(hub.restarts, 0, "connecting doesn't restart the hub");
  await session.disconnect();
  assert.equal(session.state().status, "closed");
  assert.equal(hub.sent.at(-1).do, "bye");
  await fails(session.request("stop"), "lost");
});

test("the hub's firmware against the app's copy", async () => {
  assert.equal(compareVersions("0.1.0", "0.1.0"), "same");
  assert.equal(compareVersions("0.9.0", "0.10.0"), "hub-older");
  assert.equal(compareVersions("1.0", "0.9.9"), "hub-newer");
  assert.equal(compareVersions("0.1", "0.1.0"), "same");
  assert.equal(compareVersions("0.1.0", null), "unknown");
  assert.equal(compareVersions("dev", "0.1.0"), "unknown");
  assert.equal(versionIn('{"version":"0.1.0"}'), "0.1.0");
  assert.equal(versionIn("{"), null);
  // The pretend hub says 0.0.0.
  for (const [firmware, update] of [["0.0.0", "same"], ["0.1.0", "hub-older"], [null, "unknown"]]) {
    const { session } = await start({ firmware });
    assert.equal(session.state().update, update);
  }
});

test("a newer app: only its own releases count, not the compiler packs", () => {
  const releases = [{ tag_name: "compiler-v9" }, { tag_name: "v0.3.0", draft: true }, { tag_name: "v0.4.0", prerelease: true }, { tag_name: "v0.2.0" }, { tag_name: "v0.10.0" }, { tag_name: "v0.9.0" }, {}];
  assert.equal(newestVersion(releases, "0.1.0"), "0.10.0");
  assert.equal(newestVersion(releases, "0.10.0"), null);
  assert.equal(newestVersion({ message: "rate limit" }, "0.1.0"), null);
});

test("files: progress, cancel, and another name for a program", async () => {
  const { hub, session } = await start();
  const data = randomBytes(40_000);
  for (const work of [(p) => session.writeFile("/notes/a.bin", data, p), (p) => session.readFile("/notes/a.bin", p)]) {
    const parts = [];
    await work((part) => parts.push(part));
    assert.ok(parts.length > 10 && parts.at(-1) === 1);
  }
  assert.ok((await session.readFile("/notes/a.bin")).equals(data));
  await fails(session.writeFile("/notes/a.bin", randomBytes(40_000), (part) => part > 0.3 && session.cancelSave()), "cancelled");
  await fails(session.readFile("/notes/a.bin", (part) => part > 0.3 && session.cancelSave()), "cancelled");
  await until("dropped", () => !leftovers(hub).length);
  assert.ok(hub.read("notes/a.bin").equals(data), "the old file stays");

  const { folder } = await save(session);
  await session.renameSlot(folder, "روبوت سارة");
  assert.deepEqual(JSON.parse(hub.read(`${LINE}/info.json`)), { name: "روبوت سارة", icon: "line", project: "p1" });
  await fails(session.renameSlot(folder, "a".repeat(25)), "bad-name");
  assert.equal((await save(session)).folder, folder, "the project finds its place again");
});

test("a whole program as one zip, and back on a hub", async () => {
  const { hub, session } = await start();
  const { folder } = await save(session, { web: { "index.html": Buffer.from("<p>page"), "page.css": Buffer.from("p{}") } });
  const files = ["info.json", "program.bin", "web/index.html.gz", "web/page.css.gz"];
  const before = files.map((file) => hub.read(`${LINE}/${file}`));
  const parts = [];
  const zip = await session.readProgram(folder, (part) => parts.push(part));
  assert.equal(parts.at(-1), 1);
  assert.deepEqual(parts, [...parts].sort((a, b) => a - b));

  // On the same hub it goes to its project's place, on another one to a free place.
  assert.equal((await session.addProgram(zip)).folder, folder);
  await session.deleteFile(`/slots/${folder}`);
  hub.put("slots/01-other/info.json", '{"name":"Other","icon":"car","project":"p9"}');
  hub.put("slots/01-other/program.bin", "x");
  const back = await session.addProgram(zip);
  assert.equal(back.slot, 2);
  files.forEach((file, i) => assert.ok(hub.read(`slots/${back.folder}/${file}`).equals(before[i]), file));

  const info = Buffer.from('{"name":"A","icon":"car","project":"p3"}');
  for (const bad of [Buffer.from("no"), zipSync({ "program.bin": info }), zipSync({ "info.json": info }), zipSync({ "info.json": info, "program.bin": info, "../../system/x": info })]) await fails(session.addProgram(bad), "bad-program");
  assert.deepEqual(readdirSync(join(hub.card, "slots")).sort(), ["01-other", back.folder]);
});

test("new firmware: the port is free meanwhile, and the app connects again", async () => {
  const { hub, session, seen } = await start({ firmware: "0.1.0" });
  assert.equal(session.state().update, "hub-older");
  let closed = false;
  const link = await hub.open();
  session.options.open = async () => ({ ...link, close: async () => void (closed = true) });
  await session.connect("USB");
  const parts = [];
  session.options.writeFirmware = async (port, onProgress) => {
    assert.deepEqual([port, closed, session.state().status, session.writing], ["USB", true, "closed", true]);
    onProgress(0.5);
    session.options.firmwareVersion = async () => "0.0.0"; // the hub's own version now
    // The new firmware starts, and works on its Nano before it answers.
    let silent = 3;
    hub.onSend = (message) => (message.do === "hello" && silent-- > 0 ? "drop" : undefined);
  };
  const state = await session.writeFirmware("USB", (part) => parts.push(part));
  assert.deepEqual([state.status, state.update, session.writing], ["connected", "same", false]);
  assert.deepEqual(parts, [0.5]);
  // It fails: the hub isn't connected, and Restore hub can be pressed again.
  session.options.writeFirmware = async () => {
    throw Object.assign(new Error(), { code: "x" });
  };
  await assert.rejects(session.writeFirmware("USB"));
  assert.deepEqual([session.state().status, session.writing], ["closed", false]);
  assert.ok(seen.states.length);
});

test("one controller: a phone that drives makes hello busy", async () => {
  const { hub, session } = await start({ connect: false });
  await hub.cmd('phone 0 {"do":"hello","id":1,"app":"Phone","protocol":"1.0"}');
  await fails(session.connect("USB"), "busy");
});

test("another first version number: only hello and bye work", async () => {
  const { session } = await start({
    setUp: (hub) => (hub.onReply = (reply) => (reply.protocol ? { ...reply, protocol: "2.0" } : undefined)),
  });
  assert.equal(session.state().status, "needs-update");
  assert.equal(session.state().update, "hub-newer");
  await fails(session.request("stop"), "needs-update");
  await fails(save(session), "needs-update");
});

test("Serial.print text and messages in small pieces share the cable", async () => {
  const { hub, session, seen } = await start({ setUp: (hub) => (hub.pieces = 3) });
  hub.text("count 1\r\n");
  const reply = await session.request("read", { source: "button" });
  assert.equal(reply.value, "none");
  await until("text", () => seen.text.includes("count 1\r\n"));
  assert.equal(seen.text, "count 1\r\n");
});

test("actions end with done: finished, replaced and stopped", async () => {
  const { hub, session } = await start();
  const note = session.perform("sound.note", { note: "C4", ms: 100 });
  await until("note sent", () => count(hub, "sound.note"));
  await session.request("ping");
  await hub.advance(300);
  assert.deepEqual(await note, { stopped: false, why: undefined });
  const first = session.perform("motor.drive", { cm: 100 });
  const second = session.perform("motor.drive", { cm: 100 });
  assert.deepEqual(await first, { stopped: true, why: "replaced" });
  await session.request("stop");
  assert.deepEqual(await second, { stopped: true, why: "stop" });
});

test("hub errors are typed, events pass, and a new distance sensor is asked again", async () => {
  const { hub, session, seen } = await start();
  await hub.cmd("press");
  await until("button", () => seen.events.some((e) => e.event === "button" && e.pressed));
  await session.request("port.setup", { port: 2, device: "distance" });
  const value = session.request("read", { source: "distance", port: 2 });
  await until("asked twice", () => count(hub, "read") >= 2);
  await hub.advance(600);
  assert.equal((await value).value, 12.3);
  await fails(session.request("servo.move", { servo: 3, angle: 10 }), "bad-value");
  await fails(session.request("sound.melody", { notes: Array.from({ length: 300 }, () => ["C4", 100]) }), "too-long");
  await hub.cmd("hub 0");
  await fails(session.request("motor.drive", { cm: 1 }), "hub-off");
  await until("power event", () => seen.events.some((e) => e.event === "power" && e.hubOn === false));
  assert.equal(session.state().hub.hubOn, false);
  await hub.cmd("hub 1");
  await until("the switch is on again", () => session.state().hub.hubOn);
});

test("a lost message or answer is a timeout, and the next one works", async () => {
  const { hub, session } = await start();
  hub.onSend = (m) => (m.do === "stop" ? "drop" : undefined);
  await fails(session.request("stop"), "timeout");
  hub.onSend = undefined;
  hub.onReply = (r) => (r.value !== undefined ? "drop" : undefined);
  await fails(session.request("read", { source: "button" }), "timeout");
  hub.onReply = undefined;
  await session.request("stop");
});

test("ping when there is nothing else; no answer is silent, and it comes back", async () => {
  const { hub, session, seen } = await start({ timing: { pingMs: 25, answerMs: 100 } });
  await until("pings", () => count(hub, "ping") >= 3);
  hub.onSend = () => "drop";
  await until("silent", () => session.state().status === "silent");
  hub.onSend = undefined;
  await until("back", () => session.state().status === "connected");
  assert.ok(seen.states.includes("silent"));
});

test("holding OK disconnects; a program starting ends the connection; hello connects again", async () => {
  const { hub, session, seen } = await start();
  const drive = session.perform("motor.drive", { cm: 500 });
  await until("driving", () => count(hub, "motor.drive"));
  await session.request("ping");
  await hub.cmd("holdOk");
  assert.equal((await drive).stopped, true);
  await until("idle", () => session.state().status === "idle");
  assert.equal(session.state().reason, "disconnected");
  await fails(session.request("stop"), "not-paired");
  await session.connect("USB");
  assert.equal(session.state().status, "connected");
  await hub.cmd("programStarts Race");
  await until("ended", () => session.state().reason === "program");
  assert.ok(seen.events.some((e) => e.event === "program" && e.name === "Race"));
});

test("a cable pulled out closes the connection and fails what was waiting", async () => {
  const { hub, session } = await start();
  hub.onReply = () => "drop";
  const waiting = session.request("stop");
  hub.unplug();
  await fails(waiting, "lost");
  assert.deepEqual([session.state().status, session.state().reason], ["closed", "lost"]);
});

test("slot choice: the project's own, else the lowest free number; folder names", () => {
  const slot = (n, project) => ({ slot: n, folder: `0${n}-x`, project });
  assert.deepEqual(chooseSlot([slot(1, "a"), slot(3, "b")], "b", "New"), { slot: 3, folder: "03-x" });
  assert.deepEqual(chooseSlot([slot(1, "a"), slot(3, "b")], "c", "Café Racer 2!"), { slot: 2, folder: "02-cafe-racer-2" });
  assert.equal(folderName("  Line -- follower  "), "line-follower");
  assert.equal(chooseSlot([], "c", "!!!").folder, "01-program");
  assert.equal(chooseSlot([], "c", "سباق السيارات").folder, "01-program");
  const full = Array.from({ length: 99 }, (_, i) => ({ slot: i + 1, folder: "x", project: "a" }));
  assert.throws(() => chooseSlot(full, "c", "x"), { code: "no-free-slot" });
});

test("saving: packed at 921,600, two pieces on the way; again goes to the same slot", async () => {
  const { hub, session } = await start();
  const data = program(200_000);
  const progress = [];
  const where = await session.saveProgram({ project: "p1", name: "Line follower", icon: "line", program: data }, (f) => progress.push(f));
  assert.deepEqual(where, { slot: 1, folder: "01-line-follower" });
  assert.deepEqual(hub.read(`${LINE}/program.bin`), data);
  assert.deepEqual(JSON.parse(hub.read(`${LINE}/info.json`)), { name: "Line follower", icon: "line", project: "p1" });
  assert.deepEqual(hub.speeds, [921600, 115200]);
  assert.equal(hub.baud, 115200);
  assert.equal(hub.mostOnTheWay, 2);
  assert.equal(progress.at(-1), 1);
  const first = hub.sent.find((m) => m.do === "file.write" && m.path.endsWith("program.bin"));
  assert.deepEqual([first.packed, first.size], [true, data.length]);

  hub.put(`${LINE}/data/scores.txt`, "7");
  assert.deepEqual(await save(session, { name: "Renamed" }), where);
  assert.equal(hub.read(`${LINE}/data/scores.txt`).toString(), "7");
  assert.equal((await save(session, { project: "p2", name: "Sumo" })).folder, "02-sumo");
  assert.deepEqual((await session.listSlots()).map((s) => s.project), ["p1", "p2"]);
  assert.equal(hub.restarts, 0);
});

test("messages from the screens wait while the speed changes", async () => {
  const { hub, session } = await start();
  let saving = true;
  const saved = save(session, { program: program(100_000) }).finally(() => (saving = false));
  let asked = 0;
  while (saving) {
    await session.request("read", { source: "button" });
    asked++;
    await new Promise((done) => setTimeout(done, 1));
  }
  await saved;
  assert.ok(asked > 5);
  assert.deepEqual(hub.speeds, [921600, 115200]);
});

test("names in any language: the folder is simple, the hub gets the typed name; 24 seen letters", async () => {
  const { hub, session } = await start();
  const name = "سَيّارة السباق"; // with marks that don't count as letters
  assert.equal((await save(session, { name })).folder, "01-program");
  assert.equal(JSON.parse(hub.read("slots/01-program/info.json")).name, name);
  assert.equal((await session.listSlots())[0].name, name);
  const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}"; // one letter to the eye
  await save(session, { project: "p2", name: "é".normalize("NFD").repeat(23) + family });
  await fails(save(session, { project: "p3", name: "a".repeat(25) }), "bad-name");
  await fails(save(session, { project: "p3", name: "   " }), "bad-name");
});

test("the hub can't unpack: the file goes unpacked", async () => {
  const { hub, session } = await start();
  hub.onSend = (m) => (m.do === "file.write" && m.packed ? { ok: false, error: "failed" } : undefined);
  await save(session);
  assert.equal(hub.read(`${LINE}/program.bin`).length, 30_000);
});

test("921,600 doesn't work at all: the hub falls silent and everything goes at 115,200", async () => {
  const { hub, session } = await start();
  // The hub changes speed, but nothing gets through any more.
  hub.onSend = () => (hub.baud === 921600 ? "drop" : undefined);
  await save(session);
  assert.equal(hub.read(`${LINE}/program.bin`).length, 30_000);
  assert.deepEqual(hub.speeds, [921600, 115200]);
  assert.equal(hub.baud, 115200);
});

test("a piece lost at 921,600: the file is sent again at 115,200", async () => {
  const { hub, session } = await start();
  let lose = true;
  hub.onSend = (m) => (lose && m.do === "file.write" && m.from === 4096 ? ((lose = false), "drop") : undefined);
  const data = program(30_000);
  await save(session, { program: data });
  assert.deepEqual(hub.read(`${LINE}/program.bin`), data);
  assert.equal(hub.speeds.at(-1), 115200);
});

test("cancelled in the app, or with OK on the hub: the old program stays", async () => {
  const { hub, session } = await start();
  hub.put(`${LINE}/info.json`, '{"name":"Old","icon":"car","project":"p1"}');
  hub.put(`${LINE}/program.bin`, "old");
  let pieces = 0;
  hub.onSend = (m) => void (m.path?.endsWith("program.bin") && ++pieces === 6 && session.cancelSave());
  await fails(save(session, { program: program(100_000) }), "cancelled");
  assert.equal(hub.read(`${LINE}/program.bin`).toString(), "old");
  await until("dropped", () => !leftovers(hub).length);
  assert.equal(session.state().status, "connected");
  assert.equal(hub.baud, 115200);

  pieces = 0;
  hub.onSend = (m) => void (m.path?.endsWith("program.bin") && ++pieces === 6 && hub.cmd("cancelSave"));
  await fails(save(session, { program: program(100_000) }), "cancelled");
  assert.equal(hub.read(`${LINE}/program.bin`).toString(), "old");
  hub.onSend = undefined;
  await save(session);
});

test("cancel deletes only a slot that this save made and left without a program", async () => {
  const { hub, session } = await start();
  const cancelAt = (stop) => {
    let pieces = 0;
    hub.onSend = (m) => void (m.path?.endsWith("program.bin") && ++pieces === 6 && stop());
  };
  const big = { program: program(100_000) };
  for (const stop of [() => session.cancelSave(), () => hub.cmd("cancelSave")]) {
    cancelAt(stop);
    await fails(save(session, big), "cancelled");
    await until("gone", () => !hub.has(LINE));
    assert.deepEqual(leftovers(hub), []);
  }
  // A folder that was there before stays, also without a program.
  hub.put("slots/01-mine/info.json", '{"name":"Mine","icon":"car","project":"p1"}');
  hub.put("slots/02-other/program.bin", "x");
  cancelAt(() => session.cancelSave());
  await fails(save(session, big), "cancelled");
  assert.ok(hub.has("slots/01-mine/info.json"));
  // Cancelled before anything was written: nothing to delete.
  hub.onSend = (m) => void (m.do === "slot.list" && session.cancelSave());
  await fails(save(session, { project: "p3" }), "cancelled");
  assert.deepEqual((await session.listSlots()).map((s) => s.folder).sort(), ["01-mine", "02-other"]);
});

test("a phone page: its files packed for the phone, index.html last; cancelled halfway it goes", async () => {
  const { hub, session } = await start();
  const files = { "index.html": Buffer.from("<html>"), "page.js": randomBytes(9000) };
  const page = { program: undefined, web: files, icon: "remote" };
  hub.onSend = (m) => void (m.path?.endsWith("page.js.gz") && m.from > 4000 && session.cancelSave());
  await fails(save(session, page), "cancelled");
  await until("gone", () => !hub.has(LINE));
  hub.onSend = undefined;
  hub.sent.length = 0;
  await save(session, page);
  const { gunzipSync } = await import("node:zlib");
  for (const [name, data] of Object.entries(files)) assert.deepEqual(gunzipSync(hub.read(`${LINE}/web/${name}.gz`)), data);
  assert.deepEqual(hub.sent.filter((m) => m.do === "file.finish").map((m) => m.path.split("/").at(-1)), ["info.json", "page.js.gz", "index.html.gz"]);
  assert.ok(!hub.has(`${LINE}/program.bin`));
  assert.deepEqual((await hub.cmd("pages 0")).map((line) => JSON.parse(line).slots.length), [1]);
  await fails(save(session, { program: undefined }), "bad-value");
});

test("the cable is cut while saving: lost, and the old program stays", async () => {
  const { hub, session } = await start();
  hub.put(`${LINE}/info.json`, '{"name":"Old","icon":"car","project":"p1"}');
  hub.put(`${LINE}/program.bin`, "old");
  let pieces = 0;
  hub.onSend = (m) => {
    if (m.path?.endsWith("program.bin") && ++pieces === 8) {
      hub.unplug();
      return "drop";
    }
  };
  await fails(save(session, { program: program(100_000) }), "lost");
  await hub.advance(2500);
  await hub.cmd("work");
  assert.equal(hub.read(`${LINE}/program.bin`).toString(), "old");
  assert.deepEqual(leftovers(hub), []);
  assert.equal(hub.baud, 115200);
});

test("a full, missing or unreadable card; formatting puts the pictures back", async () => {
  const { hub, session } = await start();
  await hub.cmd("freeKB 10");
  await fails(save(session), "card-full");
  await hub.cmd("freeKB 100000");
  assert.deepEqual(await session.cardInfo(), { sizeKB: 1900000, freeKB: 100000 });
  await hub.cmd("cardState 0");
  await fails(save(session), "no-card");
  await fails(session.formatCard(), "no-card");
  await hub.cmd("cardState 1");
  await fails(save(session), "bad-card");
  await session.formatCard();
  assert.deepEqual(hub.read("system/pictures.bin"), PICTURES);
  assert.equal(session.state().pictures, "restored");
  assert.deepEqual(hub.read("system/lang/en.json"), ENGLISH);
  await save(session);
});

test("pictures: put back after hello when missing or old, and when a face needs them", async () => {
  const missing = await start({ pictures: false });
  assert.equal(missing.session.state().pictures, "restored");
  assert.deepEqual(missing.hub.read("system/pictures.bin"), PICTURES);
  assert.equal(missing.hub.sent.find((m) => m.do === "file.write").restore, true);

  const old = Buffer.from(PICTURES);
  old[9] ^= 1;
  const { hub, session } = await start({ pictures: false, setUp: (hub) => hub.put("system/pictures.bin", old) });
  assert.equal(session.state().pictures, "restored");
  assert.deepEqual(hub.read("system/pictures.bin"), PICTURES);

  // A card without pictures put in while connected.
  const { rmSync } = await import("node:fs");
  rmSync(join(hub.card, "system/pictures.bin"));
  await hub.cmd("pictures 0");
  await session.request("face.show", { face: "happy" });
  assert.deepEqual(hub.read("system/pictures.bin"), PICTURES);
});

test("the hub's words go on the card when they are missing or old, over USB", async () => {
  const { hub } = await start();
  assert.deepEqual(hub.read("system/lang/en.json"), ENGLISH);
  const old = await start({ setUp: (hub) => hub.put("system/lang/en.json", "{}") });
  assert.deepEqual(old.hub.read("system/lang/en.json"), ENGLISH);
  const same = await start({ setUp: (hub) => hub.put("system/lang/en.json", ENGLISH) });
  assert.ok(!same.hub.sent.some((m) => m.do === "file.write"), "nothing to send");
});

test("a program that doesn't answer: the port stays open, and saving restarts the hub", async () => {
  const { hub, session, seen } = await start({ timing: { startMs: 700 }, setUp: (hub) => (hub.deaf = true) });
  assert.equal(session.state().status, "no-answer");
  hub.text("still here\n");
  await until("text", () => seen.text.includes("still here"));
  await save(session);
  assert.equal(hub.restarts, 1);
  assert.equal(session.state().status, "connected");
  assert.ok(seen.text.includes("Mihawk hub"));
});

test("a running program is left with a restart before files", async () => {
  let running = true;
  const { hub, session } = await start({
    setUp: (hub) => (hub.onReply = (r) => (r.mode && running ? { ...r, mode: "program" } : undefined)),
  });
  assert.equal(session.state().pictures, "skipped");
  assert.equal(hub.restarts, 0);
  hub.onSend = () => void (running = hub.restarts === 0);
  await session.listSlots();
  assert.equal(hub.restarts, 1);
});

test("files: write, list, read, rename and delete; /system is protected", async () => {
  const { session } = await start();
  const data = randomBytes(5000);
  await session.writeFile("/slots/02-car/web/index.html", data);
  assert.deepEqual(await session.listFiles("/slots/02-car/web"), [{ name: "index.html", size: 5000 }]);
  assert.deepEqual(await session.readFile("/slots/02-car/web/index.html"), data);
  await session.renameFile("/slots/02-car/web/index.html", "/slots/02-car/web/a.html");
  await session.deleteFile("/slots/02-car");
  await fails(session.listFiles("/slots/02-car"), "not-found");
  await fails(session.deleteFile("/system/pictures.bin"), "protected");
  await fails(session.writeFile("/system/x", data), "protected");
});

// ---- Bluetooth ----

// The learner presses OK (or left) on the hub.
async function answer(hub, session, yes = true) {
  await until("asking", () => session.state().status === "asking" && hub.sent.some((m) => m.do === "pair"));
  let asks;
  for (const end = Date.now() + 3000; asks !== "Laptop 3"; asks = (await hub.cmd("asks"))[0]) assert.ok(Date.now() < end);
  await hub.cmd(`answer ${yes ? 1 : 0}`);
}
async function overBluetooth(options = {}) {
  const made = await start({ connect: false, ...options });
  const connecting = made.session.connectBluetooth();
  await answer(made.hub, made.session);
  await connecting;
  return made;
}

test("Bluetooth: a new hub asks Connect?, gives a key, and doesn't ask next time", async () => {
  const { hub, session, keys } = await overBluetooth();
  assert.deepEqual([session.state().status, session.state().via, session.state().path], ["connected", "bluetooth", "Mihawk-4F2A"]);
  assert.match(keys.get("Mihawk-4F2A"), /^[0-9a-f]{32}$/);
  assert.equal((await session.request("read", { source: "button" })).value, "none");
  await session.disconnect();
  assert.equal(session.state().status, "closed");
  hub.sent.length = 0;
  await session.connectBluetooth();
  assert.equal(session.state().status, "connected");
  assert.equal(count(hub, "pair"), 0);
  assert.equal(hub.sent[0].key, keys.get("Mihawk-4F2A"));
});

test("Bluetooth: no, no answer in 30 seconds, and giving up while it asks", async () => {
  const { hub, session, keys } = await start({ connect: false });
  const refused = session.connectBluetooth();
  await answer(hub, session, false);
  await fails(refused, "not-allowed");
  assert.equal(session.state().status, "closed");

  const slow = session.connectBluetooth();
  await until("asking", () => session.state().status === "asking" && count(hub, "pair") === 2);
  await session.request("ping").catch(() => {});
  await hub.advance(30_000);
  await fails(slow, "not-allowed");

  const given = session.connectBluetooth();
  await until("asking", () => session.state().status === "asking" && count(hub, "pair") === 3);
  const gone = session.disconnect();
  await fails(given, "cancelled");
  await gone;
  assert.equal(keys.size, 0);
  assert.equal((await hub.cmd("asks"))[0], "-");
});

test("Bluetooth: a lost link is made again without asking; what ran is stopped", async () => {
  const { hub, session, seen } = await overBluetooth();
  const drive = session.perform("motor.drive", { cm: 500 });
  await until("driving", () => count(hub, "motor.drive"));
  await session.request("ping");
  hub.inRange = false;
  await hub.btDown();
  assert.deepEqual(await drive, { stopped: true, why: "lost" });
  assert.equal(session.state().status, "reconnecting");
  await fails(session.request("stop"), "lost");
  setTimeout(() => (hub.inRange = true), 100);
  await until("back", () => session.state().status === "connected");
  assert.ok(seen.states.includes("reconnecting"));
  assert.equal(count(hub, "pair"), 1);
  assert.equal(count(hub, "motor.drive"), 1, "blocks don't restart");
  await session.request("stop");
});

test("Bluetooth: it gives up after the time, or when the learner disconnects", async () => {
  const { hub, session } = await overBluetooth({ timing: { reconnectMs: 200 } });
  hub.inRange = false;
  await hub.btDown();
  await until("gave up", () => session.state().status === "closed");
  assert.equal(session.state().reason, "lost");

  const second = await overBluetooth();
  second.hub.inRange = false;
  await second.hub.btDown();
  assert.equal(second.session.state().status, "reconnecting");
  await second.session.disconnect();
  second.hub.inRange = true;
  await new Promise((done) => setTimeout(done, 100));
  assert.equal(second.session.state().status, "closed");
});

test("Bluetooth: holding OK disconnects, nothing reconnects, and the hub asks again", async () => {
  const { hub, session, seen } = await overBluetooth();
  await hub.cmd("holdOk");
  await until("closed", () => session.state().status === "closed");
  assert.equal(session.state().reason, "disconnected");
  assert.ok(!seen.states.includes("reconnecting"));
  const again = session.connectBluetooth();
  await answer(hub, session);
  await again;
  assert.equal(count(hub, "pair"), 2);
});

test("Bluetooth: files and slots don't work, and the speed isn't touched", async () => {
  const { hub, session } = await overBluetooth();
  await fails(save(session), "wrong-mode");
  await fails(session.listSlots(), "wrong-mode");
  await fails(session.formatCard(), "wrong-mode");
  await hub.cmd("pictures 0");
  await fails(session.request("face.show", { face: "happy" }), "not-found");
  assert.equal(count(hub, "usb.speed") + count(hub, "file.write") + count(hub, "file.read"), 0);
  assert.equal(hub.restarts, 0);
});
