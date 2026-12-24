// Tests the hub library (firmware/libraries/Mihawk): learner programs on a pretend robot (D-028 points 59-67).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { before, test } from "node:test";
import { buildProgram } from "./pc-build.mjs";

let exe;
before(() => {
  exe = buildProgram();
});

const VIEW = { SCENE: 0, HUB_OFF: 1, BATTERY_EMPTY: 2, CHECK_PORT: 3, BATTERY_LOW: 4, CANT_TURN: 5 };

function run(name, ...events) {
  const lines = execFileSync(exe, [name, ...events], { timeout: 20000 }).toString().trim().split(/\r?\n/);
  const told = lines.map((l) => /^(\d+) (\w+) cm (\S+) degrees (\S+) power (\S+) (\S+) hz (\d+) face (\d) (\d)$/.exec(l)).filter(Boolean)
    .map(([, at, what, cm, degrees, left, right, hz, kind, face]) => ({ at: +at, what, cm: +cm, degrees: +degrees, left: +left, right: +right, hz: +hz, kind: +kind, face: +face }));
  const views = lines.map((l) => /^(\d+) view (\d) (\d)$/.exec(l)).filter(Boolean).map(([, at, view, port]) => ({ at: +at, view: +view, port: +port }));
  return { lines, told, views, last: told.at(-1) };
}
const near = (value, want, by, what) => assert.ok(Math.abs(value - want) <= by, `${what}: ${value}, wanted ${want} ± ${by}`);

test("each line waits for the one before: a square", () => {
  const { told } = run("square");
  assert.equal(told.length, 8);
  near(told[0].cm, 30, 6, "first side");
  told.filter((t) => t.what === "corner").forEach((t, i) => near(t.degrees, 90 * (i + 1), 8, `corner ${i + 1}`));
  assert.ok(told[0].at >= 500, "it first measures the motion sensor's drift");
});

test("backward, and a speed that the learner chose", () => {
  const { told } = run("back");
  near(told[0].cm, -20, 5, "back");
  near(told[1].cm, 0, 8, "and forward again");
  assert.ok(told[1].at - told[0].at < told[0].at - 500, "speed 100 is faster");
});

test("sensors give their value", () => {
  const { lines } = run("read", "0:bits=1");
  assert.ok(lines.includes("distance 12.3"), lines.join("\n"));
  assert.ok(lines.includes("line 1"));
  assert.ok(run("read", "0:mm=65535").lines.includes("distance 400.0"));
});

test("driving until something is near", () => {
  const { last } = run("avoid", "0:mm=1000", "3000:mm=150");
  near(last.at, 3030, 60, "it stops");
});

test("a missing distance sensor stops the robot, and the hub names the port", () => {
  const { views, last } = run("forever", "0:mm=1000", "3000:missing=2", "6000:end=1");
  assert.deepEqual(views.map((v) => [v.view, v.port]), [[VIEW.CHECK_PORT, 2]]);
  near(views[0].at, 3800, 150, "after a moment, not for one bad reading");
  assert.deepEqual([last.left, last.right], [0, 0]);
});

test("one bad reading doesn't stop the robot", () => {
  const { views, last } = run("forever", "0:mm=1000", "3000:missing=2", "3300:missing=0", "5000:end=1");
  assert.deepEqual(views, []);
  assert.ok(last.left > 0);
});

test("a sensor that is missing from the start", () => {
  const { views, lines } = run("read", "0:missing=2", "5000:missing=0");
  assert.equal(views[0].view, VIEW.CHECK_PORT);
  assert.equal(views[1].view, VIEW.SCENE);
  assert.ok(lines.indexOf("distance 12.3") > lines.findIndex((l) => l.includes("view 0")), "the program waits for it");
});

test("the robot also stops while it isn't asking the sensor, and goes on with the next line", () => {
  const { told, views } = run("long", "0:mm=1000", "3000:missing=2", "8000:missing=0");
  assert.ok(told[0].at < 4200 && told[0].cm < 150, "the drive ended early");
  assert.ok(told[1].at > 8000);
  assert.deepEqual(views.map((v) => v.view), [VIEW.CHECK_PORT, VIEW.SCENE]);
});

test("without the motion sensor a turn is skipped with a warning, and driving works", () => {
  const { told, views } = run("turn", "0:sensor=0");
  near(told[0].degrees, 0, 2, "no turn");
  assert.equal(views[0].view, VIEW.CANT_TURN);
  near(told[1].cm, 10, 4, "drove");
});

test("two things at once", () => {
  const { told } = run("both");
  assert.deepEqual(told.map((t) => t.what).sort(), ["both", "danced", "sang"]);
  const at = Object.fromEntries(told.map((t) => [t.what, t.at]));
  assert.ok(at.both < at.danced + at.sang - 1000, "not one after the other");
  near(at.both, Math.max(at.danced, at.sang) + 5, 5, "the next line waits for both");
});

test("four at once, and one after the other when the memory is full", () => {
  assert.equal(run("four").last.what, "four");
  const { told } = run("four", "0:tasks=1");
  assert.equal(told.length, 5);
});

test("two commands for the motors: the last one wins", () => {
  const { told } = run("replace");
  near(told.at(-1).degrees, -45, 6, "turned");
  assert.ok(told.at(-1).cm < 5);
});

test("a button starts its part, and a second press during it does nothing", () => {
  const { told } = run("buttons", "2000:press=2", "2500:press=2", "4000:press=2", "4100:press=1", "8000:end=1");
  assert.deepEqual(told.map((t) => t.what).sort(), ["danced", "sang", "sang", "time"]);
});

test("picked up, shaken and bumped: each starts its own part", () => {
  const what = (...events) => run("moved", ...events, "9000:end=1").told.map((t) => t.what);
  assert.deepEqual(what(), ["time"], "nothing happens to a robot that stands still");
  assert.deepEqual(what("3000:z=130", "3300:z=80", "3500:z=100"), ["picked", "time"]);
  const shake = [0, 1, 2, 3, 4, 5].map((i) => `${3000 + i * 80}:x=${i % 2 ? -160 : 160}`);
  assert.ok(what(...shake, "3480:x=0").includes("shaken"));
});

test("a bump while driving", () => {
  const { told } = run("bumped", "3000:x=-150", "3030:x=0", "6000:end=1");
  assert.equal(told[0].what, "bumped");
  near(told[0].at, 3010, 30, "at once");
  assert.equal(told.at(-1).left, 0, "its part stopped the robot");
});

test("a held button", () => {
  const { told } = run("held", "2000:hold=2", "3000:hold=1", "4000:hold=0");
  assert.deepEqual(told.map((t) => t.what), ["down", "up"]);
  near(told[0].at, 3000, 30, "only the left one counts");
  near(told[1].at, 4000, 30, "let go");
});

test("degrees turned count from the start, and right is plus", () => {
  const value = (lines, what) => +lines.find((l) => l.startsWith(what)).split(" ")[1];
  const { lines } = run("turned");
  near(value(lines, "right"), 90, 8, "after turning right");
  near(value(lines, "left"), -30, 12, "and then left");
  const without = run("turned", "0:sensor=0");
  assert.equal(without.views[0].view, VIEW.CANT_TURN);
  assert.equal(value(without.lines, "right"), 0);
});

test("values on the screen, kept up to date by the hub", () => {
  const { lines } = run("values", "0:bits=1");
  const scene = (what) => lines.find((l) => l.startsWith(`${what} kind`)).match(/\d+(?!.*kind)|-\d+/g).map(Number);
  assert.deepEqual(scene("distance"), [2, 2, 1, 12]);
  assert.deepEqual(scene("line"), [3, 1, 1, 1]);
  const turned = scene("turned");
  assert.equal(turned[0], 4);
  near(turned[3], 90, 8, "degrees");
  assert.deepEqual(scene("battery").filter((_, i) => i !== 1), [5, 1, 80]);
  assert.equal(scene("face")[0], 1);
});

test("a sensor on the screen that is missing: the hub names the port", () => {
  const { views } = run("values", "0:missing=2", "5000:missing=0");
  assert.deepEqual([views[0].view, views[0].port], [VIEW.CHECK_PORT, 2]);
});

test("the radar moves its servo until something else is shown", () => {
  const { lines } = run("radar");
  const radar = lines.findIndex((l) => l.startsWith("radar kind 6 port 2"));
  assert.ok(radar > 0, lines.join("\n"));
  const moves = (part) => part.filter((l) => l.startsWith("nano servo 0")).length;
  assert.ok(moves(lines.slice(0, radar)) >= 3, "to the start, and there and back");
  assert.equal(moves(lines.slice(radar)), 0, "it stops with the face");
  assert.ok(lines.at(-1).startsWith("face kind 1"));
});

test("the radar goes on when the blocks end; the motors stop", () => {
  const { lines, last } = run("radarEnd");
  assert.ok(lines.some((l) => l.startsWith("radar kind 6")));
  assert.ok(lines.filter((l) => l.startsWith("nano servo 0")).length >= 3);
  assert.deepEqual([last.left, last.right], [0, 0]);
});

test("when the blocks end, motors stop, the servo holds and the face stays", () => {
  const { last, lines } = run("end");
  assert.deepEqual([last.left, last.right, last.kind, last.face], [0, 0, 1, 1]);
  assert.ok(!lines.some((l) => l.startsWith("nano servoOff")));
});

test("a note that doesn't exist is left out", () => {
  const { told } = run("notes");
  assert.equal(told[0].at, 0);
  assert.ok(told[1].at >= 200);
});

test("low battery: a warning, and the program goes on; empty: everything stops", () => {
  const low = run("forever", "0:mm=1000", "3000:battery=1", "9000:end=1");
  assert.deepEqual(low.views.map((v) => v.view), [VIEW.BATTERY_LOW, VIEW.SCENE]);
  assert.ok(low.last.left > 0);
  const empty = run("forever", "0:mm=1000", "3000:battery=2", "6000:end=1");
  assert.equal(empty.views.at(-1).view, VIEW.BATTERY_EMPTY);
  assert.equal(empty.last.left, 0);
});

test("switched off while a USB cable is in: the program is over", () => {
  const { lines, last } = run("forever", "0:mm=1000", "3000:hub=0", "5000:end=1");
  assert.ok(lines.some((l) => /^30\d\d over$/.test(l)), lines.join("\n"));
  assert.equal(last.left, 0);
});

test("started with the hub switched off: commands wait until it is on", () => {
  const { told, lines, views } = run("back", "0:hub=0", "5000:hub=1");
  assert.equal(views[0].view, VIEW.HUB_OFF);
  assert.ok(told[0].at > 5000);
  near(told[0].cm, -20, 5, "back");
  assert.ok(!lines.some((l) => l.endsWith("over")));
});

test("a Nano that doesn't answer: driving works after a moment, sensors ask for a check", () => {
  near(run("back", "0:nanoReady=0").told[0].cm, -20, 5, "back");
  const { views } = run("forever", "0:nano=0", "0:nanoReady=0", "8000:end=1");
  assert.deepEqual(views.map((v) => [v.view, v.port]), [[VIEW.CHECK_PORT, 2]]);
});

test("Arduino commands on a port: the pin gets its job by itself", () => {
  const { lines } = run("pins", "0:analog=512", "0:bits=4");
  assert.deepEqual(lines, [
    "nano port 1 1", "nano mode 1 3", "nano write 1 1",
    "nano port 5 1", "nano mode 8 4", "nano pwm 8 255", "nano mode 8 3", "nano write 8 1",
    "nano port 2 1", "nano mode 2 5", "analog 512", "nano mode 2 1", "digital 1",
    "none 0",
  ]);
});

test("pulseIn: the Nano times it, and no pulse answers 0", () => {
  const good = run("pulse", "0:pulse=583");
  assert.ok(good.lines.includes("nano pulse 5 1 31"), good.lines.join("\n"));
  assert.ok(good.lines.includes("pulse 583"));
  const none = run("pulse");
  assert.ok(none.lines.includes("pulse 0"));
});

test("a port changes hands: from the distance sensor to the pins and back", () => {
  const { lines, views } = run("takeover");
  assert.deepEqual(views, []);
  assert.deepEqual(lines.filter((l) => l.startsWith("nano port")), ["nano port 2 2", "nano port 2 1", "nano port 2 2"]);
  assert.equal(lines.at(-1), "distance 12.3");
});

test("the motors with analogWrite and digitalWrite", () => {
  const { told } = run("motors");
  assert.ok(told[0].left > 0 && told[0].right === 0);
  assert.ok(told[1].left > 0 && told[1].right < 0 && -told[1].right < told[1].left);
  assert.deepEqual([told[2].left, told[2].right], [0, 0]);
});

test("the Arduino servo", () => {
  const { lines } = run("servo");
  assert.deepEqual(lines, ["nano servo 1 2400 0", "angle 180", "nano servoOff 1"]);
});
