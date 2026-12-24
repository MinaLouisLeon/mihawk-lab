// Run and Step: the blocks run in the app and drive the real hub code (pretend-hub.mjs).
import assert from "node:assert/strict";
import { afterEach, before, test } from "node:test";
import { BLOCK_TYPES, LiveRun, readProgram } from "@mihawk/blocks";
import { HubSession } from "../dist/main/hub/session.js";
import { errorCode } from "../dist/main/hub/errors.js";
import { b, run, saved } from "./blocks-program.mjs";
import { pretendHub, robotProgram } from "./pretend-hub.mjs";

before(() => {
  robotProgram();
});
const open = [];
afterEach(async () => {
  for (const one of open.splice(0)) {
    await one.live?.stop();
    one.running = false;
    await one.clock;
    await one.session.disconnect().catch(() => {});
    await one.hub.close();
  }
});

const until = async (what, check) => {
  for (const end = Date.now() + 5000; !(await check()); await new Promise((done) => setTimeout(done, 5)))
    assert.ok(Date.now() < end, `never: ${what}`);
};

const ran = new Set();
/** Runs blocks until they end, or until the test stops them. Time on the pretend hub goes faster. */
async function start(blocks, { stepping, setUp, waits = true } = {}) {
  const hub = await pretendHub();
  hub.put("system/pictures.bin", "pictures");
  await hub.cmd("pictures 1");
  const session = new HubSession({
    open: hub.open,
    list: async () => [],
    computerName: () => "Laptop",
    pictures: async () => null,
    firmwareVersion: async () => null,
    timing: { pingMs: 40, resetMs: 1 },
  });
  await session.connect("USB");
  await setUp?.(hub);
  const one = { hub, session, running: true, blocks: [], written: [], troubles: [], ended: undefined };
  open.push(one);
  one.clock = (async () => {
    while (one.running) {
      await hub.advance(20);
      await new Promise((done) => setTimeout(done, 2));
    }
  })();
  const answer = (promise) => promise.then((value) => ({ ok: true, value }), (error) => ({ ok: false, error: errorCode(error) }));
  const program = readProgram(blocks);
  for (const [, type] of JSON.stringify(program.stacks).matchAll(/"type":"(\w+)"/g)) ran.add(type);
  one.live = new LiveRun(
    program,
    {
      hub: { request: (m, v) => answer(session.request(m, v)), perform: (m, v) => answer(session.perform(m, v)) },
      words: { yes: "yes", no: "no" },
      onBlocks: (ids) => one.blocks.push(ids.map((id) => id.replace(/-\d+$/, "")).join("+")),
      onWrite: (line) => one.written.push(line),
      onTrouble: (trouble) => one.troubles.push(trouble),
      onEnd: (trouble) => (one.ended = { trouble }),
    },
    stepping,
  );
  session.on("event", (event) => one.live.event(event));
  /** What the app sent for the blocks, without the connection's own messages. */
  one.did = () => hub.sent.filter((m) => !["hello", "ping", "bye", "card.info", "file.read"].includes(m.do)).map(({ id, do: what, ...values }) => [what, values]);
  one.live.start();
  if (waits) await until("the end", () => one.ended);
  return one;
}
const did = async (...blocks) => {
  const one = await start(run(...blocks));
  assert.deepEqual(one.troubles, []);
  assert.equal(one.ended.trouble, undefined);
  assert.deepEqual(one.did().at(-1), ["end", {}]);
  return one.did().slice(0, -1);
};
const write = (value) => b("write", { TEXT: value });
const writes = async (...values) => (await start(run(...values.map(write)))).written;

test("moves: each one waits until it is done", async () => {
  const one = await start(run(b("move_forward", { CM: 20 }), b("move_back", { CM: 10 }), b("turn_right", { DEGREES: 90 }), b("turn_left", { DEGREES: 30 })));
  assert.deepEqual(one.did(), [
    ["motor.drive", { cm: 20, speed: 50 }],
    ["motor.drive", { cm: -10, speed: 50 }],
    ["motor.turn", { deg: 90, speed: 50 }],
    ["motor.turn", { deg: -30, speed: 50 }],
    ["end", {}],
  ]);
  const [cm, degrees] = (await one.hub.cmd("where"))[0].split(" ").map(Number);
  assert.ok(Math.abs(cm - 10) < 5 && Math.abs(degrees - 60) < 10, `the robot is at ${cm} cm, ${degrees} degrees`);
  assert.deepEqual([...new Set(one.blocks)], ["move_forward", "move_back", "turn_right", "turn_left", ""], "the running block is marked");
});

test("set speed", async () => {
  assert.deepEqual(await did(b("set_speed", { SPEED: 80 }), b("move_forward", { CM: 5 })), [["motor.drive", { cm: 5, speed: 80 }]]);
});

test("start and stop driving", async () => {
  assert.deepEqual(await did(b("drive", { LEFT: 40, RIGHT: -40 }), ...["forward", "back", "curve_left", "curve_right"].map((WAY) => b("drive_way", { WAY })), b("stop_driving")), [
    ["motor.run", { left: 40, right: -40 }],
    ["motor.run", { left: 50, right: 50 }],
    ["motor.run", { left: -50, right: -50 }],
    ["motor.run", { left: 20, right: 50 }],
    ["motor.run", { left: 50, right: 20 }],
    ["motor.stop", {}],
  ]);
});

test("servo, face and sound", async () => {
  assert.deepEqual(
    await did(
      b("turn_servo", { SERVO: "2", ANGLE: 45 }),
      b("show_radar", { SERVO: "1", PORT: "1" }),
      b("show_face", { FACE: "love" }),
      b("show_value", { VALUE: "distance", PORT: "1" }),
      b("show_value", { VALUE: "line", PORT: "2" }),
      b("show_value", { VALUE: "motion" }),
      b("show_value", { VALUE: "battery" }),
      b("play_note", { NOTE: "F#4", SECONDS: 0.3 }),
      b("play_melody", { NOTES: "C4:100 -:50 G4:100" }),
      b("play_melody"),
    ),
    [
      ["port.setup", { port: 1, device: "distance" }],
      ["port.setup", { port: 2, device: "line" }],
      ["servo.move", { servo: 2, angle: 45 }],
      ["face.radar", { servo: 1, port: 1 }],
      ["face.show", { face: "love" }],
      ["face.value", { source: "distance", port: 1 }],
      ["face.value", { source: "line", port: 2 }],
      ["face.value", { source: "motion" }],
      ["face.value", { source: "battery" }],
      ["sound.note", { note: "F#4", ms: 300 }],
      ["sound.melody", { notes: [["C4", 100], ["-", 50], ["G4", 100]] }],
    ],
  );
});

test("the radar goes on after the last block, until Stop", async () => {
  const one = await start(run(b("show_radar", { SERVO: "1", PORT: "1" }), b("turn_servo", { SERVO: "2", ANGLE: 10 })), { waits: false });
  await until("the last block", () => one.did().at(-1)[0] === "end");
  await new Promise((done) => setTimeout(done, 100));
  assert.equal(one.ended, undefined, "the app still shows Stop");
  assert.equal(one.blocks.at(-1), "show_radar");
  await one.live.stop();
  assert.deepEqual(one.did().at(-1), ["stop", {}]);
  assert.deepEqual(one.ended, { trouble: undefined });
  // A block for the same servo ends the radar, and so does another face (above).
  assert.equal((await did(b("show_radar", { SERVO: "1", PORT: "1" }), b("turn_servo", { SERVO: "1", ANGLE: 10 }))).at(-1)[0], "servo.move");
});

test("the longest melody fits in one message", async () => {
  const notes = Array(128).fill("C#4:1").join(" ");
  const [[what, { notes: sent }]] = await did(b("play_melody", { NOTES: notes }));
  assert.equal(what, "sound.melody");
  assert.equal(sent.length, 128);
});

test("loops, conditions and variables", async () => {
  const x = b("variable", { VAR: "x" });
  const more = () => b("change_variable", { VAR: "x", VALUE: 1 });
  const one = await start(
    run(
      b("set_variable", { VAR: "x", VALUE: 5 }),
      b("repeat", { TIMES: 3 }, { DO: [b("repeat", { TIMES: 2 }, { DO: [more()] })] }),
      write(x),
      b("repeat_until", { IF: b("greater", { A: x, B: 20 }) }, { DO: [more()] }),
      write(x),
      b("if", { IF: b("equal", { A: x, B: 21 }) }, { DO: [write("same")] }),
      b("if", { IF: b("less", { A: x, B: 21 }) }, { DO: [write("wrong")] }),
      b("if_else", {}, { DO: [write("wrong")], ELSE: [write("an empty place is no")] }),
      b("wait", { SECONDS: 0.1 }),
      write(b("equal", { A: 1, B: 1 })),
    ),
  );
  assert.deepEqual(one.written, ["11", "21", "same", "an empty place is no", "yes"]);
});

test("numbers", async () => {
  const seven = { A: 7, B: 2 };
  assert.deepEqual(
    await writes(...["add", "subtract", "multiply", "divide", "less", "greater"].map((type) => b(type, seven)), b("equal", { A: b("add", { A: 0.1, B: 0.2 }), B: 0.3 })),
    ["9", "5", "14", "3.5", "no", "yes", "yes"],
  );
  const yes = b("equal", { A: 1, B: 1 });
  const no = b("not", { A: yes });
  assert.deepEqual(await writes(b("and", { A: yes, B: no }), b("or", { A: yes, B: no }), no, b("not")), ["no", "yes", "no", "yes"]);
  const throws = await writes(...Array.from({ length: 40 }, () => b("random", { A: 3, B: 1 })));
  assert.deepEqual([...new Set(throws)].sort(), ["1", "2", "3"]);
});

test("a calculated number stays inside the limits", async () => {
  const big = b("multiply", { A: 1000, B: 1000 });
  assert.deepEqual(await did(b("turn_servo", { SERVO: "1", ANGLE: big }), b("drive", { LEFT: big, RIGHT: b("subtract", { A: 0, B: big }) }), b("wait", { SECONDS: b("subtract", { A: 0, B: 4 }) })), [
    ["servo.move", { servo: 1, angle: 180 }],
    ["motor.run", { left: 100, right: -100 }],
  ]);
});

test("at the same time: two sides, and two when-Run stacks", async () => {
  const one = await start(run(b("together", {}, { DO: [b("move_forward", { CM: 10 })], DO2: [b("play_note", { NOTE: "C4", SECONDS: 0.1 })] }), write("after")));
  assert.ok(one.blocks.some((ids) => ids.includes("move_forward") && ids.includes("play_note")));
  assert.deepEqual(one.written, ["after"]);
  const two = await start(saved([[b("when_run"), b("wait", { SECONDS: 0.2 }), write("second")], [b("when_run"), write("first")]]));
  assert.deepEqual(two.written, ["first", "second"]);
});

test("the distance sensor and the line sensor", async () => {
  const distance = () => b("distance", { PORT: "1" });
  const one = await start(
    run(
      write(distance()),
      b("wait_until", { IF: b("less", { A: distance(), B: 20 }) }),
      write("near"),
      b("wait_until_sees", { SEES: "not_near", PORT: "1" }),
      write("far"),
      write(b("line_seen", { PORT: "2" })),
      b("wait_until_sees", { SEES: "no_line", PORT: "2" }),
    ),
    { waits: false, setUp: (hub) => hub.cmd("mm 300") },
  );
  await until("the distance", () => one.written.length === 1);
  assert.equal(one.written[0], "30");
  await one.hub.cmd("mm 100");
  await until("near", () => one.written.length === 2);
  await one.hub.cmd("mm 500");
  await until("the end", () => one.ended);
  assert.deepEqual(one.written.slice(1), ["near", "far", "no"]);
  assert.deepEqual(one.did().at(-2), ["watch", { list: [], everyMs: 50 }]);
});

test("degrees turned are counted from Run", async () => {
  const one = await start(run(write(b("degrees_turned")), b("turn_right", { DEGREES: 90 }), b("wait", { SECONDS: 0.2 }), write(b("degrees_turned"))));
  assert.ok(Math.abs(one.written[0]) < 1, one.written[0]);
  assert.ok(Math.abs(one.written[1] - 90) < 8, one.written[1]);
});

test("a button starts its blocks each time, but not while they run", async () => {
  const held = b("button_held", { BUTTON: "left" });
  const one = await start(saved([[b("when_button", { BUTTON: "left" }), write("pressed"), b("wait_until", { IF: b("not", { A: held }) }), write("let go")]]), { waits: false });
  await one.hub.cmd("press");
  await until("pressed", () => one.written.length === 1);
  await one.hub.cmd("press");
  await one.hub.cmd("release");
  await until("let go", () => one.written.length === 2);
  await one.hub.cmd("press");
  await until("again", () => one.written.length === 3);
  assert.deepEqual(one.written, ["pressed", "let go", "pressed"]);
  assert.equal(one.ended, undefined, "it goes on until Stop");
  await one.live.stop();
  assert.deepEqual(one.did().at(-1), ["stop", {}]);
});

test("moving the robot starts blocks", async () => {
  const one = await start(saved(["pickup", "shake", "bump"].map((MOVE) => [b("when_moved", { MOVE }), write(MOVE)])), { waits: false });
  for (const kind of ["pickup", "shake", "bump"]) one.live.event({ event: "motion", kind });
  await until("all three", () => one.written.length === 3);
  assert.deepEqual(one.written, ["pickup", "shake", "bump"]);
});

test("Stop ends the blocks at once", async () => {
  const one = await start(run(b("forever", {}, { DO: [b("move_forward", { CM: 500 })] })), { waits: false });
  await until("driving", () => one.did().length === 1);
  await one.live.stop();
  assert.deepEqual(one.ended, { trouble: undefined });
  assert.equal(one.blocks.at(-1), "");
  await until("standing", async () => (await one.hub.cmd("where"))[0].split(" ").slice(2, 4).join() === "0,0");
  assert.equal(one.did().length, 2, "nothing after Stop");
});

test("Step does one block for each press", async () => {
  const one = await start(run(write("1"), b("repeat", { TIMES: 2 }, { DO: [write("2")] }), write("3")), { waits: false, stepping: true });
  const steps = [];
  for (let i = 0; i < 5; i++) {
    await new Promise((done) => setTimeout(done, 30));
    steps.push(`${one.written.join("")}|${one.blocks.at(-1)}`);
    one.live.step();
  }
  assert.deepEqual(steps, ["|write", "1|repeat", "1|write", "12|write", "122|write"]);
  await until("the end", () => one.ended);
  assert.deepEqual(one.written, ["1", "2", "2", "3"]);
});

test("Run after Step goes on without steps", async () => {
  const one = await start(run(write("1"), write("2"), write("3")), { waits: false, stepping: true });
  await until("the first block", () => one.blocks.length);
  one.live.goOn();
  await until("the end", () => one.ended);
  assert.deepEqual(one.written, ["1", "2", "3"]);
});

test("what the robot can't do is said, and the rest goes on", async () => {
  const one = await start(run(b("turn_right", { DEGREES: 90 }), b("show_face", { FACE: "sad" }), write("after")), {
    setUp: async (hub) => (await hub.cmd("sensor 0"), await hub.cmd("cardIn 0")),
  });
  assert.deepEqual(one.troubles.map(({ error, message, block }) => [error, message, block.split("-")[0]]), [
    ["no-device", "motor.turn", "turn_right"],
    ["no-card", "face.show", "show_face"],
  ]);
  assert.deepEqual(one.written, ["after"]);
});

test("a turn that is stuck is said, and the rest goes on", async () => {
  const one = await start(run(b("turn_right", { DEGREES: 90 }), write("after")), { setUp: (hub) => hub.cmd("stuck 1") });
  assert.deepEqual(one.troubles.map(({ error }) => error), ["stuck"]);
  assert.deepEqual(one.written, ["after"]);
});

test("a sensor that isn't there stops the blocks", async () => {
  const one = await start(run(b("wait_until_sees", { SEES: "near", PORT: "1" })), { setUp: (hub) => hub.cmd("missing 1") });
  assert.equal(one.ended.trouble.error, "no-device");
  assert.equal(one.did().at(-1)[0], "stop");
});

test("a hub that is switched off stops the blocks", async () => {
  const one = await start(run(b("move_forward", { CM: 10 }), write("wrong")), { setUp: (hub) => hub.cmd("hub 0") });
  assert.equal(one.ended.trouble.error, "hub-off");
  assert.deepEqual(one.written, []);
});

test("a lost cable stops the blocks", async () => {
  const one = await start(run(b("move_forward", { CM: 500 })), { waits: false });
  await until("driving", () => one.did().length === 1);
  one.hub.unplug();
  await until("the end", () => one.ended);
  assert.equal(one.ended.trouble.error, "lost");
});

test("a loop without a wait leaves the window its turn", async () => {
  let turns = 0;
  const timer = setInterval(() => turns++, 5);
  const deep = [0, 0].reduce((inside) => [b("repeat", { TIMES: 100 }, { DO: inside })], [b("change_variable", { VAR: "x", VALUE: 1 })]);
  const one = await start(run(...deep, write(b("variable", { VAR: "x" }))));
  clearInterval(timer);
  assert.deepEqual(one.written, ["10000"]);
  assert.ok(turns > 5, `${turns} turns`);
});

test("every block was run", () => {
  assert.deepEqual(BLOCK_TYPES.filter((type) => !ran.has(type)), []);
});
