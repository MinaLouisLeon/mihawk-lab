// The phone page (D-013, D-029 points 12 and 16): its buttons, and the page's own JavaScript. It runs
// on the phone, with the small runtime in apps/desktop/src/phone/mihawk.js.
import { BLOCKS, readMelody, type BlockType, type NumberArg } from "./spec.js";
import { everyNode, readStack, sensorsOf, type Node, type Program, type Problem, type SavedBlock } from "./program.js";

export const PRESSED = "phone_pressed";
export const LET_GO = "phone_let_go";

/** page.json in the project. */
export interface PhonePage {
  buttons: PhoneButton[];
  /** Shared by all the buttons. */
  variables?: { id: string; name: string }[];
  ports?: Partial<Record<"distance" | "line", string>>;
}
export interface PhoneButton {
  id: string;
  words: string;
  /** The middle of the button, in hundredths of the phone's width and height. */
  x: number;
  y: number;
  /** The two stacks, and blocks that lie beside them. */
  blocks?: SavedBlock[];
}

export interface PhoneProgram {
  buttons: { id: string; words: string; pressed: Node[]; letGo: Node[] }[];
  variables: Program["variables"];
  sensors: Program["sensors"];
  problems: Problem[];
}

export function readPage(page: PhonePage): PhoneProgram {
  const buttons = page.buttons.map(({ id, words, blocks = [] }) => {
    const under = (type: string) => readStack(blocks.find((block) => block.type === type)?.next?.block);
    return { id, words, pressed: under(PRESSED), letGo: under(LET_GO) };
  });
  return { buttons, variables: page.variables ?? [], ...sensorsOf(everyNode(buttons.flatMap(({ pressed, letGo }) => [...pressed, ...letGo]))) };
}

const DRIVES: BlockType[] = ["move_forward", "move_back", "turn_right", "turn_left", "drive"];
const OPERATORS: Partial<Record<BlockType, string>> = { less: "<", greater: ">", and: "&&", or: "||", add: "+", subtract: "-", multiply: "*", divide: "/" };
type Arg = Node["args"][string];

/** page.js. `settings`: what the runtime needs besides the sensors, for example its sentences. */
export function toPageScript(program: PhoneProgram, settings: object = {}): string {
  const all = [...everyNode(program.buttons.flatMap(({ pressed, letGo }) => [...pressed, ...letGo]))];
  const variables = new Map(program.variables.filter(({ id }) => all.some(({ args }) => args.VAR === id)).map(({ id }, i) => [id, `value${i + 1}`]));
  const variable = (id: Arg) => variables.get(String(id)) ?? "0";

  const value = (arg: Arg): string => {
    if (arg === undefined) return "false"; // an empty place
    if (typeof arg !== "object") return JSON.stringify(arg);
    const { A, B, PORT, BUTTON, VAR } = arg.args;
    const side = (one: Arg) => (typeof one === "object" && (one.type in OPERATORS || one.type === "not") ? `(${value(one)})` : value(one));
    switch (arg.type) {
      case "distance":
        return `robot.distance(${PORT})`;
      case "line_seen":
        return `robot.lineSeen(${PORT})`;
      case "button_held":
        return `robot.held(${JSON.stringify(BUTTON)})`;
      case "degrees_turned":
        return "robot.turned()";
      case "variable":
        return variable(VAR);
      case "random":
        return `random(${value(A)}, ${value(B)})`;
      case "equal":
        return `same(${value(A)}, ${value(B)})`;
      case "not":
        return `!${side(A)}`;
      default:
        return `${side(A)} ${OPERATORS[arg.type]} ${side(B)}`;
    }
  };
  /** A number with its limits. A typed number is already inside them. */
  const limited = (node: Node, name: string): string => {
    const arg = node.args[name];
    if (typeof arg !== "object") return value(arg);
    const { min, low = min, max } = BLOCKS[node.type].args[name] as NumberArg;
    return `limit(${value(arg)}, ${low}, ${max})`;
  };

  const indent = (lines: string[]) => lines.map((line) => `  ${line}`);
  const wrap = (head: string, lines: string[], end = "}") => [`${head} {`, ...indent(lines), end];
  const body = (nodes: Node[] | undefined, depth: number): string[] => (nodes ?? []).flatMap((node) => print(node, depth));

  function print(node: Node, depth: number): string[] {
    const { type, args, inside } = node;
    const call = (name: string, ...values: string[]) => [`await robot.${name}(${values.join(", ")});`];
    const loop = () => [...body(inside.DO, depth), "await robot.next();"];
    switch (type) {
      case "move_forward":
        return call("forward", limited(node, "CM"));
      case "move_back":
        return call("backward", limited(node, "CM"));
      case "turn_right":
        return call("turnRight", limited(node, "DEGREES"));
      case "turn_left":
        return call("turnLeft", limited(node, "DEGREES"));
      case "set_speed":
        return [`robot.setSpeed(${limited(node, "SPEED")});`];
      case "drive":
        return call("drive", limited(node, "LEFT"), limited(node, "RIGHT"));
      case "stop_driving":
        return call("stop");
      case "turn_servo":
        return call("servo", String(args.SERVO), limited(node, "ANGLE"));
      case "show_face":
        return call("showFace", value(args.FACE));
      case "show_value":
        return args.VALUE === "distance" || args.VALUE === "line" ? call("showValue", value(args.VALUE), String(args.PORT)) : call("showValue", value(args.VALUE));
      case "show_radar":
        return call("showRadar", String(args.SERVO), String(args.PORT));
      case "play_note":
        return call("note", value(args.NOTE), limited(node, "SECONDS"));
      case "play_melody": {
        const notes = readMelody(String(args.NOTES));
        return notes.length ? call("melody", JSON.stringify(notes)) : [];
      }
      case "wait":
        return call("wait", limited(node, "SECONDS"));
      case "repeat": {
        const i = "ijklmn"[depth] ?? `i${depth}`;
        return wrap(`for (let ${i} = ${limited(node, "TIMES")}; ${i} >= 1; ${i}--)`, body(inside.DO, depth + 1));
      }
      case "forever":
        return wrap("while (true)", loop());
      case "repeat_until":
        return wrap(`while (!(${value(args.IF)}))`, loop());
      case "wait_until":
        return [`while (!(${value(args.IF)})) await robot.next();`];
      case "together":
        return ["await Promise.all([", ...[inside.DO, inside.DO2].flatMap((nodes) => indent(wrap("(async () =>", body(nodes, 0), "})(),"))), "]);"];
      case "if":
        return wrap(`if (${value(args.IF)})`, body(inside.DO, depth));
      case "if_else":
        return [`if (${value(args.IF)}) {`, ...indent(body(inside.DO, depth)), "} else {", ...indent(body(inside.ELSE, depth)), "}"];
      case "set_variable":
        return [`${variable(args.VAR)} = ${value(args.VALUE)};`];
      case "change_variable":
        return [`${variable(args.VAR)} += ${value(args.VALUE)};`];
      default:
        return []; // start blocks, the Serial Monitor, and Picture mode's own blocks aren't in the list
    }
  }

  const buttons = program.buttons.flatMap(({ id, words, pressed, letGo }) => {
    const down = [...everyNode(pressed)];
    // Nothing under "when let go": the driving stops by itself (D-028), and "repeat forever" ends.
    // Other blocks go on to their end.
    const up = letGo.length ? body(letGo, 0) : down.some(({ type }) => DRIVES.includes(type)) ? ["await robot.stop();"] : down.some(({ type }) => type === "forever") ? [] : undefined;
    return [
      "",
      `// ${words.replace(/\s+/g, " ")}`,
      `button(${JSON.stringify(id)}, {`,
      ...indent(wrap("async pressed(robot)", body(pressed, 0), "},")),
      ...(up ? indent(up.length ? wrap("async letGo(robot)", up, "},") : ["async letGo() {},"]) : []),
      "});",
    ];
  });

  const sensors = [...program.sensors].sort(([a], [b]) => a - b).map(([port, device]) => ({ port, device }));
  return [
    "// Made by Mihawk Lab. Each button says what it does when it is pressed, and when it is let go.",
    'import { button, limit, random, same, start } from "./mihawk.js";',
    "",
    ...program.variables.filter(({ id }) => variables.has(id)).map(({ id, name }) => `let ${variables.get(id)} = 0; // ${name.replace(/\s+/g, " ").trim()}`),
    ...buttons,
    "",
    `start(${JSON.stringify({ sensors, turned: all.some(({ type }) => type === "degrees_turned"), ...settings }, null, 2)});`,
    "",
  ].join("\n");
}

const safe = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);

/** index.html */
export function toPageHtml({ buttons }: PhonePage, { title, language, direction }: { title: string; language: string; direction: string }): string {
  return `<!doctype html>
<html lang="${safe(language)}" dir="${safe(direction)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${safe(title)}</title>
<link rel="stylesheet" href="page.css">
<script type="module" src="page.js"></script>
</head>
<body>
<p id="message" role="status"></p>
<main>
${buttons.map(({ id, words, x, y }) => `<button id="${safe(id)}" style="left:${x}%;top:${y}%">${safe(words)}</button>`).join("\n")}
</main>
</body>
</html>
`;
}
