// The C++ for "Save to robot" (D-011), with the commands of the hub library (D-028 points 59-67).
import { BLOCKS, NEAR_CM, NORMAL_SPEED, readMelody, WHEELS, type BlockType, type NumberArg } from "./spec.js";
import { programNodes, type Node, type Program } from "./program.js";

type Arg = Node["args"][string];
const MOVED = { pickup: "whenPickedUp", shake: "whenShaken", bump: "whenBumped" };
const OPERATORS: Partial<Record<BlockType, string>> = {
  less: "<", equal: "==", greater: ">", and: "&&", or: "||", add: "+", subtract: "-", multiply: "*", divide: "/",
};

const text = (words: string) => `"${words.replace(/[\\"]/g, "\\$&").replace(/[\r\n]+/g, " ")}"`;
// `f`: a variable is a float, and 0.1 is only equal to it as a float.
const buttonName = (node: Node) => `BUTTON_${String(node.args.BUTTON).toUpperCase()}`;
const literal = (value: number) => (Number.isInteger(value) ? `${value}` : `${value}f`);
const withPoint = (value: number) => (Number.isInteger(value) ? `${value}.0f` : `${value}f`);

export function toCpp(program: Program, words: { yes: string; no: string }): string {
  const used = new Set<BlockType>([...programNodes(program)].map((node) => node.type));
  const variables = new Map(program.variables.map(({ id }, i) => [id, `value${i + 1}`]));
  const variable = (id: Arg) => variables.get(String(id)) ?? "0";
  const functions: string[] = [];
  let parts = 0;

  // ---- numbers and yes-or-no ----
  const isMath = (arg: Arg) => typeof arg === "object" && arg.type in OPERATORS;
  const inner = (arg: Arg, print: (arg: Arg) => string) => (isMath(arg) ? `(${print(arg)})` : print(arg));

  function number(arg: Arg): string {
    if (typeof arg !== "object") return literal(Number(arg ?? 0));
    const { A, B } = arg.args;
    switch (arg.type) {
      case "distance":
        return `sonar${arg.args.PORT}.distance()`;
      case "degrees_turned":
        return "robot.turned()";
      case "variable":
        return variable(arg.args.VAR);
      case "random": {
        if (typeof A === "number" && typeof B === "number") {
          const [low, high] = [Math.round(Math.min(A, B)), Math.round(Math.max(A, B))];
          return `random(${low}, ${high + 1})`;
        }
        return `random(round(min<float>(${number(A)}, ${number(B)})), round(max<float>(${number(A)}, ${number(B)})) + 1)`;
      }
      default: {
        // With a point, so 7 / 2 is 3.5.
        const decimal = (side: Arg) => {
          if (typeof side === "number") return withPoint(side);
          return typeof side === "object" && side.type === "random" ? `(float)${number(side)}` : inner(side, number);
        };
        return `${decimal(A)} ${OPERATORS[arg.type]} ${decimal(B)}`;
      }
    }
  }
  function yesNo(arg: Arg): string {
    if (typeof arg !== "object") return "false"; // an empty place
    const { A, B } = arg.args;
    if (arg.type === "line_seen") return `line${arg.args.PORT}.seen()`;
    if (arg.type === "button_held") return `held(${buttonName(arg)})`;
    if (arg.type === "not") return `!${isMath(A) ? `(${yesNo(A)})` : yesNo(A)}`;
    const print = arg.type === "and" || arg.type === "or" ? yesNo : number;
    return `${inner(A, print)} ${OPERATORS[arg.type]} ${inner(B, print)}`;
  }
  /** A number with its limits. A typed number is already inside them. */
  function limited(node: Node, name: string): string {
    const value = node.args[name];
    if (typeof value !== "object") return number(value);
    const { min, low = min, max } = BLOCKS[node.type].args[name] as NumberArg;
    return `constrain(${number(value)}, ${literal(low!)}, ${literal(max!)})`;
  }
  const ms = (node: Node) => (typeof node.args.SECONDS === "object" ? `${limited(node, "SECONDS")} * 1000` : `${Math.round(Number(node.args.SECONDS) * 1000)}`);

  // ---- blocks ----
  const speed = used.has("set_speed") ? ", speed" : "";
  const indent = (lines: string[]) => lines.map((line) => `  ${line}`);
  const body = (nodes: Node[], depth = 0) => nodes.flatMap((node) => print(node, depth));
  const wrap = (head: string, lines: string[]) => [`${head} {`, ...indent(lines), "}"];
  function part(nodes: Node[]): string {
    const name = `part${++parts}`;
    const lines = body(nodes);
    functions.push(wrap(`void ${name}()`, lines).join("\n"));
    return name;
  }

  function print(node: Node, depth: number): string[] {
    const { args, inside } = node;
    const loop = (nodes: Node[] | undefined) => [...body(nodes ?? [], depth), "delay(1);"]; // lets the hub do its other work
    switch (node.type) {
      case "move_forward":
        return [`robot.forward(${limited(node, "CM")}${speed});`];
      case "move_back":
        return [`robot.backward(${limited(node, "CM")}${speed});`];
      case "turn_right":
        return [`robot.turnRight(${limited(node, "DEGREES")}${speed});`];
      case "turn_left":
        return [`robot.turnLeft(${limited(node, "DEGREES")}${speed});`];
      case "set_speed":
        return [`speed = ${limited(node, "SPEED")};`];
      case "drive":
        return [`robot.drive(${limited(node, "LEFT")}, ${limited(node, "RIGHT")});`];
      case "drive_way":
        return [`robot.drive(${WHEELS[args.WAY as keyof typeof WHEELS].join(", ")});`];
      case "stop_driving":
        return ["robot.stop();"];
      case "turn_servo":
        return [`servo${args.SERVO}.move(${limited(node, "ANGLE")});`];
      case "show_face":
        return [`face.show(${String(args.FACE).toUpperCase()});`];
      case "show_value":
        return [{ distance: `face.show(sonar${args.PORT});`, line: `face.show(line${args.PORT});`, motion: "face.showTurned();", battery: "face.showBattery();" }[args.VALUE as "line"]];
      case "show_radar":
        return [`face.radar(servo${args.SERVO}, sonar${args.PORT});`];
      case "play_note":
        return [`sound.note(${text(String(args.NOTE))}, ${ms(node)});`];
      case "play_melody":
        return readMelody(String(args.NOTES)).map(([note, length]) => `sound.note(${text(note)}, ${length});`);
      case "wait":
        return [`delay(${ms(node)});`];
      case "repeat": {
        const i = "ijklmn"[depth] ?? `i${depth}`;
        return wrap(`for (int ${i} = 0; ${i} < ${limited(node, "TIMES")}; ${i}++)`, body(inside.DO!, depth + 1));
      }
      case "forever":
        return wrap("while (true)", loop(inside.DO));
      case "together":
        return [`together(${part(inside.DO!)}, ${part(inside.DO2!)});`];
      case "wait_until":
        return [`while (!(${yesNo(args.IF)})) delay(1);`];
      case "wait_until_sees": {
        const seen = args.SEES === "near" || args.SEES === "not_near" ? `sonar${args.PORT}.distance() < ${NEAR_CM}` : `line${args.PORT}.seen()`;
        return [String(args.SEES).startsWith("no") ? `while (${seen}) delay(1);` : `while (!(${seen})) delay(1);`];
      }
      case "repeat_until":
        return wrap(`while (!(${yesNo(args.IF)}))`, loop(inside.DO));
      case "if":
        return wrap(`if (${yesNo(args.IF)})`, body(inside.DO!, depth));
      case "if_else":
        return [`if (${yesNo(args.IF)}) {`, ...indent(body(inside.DO!, depth)), "} else {", ...indent(body(inside.ELSE!, depth)), "}"];
      case "write": {
        const value = args.TEXT;
        if (typeof value !== "object") return [`Serial.println(${text(String(value))});`];
        const isYesNo = BLOCKS[value.type].shape === "yesno";
        return [`Serial.println(${isYesNo ? `${inner(value, yesNo)} ? ${text(words.yes)} : ${text(words.no)}` : number(value)});`];
      }
      case "set_variable":
        return [`${variable(args.VAR)} = ${number(args.VALUE)};`];
      case "change_variable":
        return [`${variable(args.VAR)} += ${number(args.VALUE)};`];
      default:
        return []; // a value without a place
    }
  }

  // ---- the program ----
  const setup: string[] = [];
  if (used.has("write")) setup.push("Serial.begin(115200);");
  const runs = program.stacks.filter(({ start }) => start.type === "when_run");
  // One function for each button and each way of moving the robot.
  const events = new Map<string, string[]>();
  for (const { start, body } of program.stacks) {
    if (start.type === "when_run") continue;
    const event = start.type === "when_button" ? `whenPressed(${buttonName(start)}, ` : `${MOVED[start.args.MOVE as keyof typeof MOVED]}(`;
    events.set(event, [...(events.get(event) ?? []), part(body)]);
  }
  for (const [event, names] of events) {
    let run = names[0]!;
    if (names.length > 1) {
      run = `part${++parts}`;
      functions.push(wrap(`void ${run}()`, [`${together(names)};`]).join("\n"));
    }
    setup.push(`${event}${run});`);
  }
  if (runs.length > 1) setup.push(`${together(runs.map((stack) => part(stack.body)))};`);
  else if (runs[0]) setup.push(...body(runs[0].body));
  // With another start block, the program goes on until OK is held.
  if (runs.length === program.stacks.length) setup.push("Mihawk::blocksEnded();");

  const top = ["// Made from blocks by Mihawk Lab.", "#include <Mihawk.h>", ""];
  for (const [port, sensor] of [...program.sensors].sort(([a], [b]) => a - b))
    top.push(sensor === "distance" ? `DistanceSensor sonar${port}(${port});` : `LineSensor line${port}(${port});`);
  if (used.has("set_speed")) top.push(`int speed = ${NORMAL_SPEED};`);
  for (const { id, name } of program.variables) {
    // A `\` at the end of a comment would swallow the next line.
    if (usesVariable(program, id)) top.push(`float ${variables.get(id)} = 0;  // ${name.replace(/[\r\n\\]+/g, " ").trim()}`);
  }
  if (top.at(-1) !== "") top.push("");
  return [...top, ...functions.flatMap((f) => [f, ""]), ...wrap("void setup()", setup), "", "void loop() {}", ""].join("\n");
}

const together = (names: string[]) => `together(${names.join(", ")})`;

const usesVariable = (program: Program, id: string) => [...programNodes(program)].some((node) => node.args.VAR === id);
