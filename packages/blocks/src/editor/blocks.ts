// Makes the Blockly blocks of both modes from the one list (spec.ts), and the lists to take them from.
import * as Blockly from "blockly/core";
import { BLOCKS, BLOCK_TYPES, CATEGORIES, COLOURS, PORTS, sensorOf, SERVOS, type Arg, type BlockSpec, type BlockType, type Category, type Mode, type Sensor } from "../spec.js";
import { LET_GO, PRESSED } from "../phone.js";
import { PICTURE, type SavedBlock } from "../program.js";
import { FieldLimited, FieldMelody, FieldMelodyPicture, FieldNote, FieldNotePill, FieldPicture, FieldPill, FieldSquare, setFieldWords } from "./fields.js";
import { ICON, pictureOf } from "./icons.js";
import type { BlockWords } from "./words.js";

const options = (values: readonly string[], names?: Record<string, string>): [string, string][] => values.map((value) => [names?.[value] ?? value, value]);
const outputs = { number: "Number", yesno: "Boolean" } as const;

function joints(block: Blockly.Block, { shape }: BlockSpec): void {
  if (shape === "number" || shape === "yesno") return block.setOutput(true, outputs[shape]);
  if (shape !== "start") block.setPreviousStatement(true);
  if (shape !== "last") block.setNextStatement(true);
}

// Turned degrees and the battery have no port.
function showPort(block: Blockly.Block, value: string): void {
  const hasPort = value === "distance" || value === "line";
  block.getInput("PORT_PLACE")?.setVisible(hasPort);
  if (block instanceof Blockly.BlockSvg && block.rendered) block.queueRender();
}

function blockMode(type: BlockType, words: BlockWords): (this: Blockly.Block) => void {
  const spec = BLOCKS[type];
  const place = (name: string, arg: Arg) => {
    switch (arg.kind) {
      case "number":
        return { type: "input_value", name, check: "Number" };
      case "yesno":
        return { type: "input_value", name, check: "Boolean" };
      case "text":
        return { type: "input_value", name };
      case "choice":
        return { type: "field_dropdown", name, options: options(arg.options, words.choices) };
      case "port":
        return { type: "field_dropdown", name, options: options(PORTS) };
      case "servo":
        return { type: "field_dropdown", name, options: options(SERVOS) };
      case "note":
        return { type: "mihawk_note", name };
      case "melody":
        return { type: "mihawk_melody", name };
      case "variable":
        return { type: "field_variable", name };
    }
  };
  const safe = (text: string) => text.replace(/%(?!\d)/g, "%%");
  const args = Object.entries(spec.args);
  const parts: [string, object[]][] =
    type === "show_value"
      ? [[words.words.show_value, [place(...args[0]!)]], [`${words.words.show_value_port} %2`, [place(...args[1]!), { type: "input_dummy", name: "PORT_PLACE" }]]]
      : [[words.words[type], args.map((arg) => place(...arg))]];
  const between: Partial<Record<BlockType, string>> = { together: words.words.together_and, if_else: words.words.if_else_else };
  spec.inside?.forEach((name, i) => {
    if (i) parts.push([between[type]!, []]);
    parts.push(["%1", [{ type: "input_statement", name }]]);
  });
  const json: Record<string, unknown> = { style: spec.category, inputsInline: true };
  parts.forEach(([message, places], i) => {
    json[`message${i}`] = safe(message);
    json[`args${i}`] = places;
  });
  return function () {
    this.jsonInit(json);
    joints(this, spec);
    if (type === "show_value") this.getField("VALUE")!.setValidator((value: string) => void showPort(this, value));
    if (type === "when_moved") this.setTooltip(() => (this.getFieldValue("MOVE") === "bump" ? words.bumpHelp : ""));
  };
}

function pictureModeBlock(type: BlockType, words: BlockWords): (this: Blockly.Block) => void {
  const spec = BLOCKS[type];
  const args = Object.entries(spec.args);
  const picture = args.find(([, { kind }]) => kind === "choice" || kind === "melody");
  return function () {
    this.setStyle(spec.category);
    const top = this.appendDummyInput();
    if (!picture) top.appendField(new Blockly.FieldImage(pictureOf(type), ICON, ICON, words.words[type].replace(/%\d/g, "…")));
    else if (picture[1].kind === "choice") {
      const pictures = picture[1].options.map((choice): [string, string, string] => [pictureOf(type, choice), words.choices[choice]!, choice]);
      top.appendField(new FieldPicture(pictures), picture[0]);
    } else top.appendField(new FieldMelodyPicture(pictureOf(type)) as Blockly.Field, picture[0]);
    for (const [name, arg] of args) {
      if (name === picture?.[0]) continue;
      const under = this.appendDummyInput(name === "PORT" ? "PORT_PLACE" : undefined);
      if (arg.kind === "number") under.appendField(new FieldPill(arg.value), name);
      else if (arg.kind === "note") under.appendField(new FieldNotePill(), name);
      else if (arg.kind === "port" || arg.kind === "servo") under.appendField(new FieldSquare(arg.kind), name);
    }
    for (const name of spec.inside ?? []) this.appendStatementInput(name);
    joints(this, spec);
    const help = words.words[type].replace(/%\d/g, "…");
    this.setTooltip(() => (type === "when_moved" && this.getFieldValue("MOVE") === "bump" ? `${help} ${words.bumpHelp}` : help));
    if (type === "show_value") this.getField("VALUE")!.setValidator((value: string) => void showPort(this, value));
  };
}

let registered = false;
export function defineBlocks(words: BlockWords): void {
  setFieldWords(words);
  if (!registered) {
    registered = true;
    const add = (name: string, make: () => Blockly.Field) => Blockly.fieldRegistry.register(name, { fromJson: make } as never);
    add("mihawk_note", () => new FieldNote());
    add("mihawk_melody", () => new FieldMelody());
  }
  for (const type of BLOCK_TYPES) {
    const { modes } = BLOCKS[type];
    if (modes.includes("block")) Blockly.Blocks[type] = { init: blockMode(type, words) };
    if (modes.includes("picture")) Blockly.Blocks[PICTURE + type] = { init: pictureModeBlock(type, words) };
  }
  for (const [type, text] of [[PRESSED, words.whenPressed], [LET_GO, words.whenLetGo]] as const)
    Blockly.Blocks[type] = {
      init(this: Blockly.Block) {
        this.appendDummyInput().appendField(text);
        this.setNextStatement(true);
        this.setStyle("start");
        this.setDeletable(false);
      },
    };
  // The number or words that sit in a place until the learner puts a block there.
  const value = (make: () => Blockly.Field, name: string, output: string) => ({
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(make(), name);
      this.setOutput(true, output);
      this.setStyle("numbers");
    },
  });
  Blockly.Blocks.number = value(() => new FieldLimited(0), "NUMBER", "Number");
  Blockly.Blocks.text = value(() => new Blockly.FieldTextInput(words.hello), "TEXT", "String");
}

export const theme = Blockly.Theme.defineTheme("mihawk", {
  name: "mihawk",
  base: Blockly.Themes.Zelos,
  blockStyles: Object.fromEntries(Object.entries(COLOURS).map(([name, colourPrimary]) => [name, { colourPrimary, ...(name === "start" ? { hat: "cap" } : {}) }])),
  // Gold is for the block that runs.
  componentStyles: { selectedGlowColour: "#0f1b2d", selectedGlowOpacity: 1 },
  fontStyle: { family: "Manrope, Cairo, Segoe UI", weight: "800", size: 14 },
});

/** A new phone button. */
export const phoneStacks = (): SavedBlock[] => [{ type: PRESSED, x: 0, y: 0 }, { type: LET_GO, x: 0, y: 230 }];

export type LastPorts = Partial<Record<Sensor, string>>;

/** A new block, as it lies in the list. `ports`: the last port chosen for each sensor. */
function fresh(type: BlockType, mode: Mode, words: BlockWords, ports: LastPorts, variable?: string): SavedBlock & { kind: "block" } {
  const { args } = BLOCKS[type];
  const made: Required<Pick<SavedBlock, "fields" | "inputs">> = { fields: {}, inputs: {} };
  const first = (name: string) => (args[name]?.kind === "choice" ? (args[name] as { options: readonly string[] }).options[0] : undefined);
  for (const [name, arg] of Object.entries(args)) {
    if (arg.kind === "port") made.fields[name] = ports[sensorOf(arg, first)!] ?? "1";
    else if (arg.kind === "number" && mode === "block") made.inputs[name] = { shadow: { type: "number", fields: { NUMBER: arg.value } } };
    else if (arg.kind === "text") made.inputs[name] = { shadow: { type: "text", fields: { TEXT: words.hello } } };
    else if (arg.kind === "variable") made.fields[name] = { id: variable };
  }
  return { kind: "block", type: mode === "picture" ? PICTURE + type : type, ...made };
}

export function listOf(category: Category, phone: boolean, mode: Mode, words: BlockWords, ports: LastPorts, variables: { id: string }[]): Blockly.utils.toolbox.FlyoutDefinition {
  const types = BLOCK_TYPES.filter((type) => BLOCKS[type].category === category && BLOCKS[type].modes.includes(mode) && !(phone && type === "write"));
  if (category !== "variables") return types.map((type) => fresh(type, mode, words, ports)) as unknown as Blockly.utils.toolbox.FlyoutItemInfoArray;
  const last = variables.at(-1)?.id;
  return [
    { kind: "button", text: words.makeVariable, callbackKey: "makeVariable" },
    ...(last ? [fresh("set_variable", mode, words, ports, last), fresh("change_variable", mode, words, ports, last)] : []),
    ...variables.map(({ id }) => fresh("variable", mode, words, ports, id)),
  ] as unknown as Blockly.utils.toolbox.FlyoutItemInfoArray;
}
export const categoriesOf = (mode: Mode) => CATEGORIES[mode];
