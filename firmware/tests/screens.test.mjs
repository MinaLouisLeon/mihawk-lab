// Tests the real Launcher and its screens on this computer (D-014 stack 9, D-028).
// A picture of every screen is saved in firmware/tests/build/screens/pictures/.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { after, before, test } from "node:test";
import { crc32, deflateSync } from "node:zlib";
import { buildScreens } from "./pc-build.mjs";

const pictures = resolve(import.meta.dirname, "build", "screens", "pictures");
const LEFT = 1;
const OK = 2;
const RIGHT = 3;
const NOTHING = 0;
const START = 1;
const ALLOW = 2;
const REFUSE = 3;

let exe;
before(() => {
  exe = buildScreens();
  mkdirSync(pictures, { recursive: true });
});

const running = [];
after(() => running.forEach((p) => p.kill()));

function hub() {
  const child = spawn(exe, { stdio: ["pipe", "pipe", "inherit"] });
  running.push(child);
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const send = async (...parts) => {
    child.stdin.write(`${parts.join("|")}\n`);
    const { value, done } = await lines.next();
    assert.ok(!done, "the Launcher crashed");
    return value;
  };
  const numbers = (line) => {
    const [todo, selected] = line.split(" ").map(Number);
    return { todo, selected };
  };
  return {
    send,
    press: async (button) => {
      const r = numbers(await send("press", button));
      await send("run", 300);
      return r;
    },
    run: async (ms) => numbers(await send("run", ms)),
    look: async (name) => {
      const raw = join(pictures, `${name}.raw`);
      await send("save", raw);
      const rgb = readFileSync(raw);
      rmSync(raw);
      writeFileSync(join(pictures, `${name}.png`), png(rgb));
      // The neighbours of the choosing screens are meant to be cut off by the round edge. Nothing else is.
      if (!/^(choose|slid|fresh)/.test(name)) assert.equal(outsideGlass(rgb), 0, `${name}: something is outside the round glass`);
      return rgb;
    },
  };
}

function png(rgb) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.from([0, 0, 0, 240, 0, 0, 0, 240, 8, 2, 0, 0, 0]);
  const rows = Buffer.alloc(240 * 721);
  for (let y = 0; y < 240; y++) rgb.copy(rows, y * 721 + 1, y * 720, (y + 1) * 720);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

const same = (a, b) => Buffer.compare(a, b) === 0;
/** Pixels that differ from the background outside the round glass: they would be cut off. */
function outsideGlass(rgb) {
  let n = 0;
  for (let y = 0; y < 240; y++)
    for (let x = 0; x < 240; x++) {
      const i = (y * 240 + x) * 3;
      const lit = Math.abs(rgb[i] - 8) + Math.abs(rgb[i + 1] - 20) + Math.abs(rgb[i + 2] - 33) > 60;
      if (lit && Math.hypot(x - 119.5, y - 119.5) > 120) n++;
    }
  return n;
}

const PROGRAMS = [["Driver car", "car"], ["Line follower", "line"], ["Radar scanner", "radar"], ["My robot", "car"]];
async function withPrograms(list = PROGRAMS, select = 1) {
  const h = hub();
  for (const p of list) await h.send("program", ...p);
  await h.send("changed", select);
  await h.run(50);
  return h;
}

test("it starts with the last program selected, and OK runs it", async () => {
  const h = await withPrograms();
  await h.look("choose");
  assert.deepEqual(await h.press(OK), { todo: START, selected: 1 });
});

test("left and right choose; the ends stop; the last item opens the QR code", async () => {
  const h = await withPrograms();
  assert.equal((await h.press(LEFT)).selected, 0);
  await h.look("choose-first");
  assert.equal((await h.press(LEFT)).selected, 0);
  for (const at of [1, 2, 3, 4, 4]) assert.equal((await h.press(RIGHT)).selected, at);
  const phone = await h.look("choose-phone");
  await h.send("qr", ...testCode());
  assert.equal((await h.press(OK)).todo, NOTHING);
  const code = await h.look("phone");
  assert.ok(!same(phone, code));
  await h.press(OK);
  assert.ok(same(phone, await h.look("choose-phone")), "a button closes the QR code");
});

test("sliding ends exactly where a fresh screen would be", async () => {
  const slid = await withPrograms();
  await slid.press(RIGHT);
  await slid.send("press", RIGHT); // two quick presses, before the first slide ends
  await slid.send("run", 40);
  await slid.look("sliding");
  await slid.press(LEFT);
  await slid.run(400);
  const fresh = await withPrograms(PROGRAMS, 2);
  assert.ok(same(await slid.look("slid"), await fresh.look("fresh")));
});

test("each of the ten program icons has its own picture; an unknown one shows the car", async () => {
  const icons = ["hello", "car", "obstacle", "line", "pet", "radar", "gripper", "dance", "remote", "trophy"];
  const h = await withPrograms([...icons, "unknown"].map((n) => ["Robot", n]), 0);
  const seen = {};
  for (const [i, name] of [...icons, "unknown"].entries()) {
    await h.look(`choose-icon-${name}`);
    await h.send("starting", "Robot", name); // the icon alone, without neighbours and dots
    seen[name] = (await h.look(`icon-${name}`)).toString("base64");
    await h.send("card", 0);
    await h.run(20);
    await h.send("card", 1);
    await h.run(20);
    if (i < icons.length) await h.press(RIGHT);
  }
  assert.equal(new Set(icons.map((n) => seen[n])).size, 10);
  assert.equal(seen.unknown, seen.car);
});

test("no programs on the card: only the phone", async () => {
  const h = await withPrograms([]);
  await h.look("choose-empty");
  assert.deepEqual(await h.press(RIGHT), { todo: NOTHING, selected: 0 });
});

test("many programs, long names and unknown icons", async () => {
  const list = Array.from({ length: 30 }, (_, i) => [`A very long program name number ${i}`, "nothing-like-this"]);
  const h = await withPrograms(list, 15);
  await h.look("choose-many");
  for (let i = 0; i < 40; i++) await h.press(RIGHT);
  assert.equal((await h.run(10)).selected, 30);
});

test("a long name slides to its end and back; one that fits stays still", async () => {
  const still = await withPrograms([["Line follower", "line"]], 0);
  await still.run(500);
  await still.send("pixels");
  await still.run(8000);
  assert.equal(await still.send("pixels"), "0");

  const h = await withPrograms([["Obstacle avoider", "obstacle"], ["Line follower", "line"]], 0);
  const start = await h.look("choose-name-start");
  await h.run(1000);
  assert.ok(same(start, await h.look("choose-name-start")), "it rests first");
  let end = start;
  let moves = 0;
  let back = false;
  for (let i = 0; i < 80; i++) {
    await h.run(100);
    const now = await h.look("choose-name-moving");
    if (!same(now, end)) moves++;
    else if (moves > 3 && !same(now, start)) writeFileSync(join(pictures, "choose-name-end.png"), png(now));
    if (moves > 3 && same(now, start)) back = true;
    end = now;
  }
  assert.ok(moves > 5 && back);
  await h.press(RIGHT);
  await h.run(300);
  await h.press(LEFT);
  await h.run(300);
  assert.ok(same(start, await h.look("choose-name-again")), "it starts from the beginning each time");
});

test("no card, and the card comes back", async () => {
  const h = await withPrograms();
  const choose = await h.look("choose");
  await h.send("card", 0);
  await h.run(20);
  assert.ok(!same(choose, await h.look("insert-card")));
  assert.equal((await h.press(OK)).todo, NOTHING);
  await h.send("card", 1);
  await h.run(20);
  assert.ok(same(choose, await h.look("choose")));
});

test("Connect?: OK is yes, left is no, right does nothing", async () => {
  const h = await withPrograms();
  await h.send("ask", "Laptop 3");
  await h.run(20);
  await h.look("connect");
  assert.equal((await h.press(RIGHT)).todo, NOTHING);
  assert.equal((await h.press(LEFT)).todo, REFUSE);
  assert.equal((await h.press(OK)).todo, ALLOW);
  await h.send("ask", "");
  await h.send("app", "Laptop 3");
  await h.run(20);
  await h.look("connected");
});

test("a button pressed just before a new screen appears doesn't answer that screen", async () => {
  const h = await withPrograms();
  await h.send("ask", "Laptop 3");
  assert.equal((await h.press(OK)).todo, NOTHING);
});

test("low battery warns for a few seconds; empty stays, and nothing can start", async () => {
  const h = await withPrograms();
  const choose = await h.look("choose");
  await h.send("battery", 1, 20);
  await h.run(3900);
  const low = await h.look("battery-low");
  assert.ok(!same(choose, low));
  await h.run(200);
  const after = await h.look("choose-battery-low");
  assert.ok(!same(low, after) && !same(choose, after), "back to the programs, with a gold battery");
  await h.send("battery", 2, 0);
  await h.run(20);
  await h.look("battery-empty");
  assert.equal((await h.press(OK)).todo, NOTHING);
});

test("hub switched off, updating, and a stopped program", async () => {
  const h = await withPrograms();
  await h.send("stopped");
  await h.send("updating", 1);
  await h.send("hub", 0);
  await h.run(20);
  await h.look("switch-on");
  await h.send("pixels");
  await h.run(2000);
  assert.equal(await h.send("pixels"), "0", "drawn once, then nothing on the shared wires");
  await h.send("hub", 1);
  await h.run(20);
  await h.look("updating");
  await h.send("updating", 0);
  await h.run(20);
  await h.look("stopped");
  assert.equal((await h.press(LEFT)).todo, NOTHING);
  await h.look("stopped-still");
  assert.equal((await h.press(OK)).todo, NOTHING);
  assert.deepEqual(await h.press(OK), { todo: START, selected: 1 });
});

test("a broken program file says to send it again, not that the program stopped", async () => {
  const h = await withPrograms();
  await h.send("stopped");
  await h.run(20);
  const stopped = await h.look("stopped");
  await h.press(OK);
  await h.send("broken");
  await h.run(20);
  assert.ok(!same(stopped, await h.look("broken")));
  assert.equal((await h.press(LEFT)).todo, NOTHING);
  assert.equal((await h.press(OK)).todo, NOTHING, "OK only closes the message");
  assert.deepEqual(await h.press(OK), { todo: START, selected: 1 });
});

test("starting a program, and a wrong port", async () => {
  const h = await withPrograms();
  await h.send("starting", "Line follower", "line");
  await h.send("progress", 62);
  await h.look("starting");
  // A long name must not touch the ring.
  await h.send("starting", "Obstacle avoider W", "car");
  const rgb = await h.look("starting-long");
  let touching = 0;
  for (let y = 0; y < 240; y++)
    for (let x = 0; x < 240; x++) {
      const far = Math.hypot(x - 119.5, y - 119.5);
      const blue = rgb[(y * 240 + x) * 3 + 2];
      if (far > 104 && far < 116 && blue > 120) touching++;
    }
  assert.equal(touching, 0);
  for (const [port, device] of [[2, "Distance sensor"], [5, "Line sensor"]]) {
    await h.send("port", port, device);
    await h.look(`port-${port}`);
  }
});

test("other languages: words with accents, and a longer text", async () => {
  const h = await withPrograms();
  await h.send("text", 9, "Insérez la carte mémoire");
  await h.send("card", 0);
  await h.run(20);
  await h.look("insert-card-french");
});

test("long names stay inside the round glass", async () => {
  for (const c of [["ask", "A computer with a really long name"], ["app", "A computer with a really long name"]]) {
    const h = await withPrograms();
    await h.send(...c);
    await h.run(20);
    await h.look(`long-${c[0]}`);
  }
});

test("LVGL's memory is enough after a lot of use", async () => {
  const h = await withPrograms(PROGRAMS, 0);
  for (let i = 0; i < 60; i++) {
    await h.press([RIGHT, RIGHT, LEFT, OK][i % 4]);
    await h.send("card", i % 7 ? 1 : 0);
  }
  const used = Number(await h.send("memory"));
  console.log(`  LVGL memory: at most ${used} of 40960 bytes`);
  assert.ok(used < 30000);
});

test("buttons: each voltage, bouncing, and OK still held from a program", async () => {
  const h = hub();
  assert.equal(await h.send("buttons", 3100, 10, 595, 10, 3100, 10, 1055, 10, 3100, 10, 1650, 10), "123");
  assert.equal(await h.send("buttons", 3100, 10, 1055, 2, 3100, 1, 1055, 1, 3100, 2, 1055, 20), "2", "bouncing counts once");
  assert.equal(await h.send("buttons", 1055, 100, 3100, 10), "", "OK was already down at the start");
  assert.equal(await h.send("buttons", 1055, 100, 3100, 10, 1055, 10), "2");
});

test("battery: only the weakest cell counts, and short dips don't", async () => {
  const h = hub();
  assert.equal(await h.send("gauge", 3900, 9, 3300, 4, 3900, 1), "000 73");
  assert.equal(await h.send("gauge", 3390, 5, 3450, 5, 3500, 1), "110 31");
  assert.equal(await h.send("gauge", 3190, 5, 3900, 20), "22 73", "empty stays until the hub is switched off");
});

/** Looks like a QR code of the right size (29 x 29). The hub makes the real one with Espressif's library. */
function testCode() {
  const n = 29;
  const corner = (x, y) => {
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
      const d = Math.max(Math.abs(x - cx), Math.abs(y - cy));
      if (d <= 4) return d !== 2 && d !== 4;
    }
    return undefined;
  };
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => ((corner(x, y) ?? ((x * 7 + y * 13 + x * y) % 5 < 2)) ? 1 : 0)).join(""));
}
