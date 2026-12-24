// The phone page: from the saved buttons to its files (packages/blocks/src/phone.ts).
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { BLOCKS, BLOCK_TYPES, PHONE_CATEGORIES, readPage, toPageHtml, toPageScript } from "@mihawk/blocks";
import { b, saved } from "./blocks-program.mjs";

const stack = (type, blocks) => ({ type, id: type, ...(blocks.length && { next: { block: saved([blocks]).blocks.blocks[0] } }) });
/** One button. */
const button = (pressed, letGo = [], more = {}) => ({ id: "b1", words: "Go", x: 50, y: 26, blocks: [stack("phone_pressed", pressed), stack("phone_let_go", letGo)], ...more });
const script = (buttons, variables) => toPageScript(readPage({ buttons, variables }));
/** The lines in the button. */
const lines = (pressed, letGo) => {
  const text = script([button(pressed, letGo)], [{ id: "v", name: "score" }]);
  return text.slice(text.indexOf('button("b1"') + 14, text.indexOf("\n});")).split("\n").filter(Boolean).map((line) => line.slice(2));
};
const pressed = (...blocks) => lines(blocks).slice(1).map((line) => line.slice(2));

test("the driving stops by itself, unless something is under \"when let go\"", () => {
  const go = b("move_forward", { CM: 10 });
  assert.deepEqual(lines([go]), ["async pressed(robot) {", "  await robot.forward(10);", "},", "async letGo(robot) {", "  await robot.stop();", "},"]);
  assert.deepEqual(lines([b("drive", { LEFT: 50, RIGHT: -50 })], [b("show_face", { FACE: "happy" })]).slice(3), ["async letGo(robot) {", '  await robot.showFace("happy");', "},"]);
  // Inside another block too. "repeat forever" ends, and other blocks go on to their end.
  assert.ok(lines([b("repeat", { TIMES: 2 }, { DO: [go] })]).includes("  await robot.stop();"));
  assert.deepEqual(lines([b("forever", {}, { DO: [b("show_face", { FACE: "sad" })] })]).at(-1), "async letGo() {},");
  assert.ok(!lines([b("play_note", { NOTE: "C4", SECONDS: 0.5 })]).join().includes("letGo"));
});

test("the blocks as JavaScript", () => {
  const distance = b("distance", { PORT: "2" });
  const cases = [
    [b("move_back", { CM: 30 }), "await robot.backward(30);"],
    [b("move_forward", { CM: distance }), "await robot.forward(limit(robot.distance(2), -500, 500));"],
    [b("turn_right", { DEGREES: 90 }), "await robot.turnRight(90);"],
    [b("turn_left", { DEGREES: b("random", { A: 1, B: 90 }) }), "await robot.turnLeft(limit(random(1, 90), -360, 360));"],
    [b("set_speed", { SPEED: 80 }), "robot.setSpeed(80);"],
    [b("stop_driving"), "await robot.stop();"],
    [b("turn_servo", { SERVO: "2", ANGLE: 45 }), "await robot.servo(2, 45);"],
    [b("show_value", { VALUE: "line", PORT: "3" }), 'await robot.showValue("line", 3);'],
    [b("show_value", { VALUE: "battery" }), 'await robot.showValue("battery");'],
    [b("show_radar", { SERVO: "1", PORT: "2" }), "await robot.showRadar(1, 2);"],
    [b("play_melody", { NOTES: "C4:500 -:200" }), 'await robot.melody([["C4",500],["-",200]]);'],
    [b("wait", { SECONDS: 0.5 }), "await robot.wait(0.5);"],
    [b("wait_until", { IF: b("line_seen", { PORT: "1" }) }), "while (!(robot.lineSeen(1))) await robot.next();"],
    [b("set_variable", { VAR: "v", VALUE: b("multiply", { A: b("add", { A: 1, B: 2 }), B: b("degrees_turned") }) }), "value1 = (1 + 2) * robot.turned();"],
    [b("change_variable", { VAR: "v", VALUE: -1 }), "value1 += -1;"],
  ];
  for (const [block, line] of cases) assert.deepEqual(pressed(block)[0], line, block.type);
  assert.deepEqual(pressed(b("if_else", { IF: b("and", { A: b("button_held", { BUTTON: "ok" }), B: b("not", { A: b("equal", { A: b("variable", { VAR: "v" }), B: 3 }) }) }) }, { DO: [b("stop_driving")], ELSE: [] })).slice(0, 4), [
    'if (robot.held("ok") && (!same(value1, 3))) {',
    "  await robot.stop();",
    "} else {",
    "}",
  ]);
  assert.deepEqual(pressed(b("together", {}, { DO: [b("stop_driving")], DO2: [b("wait", { SECONDS: 1 })] })).slice(0, 8), [
    "await Promise.all([",
    "  (async () => {",
    "    await robot.stop();",
    "  })(),",
    "  (async () => {",
    "    await robot.wait(1);",
    "  })(),",
    "]);",
  ]);
});

test("every block of the list is good JavaScript", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "mihawk-phone-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const types = BLOCK_TYPES.filter((type) => PHONE_CATEGORIES.includes(BLOCKS[type].category) && BLOCKS[type].modes.includes("block") && type !== "write");
  const buttons = types.map((type, i) => {
    const { args, inside = [], shape } = BLOCKS[type];
    const values = Object.fromEntries(Object.entries(args).filter(([, { kind }]) => kind !== "yesno").map(([name, arg]) => [name, { number: 5, variable: "v", port: String(1 + (i % 5)), servo: "1", note: "D4", melody: "C4:500" }[arg.kind] ?? arg.options?.[0]]));
    const block = b(type, values, Object.fromEntries(inside.map((name) => [name, [b("wait", { SECONDS: 1 })]])));
    const whole = shape === "yesno" ? b("wait_until", { IF: block }) : shape === "number" ? b("set_variable", { VAR: "v", VALUE: block }) : block;
    return button([whole], [], { id: `b${i}`, words: `*/ ${type}\n"` });
  });
  const text = script(buttons, [{ id: "v", name: "a\nb" }]);
  for (const word of ["undefined", "NaN"]) assert.ok(!text.includes(word), text);
  for (const { id } of buttons) assert.match(text, new RegExp(`button\\("${id}", \\{\n  async pressed\\(robot\\) \\{\n    \\S`), `${id} does nothing`);
  writeFileSync(join(folder, "page.mjs"), text);
  const { status, stderr } = spawnSync(process.execPath, ["--check", join(folder, "page.mjs")], { encoding: "utf8", env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" } });
  assert.equal(status, 0, stderr);
});

test("two sensors on one port, also in two buttons", () => {
  const near = button([b("show_value", { VALUE: "distance", PORT: "2" })]);
  const line = button([], [b("wait_until", { IF: b("line_seen", { PORT: "2" }) })], { id: "b2" });
  const { problems } = readPage({ buttons: [near, line] });
  assert.equal(problems.length, 1);
  assert.equal(problems[0].port, 2);
  assert.equal(problems[0].blocks.length, 2);
  assert.deepEqual([...readPage({ buttons: [near] }).sensors], [[2, "distance"]]);
  assert.match(script([near]), /"sensors": \[\s*\{\s*"port": 2,\s*"device": "distance"/);
});

test("the page keeps the learner's words as words", () => {
  const html = toPageHtml({ buttons: [button([], [], { words: '<b>"أمام" & go' })] }, { title: "</title>", language: "ar", direction: "rtl" });
  assert.ok(html.includes('<button id="b1" style="left:50%;top:26%">&#60;b&#62;&#34;أمام&#34; &#38; go</button>'), html);
  assert.ok(html.includes("<title>&#60;/title&#62;</title>"));
});
