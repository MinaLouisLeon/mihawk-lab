// Reads the saved blocks of a project (Blockly's JSON) as a program: which stacks start when, and what
// each block has in its places. The live program and the C++ are both made from this.
import { BLOCKS, MOST_TOGETHER, sensorOf, type Arg, type BlockType, type Sensor } from "./spec.js";

/** Blockly's JSON, as far as it is used. */
export interface SavedBlock {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: SavedBlock; shadow?: SavedBlock }>;
  next?: { block?: SavedBlock };
  [more: string]: unknown;
}
export interface SavedBlocks {
  blocks?: { languageVersion?: number; blocks?: SavedBlock[] };
  variables?: { id: string; name: string }[];
}

export interface Node {
  id: string;
  type: BlockType;
  /** A choice, port, servo, note, melody or variable is its value. A number is a number or a block. */
  args: Record<string, string | number | Node | undefined>;
  inside: Record<string, Node[]>;
}
export interface Stack {
  start: Node; // when_run, when_button or when_moved
  body: Node[];
}
export interface Program {
  stacks: Stack[];
  variables: { id: string; name: string }[];
  /** What each port has. */
  sensors: Map<number, Sensor>;
  problems: Problem[];
}
export interface Problem {
  /** two-sensors: one port, two kinds of sensor. too-many-starts: more than four of the same start block. */
  kind: "no-start" | "two-sensors" | "too-many-starts";
  blocks: string[];
  port?: number;
}

const isBlock = (type: string): type is BlockType => Object.hasOwn(BLOCKS, type);
export const PICTURE = "picture_"; // before the type of a Picture mode block

function readNode(saved: SavedBlock): Node | undefined {
  const type = saved.type.startsWith(PICTURE) ? saved.type.slice(PICTURE.length) : saved.type;
  if (!isBlock(type)) return undefined;
  const { args, inside = [] } = BLOCKS[type];
  const node: Node = { id: saved.id ?? "", type, args: {}, inside: {} };
  for (const [name, arg] of Object.entries(args)) node.args[name] = readArg(saved, name, arg);
  for (const name of inside) node.inside[name] = readStack(saved.inputs?.[name]?.block);
  return node;
}

function readArg(saved: SavedBlock, name: string, arg: Arg): Node["args"][string] {
  const field = saved.fields?.[name];
  const input = saved.inputs?.[name];
  const real = input?.block && readNode(input.block);
  switch (arg.kind) {
    case "number":
      // A number in the block itself, a block in its place, or the number under it.
      if (real) return real;
      return Number(field ?? input?.shadow?.fields?.NUMBER ?? arg.value);
    case "text":
      return real ?? String(input?.shadow?.fields?.TEXT ?? arg.value);
    case "yesno":
      return real;
    case "variable":
      return String((field as { id?: string } | undefined)?.id ?? "");
    case "choice":
      return String(field ?? arg.options[0]);
    case "note":
      return String(field ?? "C4");
    case "melody":
      return String(field ?? "");
    default:
      return Number(field ?? 1);
  }
}

export function readStack(first: SavedBlock | undefined): Node[] {
  const nodes: Node[] = [];
  for (let at = first; at; at = at.next?.block) {
    const node = readNode(at);
    if (node) nodes.push(node);
  }
  return nodes;
}

/** Every block, also those inside others. */
export function* everyNode(nodes: Iterable<Node>): Generator<Node> {
  for (const node of nodes) {
    yield node;
    yield* everyNode(Object.values(node.args).filter((arg): arg is Node => typeof arg === "object"));
    for (const inside of Object.values(node.inside)) yield* everyNode(inside);
  }
}
export const programNodes = (program: Program): Generator<Node> => everyNode(program.stacks.flatMap(({ start, body }) => [start, ...body]));

export function readProgram(saved: SavedBlocks): Program {
  const stacks: Stack[] = [];
  // Only what hangs under a start block runs.
  for (const top of saved.blocks?.blocks ?? []) {
    const [start, ...body] = readStack(top);
    if (start && BLOCKS[start.type].shape === "start") stacks.push({ start, body });
  }
  const program: Program = { stacks, variables: saved.variables ?? [], sensors: new Map(), problems: [] };
  if (!stacks.length) program.problems.push({ kind: "no-start", blocks: [] });
  const same = new Map<string, string[]>();
  for (const { start } of stacks) {
    const event = `${start.type} ${start.args.BUTTON ?? start.args.MOVE ?? ""}`;
    same.set(event, [...(same.get(event) ?? []), start.id]);
  }
  for (const blocks of same.values()) if (blocks.length > MOST_TOGETHER) program.problems.push({ kind: "too-many-starts", blocks });

  const { sensors, problems } = sensorsOf(programNodes(program));
  program.sensors = sensors;
  program.problems.push(...problems);
  return program;
}

/** What each port has. */
export function sensorsOf(nodes: Iterable<Node>): Pick<Program, "sensors" | "problems"> {
  const sensors: Program["sensors"] = new Map();
  const users = new Map<number, string[]>();
  const clash = new Set<number>();
  for (const node of nodes) {
    const port = node.args.PORT;
    const arg = BLOCKS[node.type].args.PORT;
    const sensor = arg && sensorOf(arg, (name) => node.args[name]);
    if (typeof port !== "number" || !sensor) continue;
    users.set(port, [...(users.get(port) ?? []), node.id]);
    if ((sensors.get(port) ?? sensor) !== sensor) clash.add(port);
    else sensors.set(port, sensor);
  }
  return { sensors, problems: [...clash].map((port) => ({ kind: "two-sensors", port, blocks: users.get(port)! })) };
}
