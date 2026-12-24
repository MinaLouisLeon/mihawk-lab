// Tests the hub's live mode (firmware/libraries/MihawkRobot) with a pretend robot
// (docs/protocol/app-to-hub.md, D-028 points 17-27).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { after, before, test } from "node:test";
import { buildRobot } from "./pc-build.mjs";

let exe;
before(() => {
  exe = buildRobot();
});
const running = [];
after(() => running.forEach((p) => p.kill()));

function pretendRobot() {
  const child = spawn(exe, { stdio: ["pipe", "pipe", "inherit"] });
  running.push(child);
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let id = 0;
  const cmd = async (text) => {
    child.stdin.write(`${text}\n`);
    const out = [];
    for (;;) {
      const { value, done } = await lines.next();
      assert.ok(!done, `the hub code crashed at: ${text}`);
      if (value === "=") return out;
      out.push(value);
    }
  };
  const messages = (out, sign = "< ") => out.filter((l) => l.startsWith(sign)).map((l) => JSON.parse(l.slice(sign.length)));
  const r = {
    cmd,
    // Sends a message; answers the reply. `all` has everything that happened.
    app: async (what, values = {}) => {
      const out = await cmd(`app ${JSON.stringify({ do: what, id: ++id, ...values })}`);
      const reply = messages(out).find((m) => m.id === id && !m.event);
      assert.ok(reply, `no reply to ${what}`);
      return { ...reply, all: out, events: messages(out).filter((m) => m.event) };
    },
    // The same over Bluetooth.
    bt: async (what, values = {}) => {
      const all = await cmd(`bt ${JSON.stringify({ do: what, id: ++id, ...values })}`);
      const got = messages(all, "<< ");
      return { ...got.find((m) => m.id === id && !m.event), all, events: got.filter((m) => m.event) };
    },
    btEvents: async (text) => messages(await cmd(text), "<< "),
    hello: () => r.app("hello", { app: "Mihawk Lab", protocol: "1.0" }),
    // Time passes. The app sends a ping every second, like the real one.
    run: async (ms) => {
      const events = [];
      for (let left = ms; left > 0; left -= 500) {
        await cmd('app {"do":"ping"}');
        events.push(...messages(await cmd(`run ${Math.min(left, 500)}`)).filter((m) => m.event));
      }
      return events;
    },
    where: async () => {
      const [cm, degrees, left, right, brake] = (await cmd("where"))[0].split(" ").map(Number);
      return { cm, degrees, left, right, brake };
    },
    lastId: () => id,
  };
  return r;
}

async function connected() {
  const r = pretendRobot();
  assert.equal((await r.hello()).ok, true);
  return r;
}
const near = (value, want, by, what) => assert.ok(Math.abs(value - want) <= by, `${what}: ${value}, wanted ${want} ± ${by}`);

test("hello comes first, and says who the hub is", async () => {
  const r = pretendRobot();
  assert.equal((await r.app("motor.run", { left: 50, right: 50 })).error, "not-paired");
  const h = await r.hello();
  assert.deepEqual(
    [h.ok, h.name, h.protocol, h.firmware, h.nano, h.mode, h.card, h.hubOn, h.paired],
    [true, "Mihawk-4F2A", "1.0", "0.0.0", "0.1.0", "launcher", true, true, true],
  );
  assert.deepEqual(await r.cmd("connected"), ["Mihawk Lab"]);
});

test("an app with another main version can only say hello", async () => {
  const r = pretendRobot();
  assert.equal((await r.app("hello", { app: "New", protocol: "2.0" })).ok, true);
  assert.equal((await r.app("ping")).error, "not-paired");
});

test("a learner's own text on the cable, broken and too long messages do no harm", async () => {
  const r = await connected();
  assert.deepEqual(await r.cmd('text hello from Serial.print {"do":"motor.run","left":50,"right":50}'), []);
  for (const bad of ['{"do":', "[]", "{}", '{"do"}', '{"do":5}', '{"id":1,"do":"motor.drive","cm":"far"}', '{"do":"motor.drive","cm":nan}', '{"do":"sound.melody","notes":[[[1,2],3]]}'])
    assert.match((await r.cmd(`app ${bad}`))[0], /"ok":false,"error":"bad-value"/, bad);
  assert.deepEqual(await r.cmd(`app {"do":"ping","x":"${"a".repeat(3000)}"}`), []);
  assert.equal((await r.app("ping")).ok, true);
  assert.equal((await r.app("fly")).error, "unknown");
  assert.equal((await r.where()).left, 0);
});

test("the app's name: letters of other languages, and never half a letter", async () => {
  const r = pretendRobot();
  await r.cmd('app {"do":"hello","protocol":"1.0","app":"Caf\\u00e9 \\"1\\""}');
  assert.deepEqual(await r.cmd("connected"), ['Café "1"']);
  await r.cmd(`app {"do":"hello","protocol":"1.0","app":"${"a".repeat(31)}é"}`);
  assert.deepEqual(await r.cmd("connected"), ["a".repeat(31)]);
});

test("driving is straight, although one motor is stronger, and tells when it ends", async () => {
  const r = await connected();
  assert.equal((await r.app("motor.drive", { cm: 60 })).ok, true);
  const id = r.lastId();
  const events = await r.run(4000);
  assert.deepEqual(events, [{ event: "done", id }]);
  const w = await r.where();
  near(w.degrees, 0, 4, "direction");
  assert.ok(w.cm > 40 && w.cm < 80, `${w.cm} cm`);
  assert.equal(w.left, 0);
});

test("without the motion sensor it still drives, but turning gives an error", async () => {
  const r = await connected();
  await r.cmd("sensor 0");
  await r.run(100);
  assert.equal((await r.app("motor.turn", { deg: 90 })).error, "no-device");
  assert.equal((await r.app("read", { source: "motion" })).error, "no-device");
  await r.app("motor.drive", { cm: 60 });
  assert.equal((await r.run(4000)).length, 1);
  assert.ok((await r.where()).cm > 40);
});

test("the test drive teaches the hub real centimetres", async () => {
  const r = await connected();
  await r.app("motor.testDrive");
  assert.equal((await r.run(3000)).length, 1);
  const measured = (await r.where()).cm;
  const set = await r.app("motor.setDistance", { cm: measured });
  assert.match(set.all.join(), /save/);
  await r.app("motor.drive", { cm: 50 });
  await r.run(4000);
  near((await r.where()).cm - measured, 50, 3, "cm");
  await r.app("motor.drive", { cm: -50 });
  await r.run(4000);
  near((await r.where()).cm - measured, 0, 5, "cm back");
});

test("turning right, left and a full circle", async () => {
  const r = await connected();
  let at = 0;
  for (const deg of [90, -90, 45, 360]) {
    await r.app("motor.turn", { deg });
    const id = r.lastId();
    assert.deepEqual(await r.run(6000), [{ event: "done", id }]);
    at += deg;
    near((await r.where()).degrees, at, 6, `turn ${deg}`);
    near((await r.app("read", { source: "motion" })).value, (await r.where()).degrees, 3, "the motion value");
  }
});

test("a robot that is stuck gives up turning", async () => {
  const r = await connected();
  await r.cmd("stuck 1");
  await r.app("motor.turn", { deg: 90 });
  const id = r.lastId();
  assert.deepEqual(await r.run(4000), [{ event: "done", id, stopped: true, why: "stuck" }]);
  assert.equal((await r.where()).left, 0);
});

test("a new action replaces the old one; other parts go on", async () => {
  const r = await connected();
  await r.app("motor.drive", { cm: 200 });
  const first = r.lastId();
  await r.app("sound.note", { note: "A4", ms: 1000 });
  const note = r.lastId();
  const second = await r.app("motor.run", { left: -30, right: 30 });
  assert.deepEqual(second.events, [{ event: "done", id: first, stopped: true, why: "replaced" }]);
  assert.deepEqual(await r.run(1500), [{ event: "done", id: note }]);
  const w = await r.where();
  assert.ok(w.left < 0 && w.right > 0);
});

test("the motors never get more than about 6 V", async () => {
  const r = await connected();
  for (const volts of [8.4, 7.4, 6.6]) {
    await r.cmd(`volts ${volts}`);
    await r.app("motor.run", { left: 100, right: 100 });
    await r.run(100);
    const w = await r.where();
    assert.ok((Math.max(w.left, w.right) / 1000) * volts <= 6.01, `${volts} V`);
  }
  await r.cmd("unknown");
  await r.run(100);
  assert.ok(((await r.where()).left / 1000) * 8.4 <= 6.01, "battery not measured yet");
});

test("the blocks end by themselves: servos hold. Stop also releases them", async () => {
  const r = await connected();
  await r.app("servo.move", { servo: 1, angle: 90 });
  await r.app("motor.run", { left: 50, right: 50 });
  await r.run(500);
  const end = await r.app("end");
  assert.doesNotMatch(end.all.join(), /servoOff/);
  await r.run(500);
  assert.equal((await r.where()).left, 0);
  await r.app("sound.melody", { notes: [["C4", 500], ["-", 100], ["F#5", 500]] });
  const id = r.lastId();
  const stop = await r.app("stop");
  assert.match(stop.all.join(), /nano servoOff 0/);
  assert.deepEqual(stop.events, [{ event: "done", id, stopped: true, why: "stop" }]);
});

test("servos: the angle, the limits, and when they arrive", async () => {
  const r = await connected();
  assert.match((await r.app("servo.move", { servo: 2, angle: 180, ms: 1000 })).all.join(), /nano servo 1 2400 1000/);
  const id = r.lastId();
  assert.deepEqual(await r.run(1000), []);
  assert.deepEqual(await r.run(500), [{ event: "done", id }]);
  for (const bad of [{ servo: 3, angle: 90 }, { servo: 1, angle: 181 }, { servo: 1 }]) assert.equal((await r.app("servo.move", bad)).error, "bad-value");
});

test("notes and melodies", async () => {
  const r = await connected();
  await r.app("sound.melody", { notes: [["A4", 200], ["-", 100], ["C4", 200]] });
  const tones = (await r.cmd("run 600")).filter((l) => l.startsWith("tone")).map((l) => Number(l.slice(5)));
  assert.deepEqual(tones, [440, 0, 262, 0]);
  for (const note of ["H4", "C9", "", "c4", "C"]) assert.equal((await r.app("sound.note", { note, ms: 100 })).error, "bad-value", note);
  assert.equal((await r.app("sound.melody", { notes: Array(128).fill(["C4", 10]) })).ok, true);
  assert.equal((await r.app("sound.melody", { notes: Array(129).fill(["C4", 10]) })).error, "bad-value");
});

test("distance and line sensors", async () => {
  const r = await connected();
  assert.equal((await r.app("read", { source: "distance", port: 2 })).error, "wrong-mode");
  assert.match((await r.app("port.setup", { port: 2, device: "distance" })).all.join(), /nano port 2 2/);
  assert.equal((await r.app("read", { source: "distance", port: 2 })).error, "busy");
  await r.run(200);
  assert.equal((await r.app("read", { source: "distance", port: 2 })).value, 12.3);
  await r.cmd("mm 65535");
  assert.equal((await r.app("read", { source: "distance", port: 2 })).value, 400);
  await r.cmd("missing 2");
  assert.deepEqual(await r.run(100), [{ event: "port", port: 2, problem: "missing" }]);
  assert.equal((await r.app("read", { source: "distance", port: 2 })).error, "no-device");
  await r.app("port.setup", { port: 1, device: "line" });
  assert.equal((await r.app("read", { source: "line", port: 1 })).value, false);
  await r.cmd("bits 1");
  assert.equal((await r.app("read", { source: "line", port: 1 })).value, true);
});

test("pins", async () => {
  const r = await connected();
  assert.equal((await r.app("pin.write", { pin: "PORT2_A", value: 1 })).error, "wrong-mode");
  await r.app("port.setup", { port: 2, device: "pins" });
  assert.match((await r.app("pin.mode", { pin: "PORT2_B", mode: "output" })).all.join(), /nano mode 3 3/);
  assert.match((await r.app("pin.write", { pin: "PORT2_B", value: 1 })).all.join(), /nano write 3 1/);
  await r.cmd("bits 8");
  assert.equal((await r.app("read", { source: "pin", pin: "PORT2_B" })).value, 1);
  await r.app("pin.mode", { pin: "PORT2_A", mode: "analog" });
  await r.cmd("analog 777");
  assert.equal((await r.app("read", { source: "pin", pin: "PORT2_A" })).value, 777);
  assert.equal((await r.app("pin.mode", { pin: "PORT2_B", mode: "analog" })).error, "bad-value");
  assert.equal((await r.app("read", { source: "pin", pin: "PORT6_A" })).error, "bad-value");
  await r.cmd("nano 0");
  assert.equal((await r.app("pin.write", { pin: "PORT2_B", value: 0 })).error, "failed");
});

test("watched values come by themselves, also after a short silence", async () => {
  const r = await connected();
  await r.app("port.setup", { port: 3, device: "distance" });
  await r.app("watch", { list: [{ source: "battery" }, { source: "distance", port: 3 }, { source: "line", port: 4 }, { source: "button" }], everyMs: 100 });
  await r.run(200);
  await r.cmd("press");
  const events = await r.run(500);
  assert.equal(events.length, 5);
  assert.deepEqual(events[4].values, [80, 12.3, null, "left"]);
  await r.cmd("run 3000");
  assert.equal((await r.run(500)).length, 5);
  await r.app("watch", { list: [] });
  assert.deepEqual(await r.run(500), []);
  assert.equal((await r.app("watch", { list: Array(9).fill({ source: "battery" }) })).error, "bad-value");
});

test("two seconds without the app: everything stops, and the next message continues", async () => {
  const r = await connected();
  await r.app("servo.move", { servo: 1, angle: 10 });
  await r.run(1000);
  await r.app("motor.run", { left: 50, right: 50 });
  await r.app("usb.speed", { baud: 921600 });
  assert.deepEqual(await r.cmd("run 1900"), []);
  const out = await r.cmd("run 200");
  assert.ok(out.includes("nano servoOff 0") && out.includes("usb 115200"));
  await r.cmd("run 200");
  assert.equal((await r.where()).left, 0);
  assert.deepEqual(await r.cmd("connected"), ["-"]);
  assert.equal((await r.app("ping")).ok, true);
  assert.deepEqual(await r.cmd("connected"), ["Mihawk Lab"]);
});

test("USB speed: the answer still comes at the old speed", async () => {
  const r = await connected();
  const s = await r.app("usb.speed", { baud: 921600 });
  assert.match(s.all[0], /"ok":true/);
  assert.equal(s.all[1], "usb 921600");
  assert.equal((await r.app("usb.speed", { baud: 230400 })).error, "bad-value");
});

test("holding OK stops everything and disconnects", async () => {
  const r = await connected();
  await r.app("port.setup", { port: 1, device: "pins" });
  await r.app("motor.drive", { cm: 200 });
  const id = r.lastId();
  const out = await r.cmd("holdOk");
  assert.deepEqual(out, [`< {"event":"done","id":${id},"stopped":true,"why":"stop"}`, '< {"event":"disconnected"}', "nano stop 0"]);
  assert.equal((await r.app("motor.run", { left: 50, right: 50 })).error, "not-paired");
  await r.cmd("run 300");
  assert.equal((await r.where()).left, 0);
  assert.equal((await r.hello()).ok, true);
  assert.equal((await r.app("pin.write", { pin: "PORT1_A", value: 1 })).error, "wrong-mode");
});

test("bye: the answer, then everything is off", async () => {
  const r = await connected();
  await r.app("motor.run", { left: 50, right: 50 });
  assert.equal((await r.app("bye")).ok, true);
  await r.cmd("run 300");
  assert.equal((await r.where()).left, 0);
  assert.equal((await r.app("ping")).error, "not-paired");
});

test("the hub is switched off, and the battery is low or empty", async () => {
  const r = await connected();
  await r.app("motor.run", { left: 50, right: 50 });
  assert.deepEqual(await r.cmd("hub 0"), ['< {"event":"power","hubOn":false}']);
  await r.run(300);
  assert.equal((await r.where()).left, 0);
  for (const [what, values] of [["motor.run", { left: 5, right: 5 }], ["sound.note", { note: "C4", ms: 9 }], ["port.setup", { port: 1, device: "line" }], ["read", { source: "battery" }]])
    assert.equal((await r.app(what, values)).error, "hub-off", what);
  await r.cmd("hub 1");
  assert.match((await r.cmd("battery 1"))[0], /"cell1":4.00,"cell2":4.00,"state":"low"/);
  assert.equal((await r.app("motor.run", { left: 50, right: 50 })).ok, true);
  assert.match((await r.cmd("battery 2")).join(), /"state":"stopped"/);
  assert.equal((await r.app("motor.run", { left: 50, right: 50 })).error, "battery-low");
});

const LAPTOP = { app: "Laptop 3", protocol: "1.0" };
async function paired() {
  const r = pretendRobot();
  await r.cmd("up");
  await r.bt("hello", LAPTOP);
  await r.bt("pair", { app: "Laptop 3" });
  const [event] = await r.btEvents("answer 1");
  assert.equal(event.accepted, true);
  return { r, key: event.key };
}

test("Bluetooth: nothing works until OK is pressed on the hub", async () => {
  const r = pretendRobot();
  await r.cmd("up");
  assert.equal((await r.bt("pair", { app: "Laptop 3" })).error, "not-paired", "hello comes first");
  const h = await r.bt("hello", LAPTOP);
  assert.deepEqual([h.ok, h.paired, h.name], [true, false, "Mihawk-4F2A"]);
  assert.equal((await r.bt("motor.run", { left: 50, right: 50 })).error, "not-paired");
  assert.deepEqual(await r.cmd("asks"), ["-"]);
  assert.equal((await r.bt("pair", { app: "Laptop 3" })).ok, true);
  assert.deepEqual(await r.cmd("asks"), ["Laptop 3"]);
  assert.deepEqual(await r.cmd("free"), ["0"]);
  assert.equal((await r.bt("motor.run", { left: 50, right: 50 })).error, "not-paired");
  const [event] = await r.btEvents("answer 1");
  assert.match(event.key, /^[0-9a-f]{32}$/);
  assert.deepEqual(await r.cmd("connected"), ["Laptop 3"]);
  const run = await r.bt("motor.run", { left: 50, right: 50 });
  assert.equal(run.ok, true);
  assert.ok(run.all.every((l) => l.startsWith("<< ")), "answers go back over Bluetooth only");
  assert.equal((await r.bt("usb.speed", { baud: 921600 })).error, "wrong-mode");
});

test("Bluetooth: no, and no answer for 30 seconds", async () => {
  const r = pretendRobot();
  await r.cmd("up");
  await r.bt("hello", LAPTOP);
  await r.bt("pair", { app: "Laptop 3" });
  assert.deepEqual(await r.cmd("answer 0"), ['<< {"event":"pair","accepted":false}', "hang up"]);
  assert.equal((await r.bt("motor.stop")).error, "not-paired");
  await r.bt("pair", { app: "Laptop 3" });
  assert.deepEqual(await r.cmd("run 29000"), []);
  assert.deepEqual(await r.cmd("run 1100"), ['<< {"event":"pair","accepted":false}', "hang up"]);
  assert.deepEqual(await r.cmd("asks"), ["-"]);
  await r.bt("pair", { app: "Laptop 3" });
  await r.cmd("down");
  assert.deepEqual(await r.cmd("asks"), ["-"], "the computer went away");
});

test("Bluetooth: the key works next time; a wrong one doesn't", async () => {
  const { r, key } = await paired();
  await r.bt("motor.run", { left: 50, right: 50 });
  await r.cmd("run 100");
  await r.cmd("down");
  await r.cmd("run 300");
  assert.equal((await r.where()).left, 0, "a lost link stops the robot at once");
  assert.deepEqual(await r.cmd("free"), ["1"]);
  await r.cmd("up");
  assert.equal((await r.bt("ping")).error, "not-paired", "a new link must say hello");
  for (const bad of [key.replace(/0/g, "f"), key.slice(2), `${key}0`, key.toUpperCase().replace(/^../, "GG"), ""])
    assert.equal((await r.bt("hello", { ...LAPTOP, key: bad })).paired, false, bad);
  assert.equal((await r.bt("hello", { ...LAPTOP, key })).paired, true);
  assert.equal((await r.bt("motor.run", { left: 50, right: 50 })).ok, true);
  assert.equal((await r.bt("hello", { app: "New", protocol: "2.0", key })).ok, true);
  assert.equal((await r.bt("ping")).error, "not-paired", "another main version can only say hello");
});

test("Bluetooth: holding OK also forgets the computer", async () => {
  const { r, key } = await paired();
  const out = await r.cmd("holdOk");
  assert.equal(out[0], '<< {"event":"disconnected"}');
  assert.equal(out.at(-1), "hang up");
  assert.ok(out.includes("keys"), "an empty list is saved");
  await r.cmd("down");
  await r.cmd("up");
  assert.equal((await r.bt("hello", { ...LAPTOP, key })).paired, false);
});

test("Bluetooth: the hub remembers 8 computers; a ninth replaces the oldest", async () => {
  const r = pretendRobot();
  await r.cmd("loadKeys 8"); // 100 is the last used one, 107 the oldest
  const key = (n) => n.toString(16).padStart(2, "0").repeat(16);
  await r.cmd("up");
  const old = await r.bt("hello", { ...LAPTOP, key: key(107) });
  assert.equal(old.paired, true);
  assert.equal(old.all[0], "keys 107 100 101 102 103 104 105 106");
  await r.bt("bye");
  await r.cmd("down");
  await r.cmd("up");
  await r.bt("hello", LAPTOP);
  await r.bt("pair", { app: "Laptop 9" });
  assert.equal((await r.cmd("answer 1"))[0], "keys 1 107 100 101 102 103 104 105");
  assert.equal((await r.bt("hello", { ...LAPTOP, key: key(106) })).paired, false);
});

test("one app at a time, over USB and Bluetooth", async () => {
  const { r, key } = await paired();
  await r.bt("motor.run", { left: 50, right: 50 });
  assert.equal((await r.hello()).error, "busy");
  assert.equal((await r.app("motor.stop")).error, "not-paired");
  assert.deepEqual(await r.cmd("connected"), ["Laptop 3"], "the name didn't change");
  await r.cmd("run 100");
  assert.ok((await r.where()).left > 0);
  await r.cmd("run 2100"); // the Bluetooth app is silent
  assert.equal((await r.hello()).ok, true);
  assert.equal((await r.bt("hello", { ...LAPTOP, key })).error, "busy");
  assert.equal((await r.bt("pair", { app: "Laptop 3" })).error, "busy");
  await r.cmd("down");
  assert.deepEqual(await r.cmd("connected"), ["Mihawk Lab"], "the lost Bluetooth link was not in use");
});

test("a Bluetooth link that nobody uses ends after 10 seconds; one in use stays", async () => {
  const r = pretendRobot();
  await r.cmd("up");
  assert.deepEqual(await r.cmd("run 9900"), []);
  assert.deepEqual(await r.cmd("run 200"), ["hang up"]);
  const { r: used } = await paired();
  for (let i = 0; i < 15; i++) {
    assert.equal((await used.bt("ping")).ok, true);
    assert.deepEqual(await used.cmd("run 1000"), []);
  }
  assert.deepEqual(await used.cmd("run 5000"), [], "silent, but not for long");
  assert.ok((await used.cmd("run 7500")).includes("hang up"));
  assert.ok((await used.bt("bye")).all.includes("hang up"));
});

const [NONE, FACE, DISTANCE, LINE, MOTION, BATTERY, RADAR] = [0, 1, 2, 3, 4, 5, 6];
async function scene(r) {
  const [kind, face, port, missing, known, value, angle, toLeft] = (await r.cmd("scene"))[0].split(" ").map(Number);
  return { kind, face, port, missing, known, value, angle, toLeft };
}

test("faces stay until the blocks end or are stopped", async () => {
  const r = await connected();
  assert.equal((await scene(r)).kind, NONE);
  const names = ["calm", "happy", "laughing", "sad", "angry", "surprised", "sleepy", "love", "dizzy", "wink"];
  for (const [i, face] of names.entries()) {
    assert.equal((await r.app("face.show", { face })).ok, true);
    const s = await scene(r);
    assert.deepEqual([s.kind, s.face], [FACE, i]);
  }
  assert.equal((await r.app("face.show", { face: "grumpy" })).error, "bad-value");
  assert.equal((await r.app("face.show")).error, "bad-value");
  await r.run(3000);
  assert.equal((await scene(r)).kind, FACE);
  for (const how of ["end", "stop"]) {
    await r.app("face.show", { face: "happy" });
    await r.app(how);
    assert.equal((await scene(r)).kind, NONE, how);
  }
  await r.app("face.show", { face: "happy" });
  await r.cmd("run 2500");
  assert.equal((await scene(r)).kind, NONE, "the app is gone");
});

test("sensor values on the screen follow the sensors", async () => {
  const r = await connected();
  assert.equal((await r.app("face.value", { source: "distance", port: 2 })).error, "wrong-mode");
  await r.app("port.setup", { port: 2, device: "distance" });
  assert.equal((await r.app("face.value", { source: "distance", port: 2 })).ok, true, "just set up is fine");
  assert.deepEqual([(await scene(r)).kind, (await scene(r)).known], [DISTANCE, 0]);
  await r.run(300);
  assert.deepEqual([(await scene(r)).port, (await scene(r)).value], [2, 12]);
  await r.cmd("mm 65535");
  await r.run(100);
  assert.equal((await scene(r)).value, 400);
  await r.cmd("missing 2");
  await r.run(100);
  assert.equal((await scene(r)).missing, 1);
  await r.cmd("missing 0");
  await r.run(100);
  assert.equal((await scene(r)).missing, 0);
  await r.app("port.setup", { port: 1, device: "line" });
  await r.app("face.value", { source: "line", port: 1 });
  await r.cmd("bits 1");
  await r.run(100);
  assert.deepEqual([(await scene(r)).kind, (await scene(r)).value], [LINE, 1]);
  await r.app("face.value", { source: "battery" });
  await r.run(100);
  assert.deepEqual([(await scene(r)).kind, (await scene(r)).value], [BATTERY, 80]);
  await r.app("face.value", { source: "motion" });
  await r.app("motor.turn", { deg: -90 });
  await r.run(4000);
  const s = await scene(r);
  assert.equal(s.kind, MOTION);
  near(s.value, -90, 6, "turned left");
  assert.equal((await r.app("face.value", { source: "button" })).error, "bad-value");
});

test("the radar sweeps by itself, until another action takes its servo", async () => {
  const r = await connected();
  assert.equal((await r.app("face.radar", { servo: 1, port: 2 })).error, "wrong-mode");
  await r.app("port.setup", { port: 2, device: "distance" });
  const start = await r.app("face.radar", { servo: 1, port: 2 });
  assert.match(start.all.join(), /nano servo 0 500 500/);
  const seen = [];
  const moves = [];
  for (let i = 0; i < 70; i++) {
    if (i % 10 === 0) await r.app("ping");
    moves.push(...(await r.cmd("run 100")).filter((l) => l.startsWith("nano")));
    seen.push(await scene(r));
  }
  assert.deepEqual(moves, ["nano servo 0 2400 3000", "nano servo 0 500 3000", "nano servo 0 2400 3000"]);
  assert.ok(seen.every((s) => s.kind === RADAR && s.angle <= 180));
  assert.ok(seen.slice(8, 34).every((s, i, all) => s.toLeft && (!i || s.angle >= all[i - 1].angle)), "first to the left");
  assert.ok(seen.slice(37, 64).every((s, i, all) => !s.toLeft && (!i || s.angle <= all[i - 1].angle)), "then back");
  assert.equal(seen.at(-1).value, 12);
  assert.equal((await r.app("face.radar", { servo: 1, port: 2 })).all.length, 1, "the same block again changes nothing");
  await r.app("servo.move", { servo: 2, angle: 10 });
  assert.equal((await scene(r)).kind, RADAR);
  await r.app("servo.move", { servo: 1, angle: 90 });
  assert.equal((await scene(r)).kind, NONE);
  await r.app("face.radar", { servo: 1, port: 2 });
  await r.run(1000);
  await r.app("face.show", { face: "wink" });
  assert.deepEqual((await r.cmd("run 4000")).filter((l) => l.startsWith("nano servo ")), []);
  await r.app("face.radar", { servo: 1, port: 2 });
  await r.app("end");
  assert.equal((await scene(r)).kind, RADAR, "it goes on when the blocks end");
  assert.ok((await r.cmd("run 900")).some((l) => l.startsWith("nano servo 0")), "and still moves");
  assert.match((await r.app("stop")).all.join(), /servoOff 0/);
  assert.equal((await scene(r)).kind, NONE);
});

test("pick-up, shake and bump", async () => {
  const kinds = (out) => out.filter((l) => l.startsWith("< ")).map((l) => JSON.parse(l.slice(2)).kind);
  const r = await connected();
  assert.deepEqual(kinds(await r.cmd("feel 0 0 1 1.5 200")), []);
  assert.deepEqual(kinds([...(await r.cmd("feel 0 0 1.3 1.5 30")), ...(await r.cmd("feel 0 0 0.8 1.5 20"))]), ["pickup"]);
  await r.cmd("feel 0 0 1 1.5 200");
  const shake = [];
  for (let i = 0; i < 6; i++) shake.push(...(await r.cmd(`feel ${i % 2 ? -1.6 : 1.6} 0 1 1.5 8`)));
  assert.ok(kinds(shake).includes("shake"));
  await r.cmd("feel 0 0 1 1.5 300");
  await r.app("motor.run", { left: 50, right: 50 });
  assert.deepEqual(kinds(await r.cmd("feel -1.5 0 1 1.5 3")), ["bump"]);
});

const fromPhone = async (r, n, what, values = {}) => {
  const sign = `${n}< `;
  return (await r.cmd(`phone ${n} ${JSON.stringify({ do: what, id: 1, ...values })}`)).filter((l) => l.startsWith(sign)).map((l) => JSON.parse(l.slice(sign.length)))[0];
};

test("Wi-Fi: the first phone drives, the second gets busy until the first one leaves", async () => {
  const r = pretendRobot();
  const hello = { app: "Phone", protocol: "1.0" };
  assert.equal((await fromPhone(r, 0, "motor.run", { left: 50, right: 50 })).error, "not-paired");
  const h = await fromPhone(r, 0, "hello", hello);
  assert.deepEqual([h.ok, h.paired], [true, true], "the password was enough");
  assert.equal((await fromPhone(r, 1, "hello", hello)).error, "busy");
  assert.equal((await r.hello()).error, "busy");
  await fromPhone(r, 0, "motor.run", { left: 50, right: 50 });
  assert.equal((await fromPhone(r, 1, "stop")).error, "not-paired");
  await r.cmd("phoneDown 1");
  await r.cmd("run 300");
  assert.ok((await r.where()).left > 0, "the other phone changes nothing");
  await r.cmd("phoneDown 0");
  await r.cmd("run 20");
  assert.equal((await r.where()).left, 0, "it left: the robot stops at once");
  assert.equal((await fromPhone(r, 1, "hello", hello)).ok, true);
});

test("Wi-Fi: a phone that went silent stops the robot and loses its turn", async () => {
  const r = pretendRobot();
  const hello = { app: "Phone", protocol: "1.0" };
  await fromPhone(r, 0, "hello", hello);
  await fromPhone(r, 0, "motor.run", { left: 50, right: 50 });
  await r.cmd("run 2100");
  assert.equal((await r.where()).left, 0);
  assert.equal((await fromPhone(r, 3, "hello", hello)).ok, true);
  assert.equal((await fromPhone(r, 0, "ping")).error, "not-paired");
});

test("the Wi-Fi password: only over USB, and a new one only with a radio on", async () => {
  const r = await connected();
  const i = await r.app("wifi.info");
  assert.deepEqual([i.name, i.password, i.on], ["Mihawk-4F2A", "k7m4x2q9", false]);
  assert.equal((await r.app("wifi.newPassword")).password, "newpass2");
  await r.cmd("radio 0");
  assert.equal((await r.app("wifi.newPassword")).error, "failed");
  await r.cmd("hub 0");
  assert.equal((await r.app("wifi.newPassword")).error, "hub-off");
  await r.app("bye");
  assert.equal((await fromPhone(r, 0, "hello", { app: "Phone", protocol: "1.0" })).ok, true);
  for (const what of ["wifi.info", "wifi.newPassword", "usb.speed"]) assert.equal((await fromPhone(r, 0, what, { baud: 921600 })).error, "wrong-mode", what);
});

test("faces need the card and its pictures; the rest of live mode doesn't", async () => {
  const r = await connected();
  await r.cmd("cardIn 0");
  await r.cmd("pictures 0");
  assert.equal((await r.app("face.show", { face: "happy" })).error, "no-card");
  assert.match((await r.cmd("scene"))[0], /^1 1 /, "the screen gets it, and says Insert card");
  assert.equal((await r.app("motor.run", { left: 50, right: 50 })).ok, true);
  assert.equal((await r.app("face.value", { source: "battery" })).ok, true);
  await r.cmd("cardIn 1");
  assert.equal((await r.app("face.show", { face: "happy" })).error, "not-found");
  await r.cmd("pictures 1");
  assert.equal((await r.app("face.show", { face: "happy" })).ok, true);
});
