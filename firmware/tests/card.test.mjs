// Tests saving programs to the card (firmware/libraries/MihawkRobot, Files) with a folder on this
// computer in place of the card (docs/protocol/app-to-hub.md, D-028 points 40-47).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { after, before, test } from "node:test";
import { crc32, deflateSync } from "node:zlib";
import { buildRobot } from "./pc-build.mjs";

let exe;
before(() => {
  exe = buildRobot("card");
});
const running = [];
const folders = [];
after(async () => {
  await Promise.all(running.map((p) => new Promise((done) => p.once("exit", done) && p.kill())));
  folders.forEach((f) => rmSync(f, { recursive: true, force: true }));
});

async function hub() {
  const card = mkdtempSync(join(tmpdir(), "mihawk-card-"));
  folders.push(card);
  const child = spawn(exe, { stdio: ["pipe", "pipe", "inherit"] });
  running.push(child);
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let id = 0;
  const cmd = async (text) => {
    child.stdin.write(`${text}\n`);
    const out = [];
    for (;;) {
      const { value, done } = await lines.next();
      assert.ok(!done, `the hub code crashed at: ${text.slice(0, 200)}`);
      if (value === "=") return out;
      out.push(value);
    }
  };
  const replies = (out) => out.filter((l) => l.startsWith("< ")).map((l) => JSON.parse(l.slice(2)));
  const h = {
    card,
    cmd,
    at: (path) => join(card, path),
    has: (path) => existsSync(join(card, path)),
    put: (path, data) => {
      mkdirSync(join(card, path, ".."), { recursive: true });
      writeFileSync(join(card, path), data);
    },
    send: async (what, values = {}) => replies(await cmd(`app ${JSON.stringify({ do: what, id: ++id, ...values })}`)),
    work: async () => replies(await cmd("work")),
    app: async (what, values = {}) => {
      const reply = [...(await h.send(what, values)), ...(await h.work())].find((m) => m.id === id);
      assert.ok(reply, `no reply to ${what}`);
      return reply;
    },
    did: async () => {
      const [changed, saved, start, saving, icon, percent] = (await cmd("did"))[0].split("|");
      return { changed: changed === "1", saved, start, saving, icon, percent: Number(percent) };
    },
    /** Sends a whole file like the app does. Answers the first error, or undefined. */
    save: async (path, data, { packed = true, more = {}, check, until = Infinity } = {}) => {
      const sent = packed ? deflateSync(data) : data;
      for (let from = 0, n = 0; from < sent.length || !from; from += 1024) {
        if (n++ >= until) return "stopped";
        const first = from ? {} : { size: data.length, ...(packed && { packed: true }), ...more };
        const r = await h.app("file.write", { path, from, data: sent.subarray(from, from + 1024).toString("base64"), ...first });
        if (!r.ok) return r.error;
      }
      return (await h.app("file.finish", { path, size: data.length, check: check ?? crc32(data).toString(16).padStart(8, "0") })).error;
    },
  };
  await cmd(`card ${card}`);
  assert.equal((await h.app("hello", { app: "Mihawk Lab", protocol: "1.0" })).ok, true);
  return h;
}

// Like a real program: parts that pack well and parts that don't.
const program = (size, letter = "a") => {
  const data = Buffer.alloc(size, letter.repeat(50) + "0123456789");
  for (let at = 0; at + 3000 < size; at += 9000) randomBytes(3000).copy(data, at);
  return data;
};
const LINE = "/slots/03-line-follower/";
const info = (name, project) => Buffer.from(JSON.stringify({ name, icon: "line", project }));

test("a new program: info and packed program arrive, and the hub knows which one is new", async () => {
  const h = await hub();
  assert.equal(await h.save(`${LINE}info.json`, info("Line follower", "p1"), { packed: false }), undefined);
  assert.equal((await h.did()).saved, "-");
  const data = program(400_000);
  assert.equal(await h.save(`${LINE}program.bin`, data), undefined);
  assert.deepEqual(readFileSync(h.at(`${LINE}program.bin`)), data);
  assert.deepEqual(await h.did(), { changed: true, saved: "03-line-follower", start: "-", saving: "-", icon: "line", percent: 100 });
  assert.equal((await h.did()).saved, "-", "told once");
  assert.deepEqual(readdirSync(h.at("system")), []);
});

test("sizes around the unpacker's window, an empty file, and an unpacked one", async () => {
  const h = await hub();
  for (const size of [0, 1, 1023, 1024, 1025, 32767, 32768, 32769, 65536, 100_000])
    for (const packed of [true, false])
      for (const data of [program(size), Buffer.alloc(size)]) {
        assert.equal(await h.save("/slots/01-a/data/x.bin", data, { packed }), undefined, `${size} ${packed}`);
        assert.deepEqual(readFileSync(h.at("/slots/01-a/data/x.bin")), data);
      }
});

test("the screen gets the name, the icon and the percent; small files don't show", async () => {
  const h = await hub();
  await h.save(`${LINE}info.json`, info('Café "2"', "p1"), { packed: false });
  await h.save(`${LINE}program.bin`, program(200_000), { packed: false, until: 50 });
  const d = await h.did();
  assert.deepEqual([d.saving, d.icon, d.percent], ['Café "2"', "line", 25]);
  await h.app("slot.list");
  assert.equal((await h.did()).saving, 'Café "2"', "a list doesn't disturb it");
  await h.save(`${LINE}info.json`, info("Other", "p1"), { packed: false, until: 0 });
  await h.app("file.write", { path: `${LINE}info.json`, from: 0, size: 100, data: "" });
  assert.equal((await h.did()).saving, "-");
});

test("a new program replaces the old one, and its data stays", async () => {
  const h = await hub();
  h.put(`${LINE}program.bin`, "old");
  h.put(`${LINE}data/scores.txt`, "7");
  assert.equal(await h.save(`${LINE}program.bin`, program(50_000)), undefined);
  assert.equal(readFileSync(h.at(`${LINE}program.bin`)).length, 50_000);
  assert.equal(readFileSync(h.at(`${LINE}data/scores.txt`), "utf8"), "7");
});

test("a wrong check, broken packing, too much or too little data: the old program stays", async () => {
  const h = await hub();
  h.put(`${LINE}program.bin`, "old");
  const path = `${LINE}program.bin`;
  const data = program(20_000);
  assert.equal(await h.save(path, data, { check: "00000000" }), "failed");
  assert.equal((await h.app("file.write", { path, from: 0, size: 9, packed: true, data: Buffer.from("not packed").toString("base64") })).error, "failed");
  assert.equal(await h.save(path, data, { more: { size: 10 } }), "failed");
  assert.equal(await h.save(path, data, { packed: false, more: { size: 10 } }), "failed");
  assert.equal(await h.save(path, data, { more: { size: 30_000 } }), "failed");
  const half = deflateSync(data).subarray(0, 500);
  await h.app("file.write", { path, from: 0, size: data.length, packed: true, data: half.toString("base64") });
  assert.equal((await h.app("file.finish", { path, size: data.length, check: "12345678" })).error, "failed");
  assert.equal(readFileSync(h.at(path), "utf8"), "old");
  assert.deepEqual(readdirSync(h.at("system")), []);
  const d = await h.did();
  assert.deepEqual([d.changed, d.saved, d.saving], [false, "-", "-"]);
});

test("the power goes at any moment: afterwards there is the old or the new program, whole, and nothing else", async () => {
  const h = await hub();
  const path = `${LINE}program.bin`;
  const data = program(6000);
  mkdirSync(h.at("system"));
  let olds = 0;
  let news = 0;
  for (let changes = 0; ; changes++) {
    h.put(path, "old");
    await h.cmd(`powerFor ${changes}`);
    const error = await h.save(path, data, { packed: false });
    await h.cmd("recover");
    const now = readFileSync(h.at(path));
    if (now.equals(data)) news++;
    else {
      assert.equal(now.toString(), "old", `after ${changes} changes`);
      olds++;
    }
    assert.deepEqual(readdirSync(h.at("system")), [], `after ${changes} changes`);
    if (!error) {
      assert.ok(now.equals(data));
      break;
    }
  }
  assert.ok(olds > 5 && news > 1, `${olds} ${news}`);
});

test("the power goes while a new hub recovers, too", async () => {
  const h = await hub();
  const path = `${LINE}program.bin`;
  for (let changes = 0; changes < 6; changes++) {
    h.put(path, "old");
    h.put("/system/save.part", "new");
    h.put("/system/save.to", `${path}\n`);
    await h.cmd(`powerFor ${changes}`);
    // The same steps as recover(), but with the power going: a second recover() ends it.
    await h.cmd("recoverNow");
    await h.cmd("recover");
    assert.equal(readFileSync(h.at(path), "utf8"), "new");
    assert.deepEqual(readdirSync(h.at("system")), []);
  }
  h.put(path, "old");
  h.put("/system/save.part", "ne");
  h.put("/system/save.to", path.slice(0, 9)); // the power went while the path was written
  await h.cmd("recover");
  assert.equal(readFileSync(h.at(path), "utf8"), "old");
  assert.ok(!h.has("/slots/03"));
});

test("holding OK cancels: the app hears it, the old program stays, and it can start again", async () => {
  const h = await hub();
  const path = `${LINE}program.bin`;
  h.put(path, "old");
  const data = program(20_000);
  await h.save(path, data, { packed: false, until: 3 });
  await h.cmd("cancelSave");
  assert.equal((await h.app("file.write", { path, from: 3072, data: "" })).error, "cancelled");
  assert.equal((await h.app("file.finish", { path, size: 1, check: "00000000" })).error, "cancelled");
  assert.equal(readFileSync(h.at(path), "utf8"), "old");
  assert.equal(await h.save(path, data), undefined);
});

test("lost contact or an empty battery drops the unfinished file", async () => {
  const h = await hub();
  const path = `${LINE}program.bin`;
  await h.save(path, program(20_000), { packed: false, until: 3 });
  await h.cmd("run 2500");
  await h.cmd("work");
  assert.equal((await h.did()).saving, "-");
  assert.ok(!h.has("/system/save.part"));
  assert.equal((await h.app("file.write", { path, from: 3072, data: "" })).error, "bad-value");
  await h.cmd("battery 1");
  assert.equal(await h.save(path, program(9000)), undefined, "saving is allowed during the warning");
  await h.cmd("battery 2");
  assert.equal(await h.save(path, program(9000)), "battery-low");
  await h.cmd("battery 0");
  await h.cmd("hub 0");
  assert.equal(await h.save(path, program(9000)), "hub-off");
});

test("two pieces may be on the way; a third gets busy", async () => {
  const h = await hub();
  const piece = Buffer.alloc(1024, "x").toString("base64");
  assert.deepEqual(await h.send("file.write", { path: "/a.txt", from: 0, size: 3072, data: piece }), []);
  assert.deepEqual(await h.send("file.write", { path: "/a.txt", from: 1024, data: piece }), []);
  assert.equal((await h.send("file.write", { path: "/a.txt", from: 2048, data: piece }))[0].error, "busy");
  assert.equal((await h.send("ping"))[0].ok, true, "other messages go on");
  assert.deepEqual((await h.work()).map((m) => m.ok), [true, true]);
  assert.equal((await h.app("file.write", { path: "/a.txt", from: 5000, data: piece })).error, "bad-value");
});

test("an answer never goes to the next app", async () => {
  const h = await hub();
  await h.send("card.info");
  await h.send("bye");
  await h.send("hello", { app: "Other", protocol: "1.0" });
  assert.deepEqual(await h.work(), []);
});

test("full card, no card, a card that can't be read, and formatting", async () => {
  const h = await hub();
  await h.cmd("freeKB 10");
  assert.equal(await h.save("/big.bin", program(20_000)), "card-full");
  await h.cmd("freeKB 100000");
  assert.deepEqual([(await h.app("card.info")).sizeKB, (await h.app("card.info")).freeKB], [1900000, 100000]);
  await h.cmd("cardState 0");
  assert.equal((await h.app("slot.list")).error, "no-card");
  assert.equal((await h.app("card.format", { confirm: true })).error, "no-card");
  await h.cmd("cardState 1");
  assert.equal((await h.app("slot.list")).error, "bad-card");
  h.put(`${LINE}program.bin`, "old");
  assert.equal((await h.app("card.format")).error, "bad-value");
  assert.ok(h.has(`${LINE}program.bin`));
  assert.equal((await h.app("card.format", { confirm: true })).ok, true);
  assert.deepEqual(readdirSync(h.card).sort(), ["slots", "system"]);
  assert.equal((await h.did()).changed, true);
});

test("/system is protected, except for putting the default files back", async () => {
  const h = await hub();
  h.put("/system/settings.json", "{}");
  for (const path of ["/system/settings.json", "/SYSTEM/x", "/System/lang/en.json"]) assert.equal(await h.save(path, Buffer.from("x")), "protected", path);
  assert.equal((await h.app("file.delete", { path: "/system" })).error, "protected");
  assert.equal((await h.app("file.delete", { path: "/Slots" })).error, "protected");
  assert.equal((await h.app("file.delete", { path: "/" })).error, "protected");
  assert.equal((await h.app("file.rename", { path: "/system/settings.json", to: "/a" })).error, "protected");
  h.put("/a.txt", "a");
  assert.equal((await h.app("file.rename", { path: "/a.txt", to: "/system/a" })).error, "protected");
  assert.equal(await h.save("/system/lang/en.json", Buffer.from("{}"), { more: { restore: true } }), undefined);
  assert.ok(h.has("/system/lang/en.json"));
  for (const path of ["", "a", "/a/", "//a", "/../a", "/a/..", "/system./x", "/system /x", "/SYSTEM~1/x", "/a:b", `/${"a".repeat(120)}`])
    assert.equal((await h.app("file.write", { path, from: 0, size: 0, data: "" })).error, "bad-value", path);
});

test("the hub's language: English at first, and only one whose words are on the card", async () => {
  const h = await hub();
  const now = async () => (await h.app("settings.get")).language;
  assert.equal(await now(), "en");
  assert.equal((await h.app("settings.set", { language: "ar" })).error, "not-found");
  assert.ok(!h.has("/system/settings.json"));
  h.put("/system/lang/ar.json", "{}");
  await h.did();
  assert.equal((await h.app("settings.set", { language: "ar" })).ok, true);
  assert.equal((await h.did()).changed, true, "the hub reads its words again");
  assert.deepEqual(JSON.parse(readFileSync(h.at("/system/settings.json"), "utf8")), { language: "ar" });
  assert.equal(await now(), "ar");
  assert.equal((await h.app("settings.set", { language: "en" })).ok, true);
  assert.equal(await now(), "en");
  assert.deepEqual(readdirSync(h.at("/system")).sort(), ["lang", "settings.json"], "nothing is left over");
  for (const language of [undefined, 5, "", "a", "../x", "EN", "-ar", "ar-", "toolongname"]) assert.equal((await h.app("settings.set", { language })).error, "bad-value", String(language));
  h.put("/system/settings.json", "broken");
  assert.equal(await now(), "en");
  assert.equal(await h.save("/a.bin", program(5000), { until: 1 }), "stopped");
  assert.equal((await h.app("settings.set", { language: "ar" })).error, "busy", "while a file is coming in");
});

test("slots: a list in parts, with names, icons and project IDs", async () => {
  const h = await hub();
  assert.deepEqual((await h.app("slot.list")).slots, []);
  for (let n = 1; n <= 40; n++) {
    const folder = `/slots/${String(n).padStart(2, "0")}-program`;
    h.put(`${folder}/info.json`, info(`Program ${n}`, `id-${n}`));
    h.put(`${folder}/program.bin`, "x");
  }
  h.put("/slots/41-broken/info.json", "{");
  h.put("/slots/notes/readme.txt", "x");
  const all = [];
  let parts = 0;
  for (let from = 0; from !== undefined; parts++) {
    const r = await h.app("slot.list", { from });
    all.push(...r.slots);
    from = r.next;
  }
  assert.ok(parts > 2);
  assert.equal(all.length, 41);
  assert.deepEqual(all[4], { slot: 5, folder: "05-program", name: "Program 5", icon: "line", project: "id-5" });
  assert.deepEqual(all[40], { slot: 41, folder: "41-broken", name: "41-broken", icon: "", project: "" });
  assert.equal((await h.app("slot.run", { slot: 7 })).ok, true);
  assert.equal((await h.did()).start, "07-program");
  assert.equal((await h.app("slot.run", { slot: 41 })).error, "not-found");
  assert.equal((await h.app("slot.run", { slot: 0 })).error, "bad-value");
});

test("files: list, read, rename and delete", async () => {
  const h = await hub();
  const data = randomBytes(2500);
  h.put(`${LINE}data/log.bin`, data);
  h.put(`${LINE}web/deep/a.html`, "x");
  assert.deepEqual((await h.app("file.list", { path: LINE.slice(0, -1) })).files, [{ name: "data", folder: true }, { name: "web", folder: true }]);
  assert.deepEqual((await h.app("file.list", { path: `${LINE}data` })).files, [{ name: "log.bin", size: 2500 }]);
  assert.equal((await h.app("file.list", { path: "/none" })).error, "not-found");
  const got = [];
  for (let from = 0; ; ) {
    const r = await h.app("file.read", { path: `${LINE}data/log.bin`, from });
    const piece = Buffer.from(r.data, "base64");
    got.push(piece);
    from += piece.length;
    if (from >= r.size) break;
  }
  assert.deepEqual(Buffer.concat(got), data);
  assert.equal((await h.app("file.rename", { path: LINE.slice(0, -1), to: "/slots/04-new" })).ok, true);
  assert.ok(h.has("/slots/04-new/data/log.bin"));
  assert.equal((await h.app("file.rename", { path: "/slots/04-new", to: "/slots/04-new/web/x" })).error, "bad-value");
  assert.equal((await h.app("file.delete", { path: "/slots/04-new" })).ok, true);
  assert.deepEqual(readdirSync(h.at("slots")), []);
  assert.equal((await h.app("file.delete", { path: "/slots/04-new" })).error, "not-found");
});

test("files don't work over Bluetooth", async () => {
  const h = await hub();
  await h.send("bye");
  await h.cmd("loadKeys 1");
  await h.cmd("up");
  await h.cmd(`bt {"do":"hello","id":1,"app":"A","protocol":"1.0","key":"${"64".repeat(16)}"}`);
  assert.match((await h.cmd('bt {"do":"slot.list","id":2}'))[0], /wrong-mode/);
});

test("a program starts: the app is told and let go, and no app gets in before the restart", async () => {
  const h = await hub();
  await h.send("motor.run", { left: 50, right: 50 });
  const out = await h.cmd('programStarts Say "hi"');
  assert.ok(out.includes('< {"event":"program","state":"started","name":"Say \\"hi\\""}'), out.join("\n"));
  await h.cmd("run 500");
  assert.match((await h.cmd("where"))[0], / 0 0 /);
  assert.equal((await h.send("ping"))[0].error, "not-paired");
  assert.equal((await h.send("hello", { app: "A", protocol: "1.0" }))[0].error, "busy");
  await h.cmd("programFailed");
  assert.equal((await h.send("hello", { app: "A", protocol: "1.0" }))[0].ok, true);
});

test("the phone's list has only the programs with a web page, also over several parts", async () => {
  const h = await hub();
  const pages = async (from) => JSON.parse((await h.cmd(`pages ${from}`))[0]);
  assert.deepEqual((await pages(0)).slots, []);
  h.put(`${LINE}program.bin`, "x");
  h.put("/slots/09-car/info.json", info("Phone car", "p9"));
  h.put("/slots/09-car/web/index.html", "x");
  h.put("/slots/10-lamp/web/index.html.gz", "x");
  assert.deepEqual((await pages(0)).slots.map((s) => [s.folder, s.name]), [["09-car", "Phone car"], ["10-lamp", "10-lamp"]]);
  for (let n = 11; n <= 50; n++) h.put(`/slots/${n}-page/web/index.html`, "x");
  const all = [];
  for (let from = 0; from !== undefined; ) {
    const r = await pages(from);
    all.push(...r.slots);
    from = r.next;
  }
  assert.equal(all.length, 42);
  await h.cmd("cardState 0");
  assert.deepEqual((await pages(0)).slots, []);
});

test("page addresses reach the web folder of a slot, and nothing else", async () => {
  const h = await hub();
  const page = async (address) => (await h.cmd(`page ${address}`))[0];
  assert.equal(await page("/p/09-car/"), "/slots/09-car/web/index.html|text/html; charset=utf-8");
  assert.equal(await page("/p/09-car/img/my%20car.png?v=2"), "/slots/09-car/web/img/my car.png|image/png");
  for (const bad of ["/", "/p/", "/p/09-car", "/p//x", "/p/../system/settings.json", "/p/09-car/../program.bin", "/p/09-car/%2e%2e/info.json", "/p/09-car/..%2finfo.json", "/p/09-car/a%00.html", "/p/09-car/%4", "/p/09-car/a:b", `/p/09-car/${"a".repeat(120)}`, "/system/settings.json"])
    assert.equal(await page(bad), "-|-", bad);
});
