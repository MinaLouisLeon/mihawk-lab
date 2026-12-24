// "Save to robot": each block's C++, with the commands of the hub library (D-028 points 59-68).
import assert from "node:assert/strict";
import { test } from "node:test";
import { BLOCK_TYPES, readProgram, toCpp } from "@mihawk/blocks";
import { b, run, saved } from "./blocks-program.mjs";

const cpp = (blocks) => toCpp(readProgram(blocks), { yes: "yes", no: "no" });
/** The lines of setup(), without the ending. */
const lines = (...blocks) => {
  const code = cpp(run(...blocks));
  const body = code.slice(code.indexOf("void setup() {\n") + 15, code.indexOf("\n}\n\nvoid loop()"));
  return body.split("\n").map((line) => line.replace(/^ {2}/, "")).filter((line) => line !== "Mihawk::blocksEnded();");
};
const near = (more) => b("less", { A: b("distance", { PORT: "1" }), B: 20, ...more });
const wait = b("wait", { SECONDS: 1 });

const WANTED = [
  [b("move_forward", { CM: 30 }), "robot.forward(30);"],
  [b("move_back", { CM: 30 }), "robot.backward(30);"],
  [b("turn_right", { DEGREES: 90 }), "robot.turnRight(90);"],
  [b("turn_left", { DEGREES: 45 }), "robot.turnLeft(45);"],
  [b("drive", { LEFT: 50, RIGHT: -50 }), "robot.drive(50, -50);"],
  [b("drive_way", { WAY: "forward" }), "robot.drive(50, 50);"],
  [b("drive_way", { WAY: "back" }), "robot.drive(-50, -50);"],
  [b("drive_way", { WAY: "curve_left" }), "robot.drive(20, 50);"],
  [b("drive_way", { WAY: "curve_right" }), "robot.drive(50, 20);"],
  [b("stop_driving"), "robot.stop();"],
  [b("turn_servo", { SERVO: "2", ANGLE: 90 }), "servo2.move(90);"],
  [b("show_face", { FACE: "happy" }), "face.show(HAPPY);"],
  [b("show_value", { VALUE: "distance", PORT: "3" }), "face.show(sonar3);"],
  [b("show_value", { VALUE: "line", PORT: "2" }), "face.show(line2);"],
  [b("show_value", { VALUE: "motion" }), "face.showTurned();"],
  [b("show_value", { VALUE: "battery" }), "face.showBattery();"],
  [b("show_radar", { SERVO: "1", PORT: "4" }), "face.radar(servo1, sonar4);"],
  [b("play_note", { NOTE: "C#4", SECONDS: 0.5 }), 'sound.note("C#4", 500);'],
  [b("play_melody", { NOTES: "C4:500 -:200 G4:300" }), 'sound.note("C4", 500);', 'sound.note("-", 200);', 'sound.note("G4", 300);'],
  [b("wait", { SECONDS: 1 }), "delay(1000);"],
  [b("repeat", { TIMES: 4 }, { DO: [wait] }), "for (int i = 0; i < 4; i++) {", "  delay(1000);", "}"],
  [b("forever", {}, { DO: [wait] }), "while (true) {", "  delay(1000);", "  delay(1);", "}"],
  [b("together", {}, { DO: [wait], DO2: [wait] }), "together(part1, part2);"],
  [b("wait_until", { IF: near() }), "while (!(sonar1.distance() < 20)) delay(1);"],
  [b("wait_until_sees", { SEES: "near", PORT: "1" }), "while (!(sonar1.distance() < 20)) delay(1);"],
  [b("wait_until_sees", { SEES: "not_near", PORT: "1" }), "while (sonar1.distance() < 20) delay(1);"],
  [b("wait_until_sees", { SEES: "line", PORT: "2" }), "while (!(line2.seen())) delay(1);"],
  [b("wait_until_sees", { SEES: "no_line", PORT: "2" }), "while (line2.seen()) delay(1);"],
  [b("repeat_until", { IF: near() }, { DO: [wait] }), "while (!(sonar1.distance() < 20)) {", "  delay(1000);", "  delay(1);", "}"],
  [b("if", { IF: b("line_seen", { PORT: "2" }) }, { DO: [wait] }), "if (line2.seen()) {", "  delay(1000);", "}"],
  [b("if_else", { IF: b("button_held", { BUTTON: "left" }) }, { DO: [wait], ELSE: [wait] }), "if (held(BUTTON_LEFT)) {", "  delay(1000);", "} else {", "  delay(1000);", "}"],
  [b("write", { TEXT: 'say "hi" \\' }), "Serial.begin(115200);", 'Serial.println("say \\"hi\\" \\\\");'],
  [b("write", { TEXT: b("degrees_turned") }), "Serial.begin(115200);", "Serial.println(robot.turned());"],
  [b("write", { TEXT: near() }), "Serial.begin(115200);", 'Serial.println((sonar1.distance() < 20) ? "yes" : "no");'],
];

for (const [block, ...wanted] of WANTED) test(`${block.type}: ${wanted[0]}`, () => assert.deepEqual(lines(block), wanted));

const number = (value) => lines(b("write", { TEXT: value }))[1].slice(15, -2);
const yesNo = (value) => lines(b("if", { IF: value }))[0].slice(4, -3);
test("numbers", () => {
  const seven = { A: 7, B: 2 };
  assert.equal(number(b("add", seven)), "7.0f + 2.0f");
  assert.equal(number(b("subtract", seven)), "7.0f - 2.0f");
  assert.equal(number(b("multiply", { A: b("add", seven), B: 0.5 })), "(7.0f + 2.0f) * 0.5f");
  assert.equal(number(b("divide", seven)), "7.0f / 2.0f", "always with decimals");
  assert.equal(number(b("divide", { A: b("random", { A: 1, B: 10 }), B: 4 })), "(float)random(1, 11) / 4.0f");
  assert.equal(number(b("random", { A: 10, B: 1 })), "random(1, 11)");
});
test("yes or no", () => {
  const line = b("line_seen", { PORT: "2" });
  assert.equal(yesNo(b("equal", { A: 1, B: 2 })), "1 == 2");
  assert.equal(yesNo(b("greater", { A: b("add", { A: 1, B: 2 }), B: 2 })), "(1.0f + 2.0f) > 2");
  assert.equal(yesNo(b("and", { A: line, B: b("not", { A: line }) })), "line2.seen() && !line2.seen()");
  assert.equal(yesNo(b("or", { A: near(), B: line })), "(sonar1.distance() < 20) || line2.seen()");
  assert.equal(yesNo(b("not", { A: near() })), "!(sonar1.distance() < 20)");
  assert.equal(yesNo(b("not")), "!false", "an empty place counts as no");
});

test("a calculated number stays inside the limits", () => {
  assert.deepEqual(lines(b("move_forward", { CM: b("distance", { PORT: "1" }) })), ["robot.forward(constrain(sonar1.distance(), -500, 500));"]);
  assert.deepEqual(lines(b("wait", { SECONDS: b("distance", { PORT: "1" }) })), ["delay(constrain(sonar1.distance(), 0, 60) * 1000);"]);
});

test("the speed goes with the moves only when a block sets it", () => {
  assert.deepEqual(lines(b("set_speed", { SPEED: 80 }), b("move_forward", { CM: 10 }), b("turn_left", { DEGREES: 90 })), ["speed = 80;", "robot.forward(10, speed);", "robot.turnLeft(90, speed);"]);
});

test("a whole program", () => {
  const press = () => [b("when_button", { BUTTON: "ok" }), b("show_face", { FACE: "wink" })];
  const code = cpp(
    saved(
      [
        [b("when_run"), b("set_variable", { VAR: "x", VALUE: 0 }), b("repeat", { TIMES: 2 }, { DO: [b("repeat", { TIMES: 3 }, { DO: [b("change_variable", { VAR: "x", VALUE: b("variable", { VAR: "x" }) })] })] })],
        [b("when_run"), b("show_radar", { SERVO: "1", PORT: "1" })],
        press(),
        press(),
        [b("when_moved", { MOVE: "pickup" }), b("stop_driving")],
        [b("when_moved", { MOVE: "shake" })],
        [b("when_moved", { MOVE: "bump" })],
        [b("move_forward", { CM: 5 })], // loose blocks don't run
      ],
      { x: "النقاط\\", unused: "unused" },
    ),
  );
  assert.equal(
    code,
    `// Made from blocks by Mihawk Lab.
#include <Mihawk.h>

DistanceSensor sonar1(1);
float value1 = 0;  // النقاط

void part1() {
  face.show(WINK);
}

void part2() {
  face.show(WINK);
}

void part3() {
  robot.stop();
}

void part4() {
}

void part5() {
}

void part6() {
  together(part1, part2);
}

void part7() {
  value1 = 0;
  for (int i = 0; i < 2; i++) {
    for (int j = 0; j < 3; j++) {
      value1 += value1;
    }
  }
}

void part8() {
  face.radar(servo1, sonar1);
}

void setup() {
  whenPressed(BUTTON_OK, part6);
  whenPickedUp(part3);
  whenShaken(part4);
  whenBumped(part5);
  together(part7, part8);
}

void loop() {}
`,
  );
  assert.match(cpp(run()), /Mihawk::blocksEnded\(\);\n}/, "only when-Run blocks: the program ends");
});

test("every block has its C++", () => {
  const starts = ["when_run", "when_button", "when_moved", "set_variable", "change_variable"]; // in "a whole program"
  const tested = new Set([...JSON.stringify(WANTED).matchAll(/"type":"(\w+)"/g)].map(([, type]) => type));
  const elsewhere = ["set_speed", "equal", "greater", "and", "or", "not", "add", "subtract", "multiply", "divide", "random", "variable"];
  assert.deepEqual(BLOCK_TYPES.filter((type) => ![...starts, ...elsewhere].includes(type) && !tested.has(type)), []);
});

test("what is wrong with a program", () => {
  const kinds = (blocks) => readProgram(blocks).problems.map(({ kind, port, blocks }) => [kind, port, blocks.length]);
  assert.deepEqual(kinds(run(b("wait", { SECONDS: 1 }))), []);
  assert.deepEqual(kinds(saved([])), [["no-start", undefined, 0]]);
  assert.deepEqual(kinds(run(b("show_value", { VALUE: "line", PORT: "1" }), b("wait_until", { IF: near() }))), [["two-sensors", 1, 2]]);
  assert.deepEqual(kinds(run(b("show_value", { VALUE: "battery", PORT: "1" }), b("wait_until", { IF: near() }))), [], "the battery uses no port");
  assert.deepEqual(kinds(saved(Array.from({ length: 5 }, () => [b("when_run")]))), [["too-many-starts", undefined, 5]]);
});
