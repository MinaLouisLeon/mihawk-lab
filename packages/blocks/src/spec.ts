// The one list of Kit 1 blocks (docs/design/app/blocks.md, D-029 point 3). Both modes, the live
// program and the C++ come from it. The words are in the translation files: `blocks.words.<type>`.
export type Category = "start" | "move" | "servo" | "face" | "sound" | "control" | "sense" | "numbers" | "variables";
export type Mode = "picture" | "block";

/** start: nothing goes above it. last: nothing goes below it. The others give a number or a yes-or-no. */
export type Shape = "start" | "stack" | "last" | "number" | "yesno";

export interface NumberArg {
  kind: "number";
  value: number;
  /** What can be typed. A number outside changes to the limit. */
  min?: number;
  max?: number;
  step?: number;
  /** For a calculated number, when it isn't `min`. */
  low?: number;
}
export type Arg =
  | NumberArg
  | { kind: "choice"; options: readonly string[] }
  | { kind: "port"; sensor: Sensor | "chosen" } // chosen: what the block's VALUE or SEES says
  | { kind: "servo" }
  | { kind: "note" }
  | { kind: "melody" }
  | { kind: "text"; value: string }
  | { kind: "yesno" }
  | { kind: "variable" };
export type Sensor = "distance" | "line";

export interface BlockSpec {
  category: Category;
  modes: readonly Mode[];
  shape: Shape;
  args: Record<string, Arg>;
  /** Places for other blocks. */
  inside?: readonly string[];
}

export const BUTTONS = ["left", "ok", "right"] as const;
export const MOVES = ["shake", "pickup", "bump"] as const; // the hub's words
export const FACES = ["happy", "calm", "laughing", "sad", "angry", "surprised", "sleepy", "love", "dizzy", "wink"] as const;
export const VALUES = ["distance", "line", "motion", "battery"] as const; // the hub's words
export const WAYS = ["forward", "back", "curve_left", "curve_right"] as const;
export const SEES = ["near", "not_near", "line", "no_line"] as const;
export const PORTS = ["1", "2", "3", "4", "5"] as const;
export const SERVOS = ["1", "2"] as const;
/** The small piano: 13 keys. */
export const NOTES = ["C4", "C#4", "D4", "D#4", "E4", "F4", "F#4", "G4", "G#4", "A4", "A#4", "B4", "C5"] as const;
export const MOST_NOTES = 128;
export const NEAR_CM = 20;
export const NORMAL_SPEED = 50;
/** Left and right wheel of "start driving" in Picture mode. The curves are start values, to test on a real robot. */
export const WHEELS: Record<(typeof WAYS)[number], readonly [number, number]> = {
  forward: [50, 50],
  back: [-50, -50],
  curve_left: [20, 50],
  curve_right: [50, 20],
};
export const MOST_TOGETHER = 4; // what the hub library runs at the same time

const both = ["picture", "block"] as const;
const picture = ["picture"] as const;
const block = ["block"] as const;
const cm: NumberArg = { kind: "number", value: 30, min: 1, max: 500, step: 1, low: -500 };
const degrees: NumberArg = { kind: "number", value: 90, min: 1, max: 360, step: 1, low: -360 };
const wheel: NumberArg = { kind: "number", value: 50, min: -100, max: 100, step: 1 };
const any = (value: number): NumberArg => ({ kind: "number", value });
const pair = { A: any(1), B: any(2) };
const conditions = { A: { kind: "yesno" }, B: { kind: "yesno" } } as const;

const list = {
  when_run: { category: "start", modes: both, shape: "start", args: {} },
  when_button: { category: "start", modes: both, shape: "start", args: { BUTTON: { kind: "choice", options: BUTTONS } } },
  when_moved: { category: "start", modes: both, shape: "start", args: { MOVE: { kind: "choice", options: MOVES } } },

  move_forward: { category: "move", modes: both, shape: "stack", args: { CM: cm } },
  move_back: { category: "move", modes: both, shape: "stack", args: { CM: cm } },
  turn_right: { category: "move", modes: both, shape: "stack", args: { DEGREES: degrees } },
  turn_left: { category: "move", modes: both, shape: "stack", args: { DEGREES: degrees } },
  set_speed: { category: "move", modes: block, shape: "stack", args: { SPEED: { kind: "number", value: NORMAL_SPEED, min: 1, max: 100, step: 1 } } },
  drive: { category: "move", modes: block, shape: "stack", args: { LEFT: wheel, RIGHT: wheel } },
  drive_way: { category: "move", modes: picture, shape: "stack", args: { WAY: { kind: "choice", options: WAYS } } },
  stop_driving: { category: "move", modes: both, shape: "stack", args: {} },

  turn_servo: { category: "servo", modes: both, shape: "stack", args: { SERVO: { kind: "servo" }, ANGLE: { kind: "number", value: 90, min: 0, max: 180, step: 1 } } },

  show_face: { category: "face", modes: both, shape: "stack", args: { FACE: { kind: "choice", options: FACES } } },
  show_value: { category: "face", modes: both, shape: "stack", args: { VALUE: { kind: "choice", options: VALUES }, PORT: { kind: "port", sensor: "chosen" } } },
  show_radar: { category: "face", modes: both, shape: "stack", args: { SERVO: { kind: "servo" }, PORT: { kind: "port", sensor: "distance" } } },

  play_note: { category: "sound", modes: both, shape: "stack", args: { NOTE: { kind: "note" }, SECONDS: { kind: "number", value: 0.5, min: 0.1, max: 5, step: 0.1 } } },
  play_melody: { category: "sound", modes: both, shape: "stack", args: { NOTES: { kind: "melody" } } },

  wait: { category: "control", modes: both, shape: "stack", args: { SECONDS: { kind: "number", value: 1, min: 0.1, max: 60, step: 0.1, low: 0 } } },
  repeat: { category: "control", modes: both, shape: "stack", args: { TIMES: { kind: "number", value: 4, min: 1, max: 100, step: 1, low: 0 } }, inside: ["DO"] },
  forever: { category: "control", modes: both, shape: "last", args: {}, inside: ["DO"] },
  together: { category: "control", modes: block, shape: "stack", args: {}, inside: ["DO", "DO2"] },
  wait_until: { category: "control", modes: block, shape: "stack", args: { IF: { kind: "yesno" } } },
  wait_until_sees: { category: "control", modes: picture, shape: "stack", args: { SEES: { kind: "choice", options: SEES }, PORT: { kind: "port", sensor: "chosen" } } },
  repeat_until: { category: "control", modes: block, shape: "stack", args: { IF: { kind: "yesno" } }, inside: ["DO"] },
  if: { category: "control", modes: block, shape: "stack", args: { IF: { kind: "yesno" } }, inside: ["DO"] },
  if_else: { category: "control", modes: block, shape: "stack", args: { IF: { kind: "yesno" } }, inside: ["DO", "ELSE"] },
  write: { category: "control", modes: block, shape: "stack", args: { TEXT: { kind: "text", value: "hello" } } },

  distance: { category: "sense", modes: block, shape: "number", args: { PORT: { kind: "port", sensor: "distance" } } },
  line_seen: { category: "sense", modes: block, shape: "yesno", args: { PORT: { kind: "port", sensor: "line" } } },
  button_held: { category: "sense", modes: block, shape: "yesno", args: { BUTTON: { kind: "choice", options: BUTTONS } } },
  degrees_turned: { category: "sense", modes: block, shape: "number", args: {} },

  less: { category: "numbers", modes: block, shape: "yesno", args: pair },
  equal: { category: "numbers", modes: block, shape: "yesno", args: pair },
  greater: { category: "numbers", modes: block, shape: "yesno", args: pair },
  and: { category: "numbers", modes: block, shape: "yesno", args: conditions },
  or: { category: "numbers", modes: block, shape: "yesno", args: conditions },
  not: { category: "numbers", modes: block, shape: "yesno", args: { A: { kind: "yesno" } } },
  add: { category: "numbers", modes: block, shape: "number", args: pair },
  subtract: { category: "numbers", modes: block, shape: "number", args: pair },
  multiply: { category: "numbers", modes: block, shape: "number", args: pair },
  divide: { category: "numbers", modes: block, shape: "number", args: pair },
  random: { category: "numbers", modes: block, shape: "number", args: { A: any(1), B: any(10) } },

  variable: { category: "variables", modes: block, shape: "number", args: { VAR: { kind: "variable" } } },
  set_variable: { category: "variables", modes: block, shape: "stack", args: { VAR: { kind: "variable" }, VALUE: any(0) } },
  change_variable: { category: "variables", modes: block, shape: "stack", args: { VAR: { kind: "variable" }, VALUE: any(1) } },
} as const satisfies Record<string, BlockSpec>;

export type BlockType = keyof typeof list;
export const BLOCKS: Record<BlockType, BlockSpec> = list;
export const BLOCK_TYPES = Object.keys(list) as BlockType[];

export const CATEGORIES: Record<Mode, readonly Category[]> = {
  picture: ["start", "move", "servo", "face", "sound", "control"],
  block: ["start", "move", "servo", "face", "sound", "control", "sense", "numbers", "variables"],
};
/** A phone page's buttons: no start blocks and no Serial Monitor (D-029 point 16). */
export const PHONE_CATEGORIES = CATEGORIES.block.filter((category) => category !== "start");
/** Approved with pictures 12, 13a and 13b. */
export const COLOURS: Record<Category, string> = {
  start: "#c9701f",
  move: "#2f6fd6",
  servo: "#64771a",
  face: "#7a55c0",
  sound: "#2e8b62",
  control: "#b84a62",
  sense: "#1f8a94",
  numbers: "#56677f",
  variables: "#8a5a3c",
};

/** The sensor that a port argument is for, from the block's other choices. Undefined: none. */
export function sensorOf(arg: Arg, choice: (name: string) => unknown): Sensor | undefined {
  if (arg.kind !== "port") return undefined;
  if (arg.sensor !== "chosen") return arg.sensor;
  const chosen = choice("VALUE") ?? choice("SEES");
  if (chosen === "distance" || chosen === "near" || chosen === "not_near") return "distance";
  if (chosen === "line" || chosen === "no_line") return "line";
  return undefined;
}

export type Melody = [note: string, ms: number][];

/** "C4:500 -:200 D4:300" */
export function readMelody(text: string): Melody {
  return text
    .split(" ")
    .map((piece) => piece.split(":"))
    .filter(([note, ms]) => (note === "-" || (NOTES as readonly string[]).includes(note!)) && Number(ms) >= 1 && Number(ms) <= 60_000)
    .slice(0, MOST_NOTES)
    .map(([note, ms]) => [note!, Math.round(Number(ms))]);
}
export const writeMelody = (melody: Melody): string => melody.map((note) => note.join(":")).join(" ");
