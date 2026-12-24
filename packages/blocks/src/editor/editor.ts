// The block editor for both modes: Blockly, with the blocks of the Kit 1 list.
import * as Blockly from "blockly/core";
import { sensorOf, type Category, type Mode, type Sensor } from "../spec.js";
import type { SavedBlocks } from "../program.js";
import { defineBlocks, listOf, phoneStacks, theme, type LastPorts } from "./blocks.js";
import { specOf } from "./fields.js";
import { AboveMonitor, BlockList, PictureList } from "./flyouts.js";
import { PICTURE_RENDERER } from "./picture-renderer.js";
import { STYLE } from "./style.js";
import type { BlockWords } from "./words.js";

/** What the project remembers: the blocks, and the last port chosen for each sensor (D-029 point 3). */
export type SavedProgram = SavedBlocks & { ports?: LastPorts };

export interface EditorOptions {
  mode: Mode | "phone"; // phone: what one button of a phone page does
  saved?: SavedProgram;
  words: BlockWords;
  /** Blockly's own words in this language, from "blockly/msg/…". */
  messages: Record<string, string>;
  rtl: boolean;
  onChange(saved: SavedProgram): void;
  /** Asks for words, for example a variable's name. Null: cancelled. */
  ask(question: string, words: string): Promise<string | null>;
  confirm(question: string): Promise<boolean>;
}

export interface BlockEditor {
  show(category: Category): void;
  /** Marks the blocks that run. */
  running(blocks: string[]): void;
  /** Marks blocks that must change before Run. */
  wrong(blocks: string[]): void;
  close(): void;
}

let styled = false;

/** Throws when the saved blocks can't be opened. */
export function openEditor(place: HTMLElement, options: EditorOptions): BlockEditor {
  const { mode, saved, words } = options;
  if (!styled) {
    styled = true;
    Blockly.Css.register(STYLE);
    Object.assign(Blockly.FlyoutButton, { TEXT_MARGIN_X: 16, TEXT_MARGIN_Y: 9 });
  }
  Blockly.setLocale(options.messages);
  defineBlocks(words);
  Blockly.dialog.setPrompt((question, value, done) => void options.ask(question, value).then(done));
  Blockly.dialog.setConfirm((question, done) => void options.confirm(question).then(done));
  Blockly.dialog.setAlert((message, done) => void options.confirm(message).then(() => done?.()));

  const picture = mode === "picture";
  const phone = mode === "phone";
  const ports: LastPorts = { ...saved?.ports };
  let category: Category = phone ? "move" : "start";
  const workspace = Blockly.inject(place, {
    renderer: picture ? PICTURE_RENDERER : "zelos",
    theme,
    rtl: options.rtl,
    sounds: false,
    comments: false,
    collapse: false,
    disable: false,
    trashcan: false,
    media: "./blockly/", // the app puts them there (apps/desktop/vite.config.ts)
    horizontalLayout: picture,
    toolboxPosition: picture ? "end" : "start",
    toolbox: { kind: "flyoutToolbox", contents: [] },
    plugins: { flyoutsVerticalToolbox: BlockList, flyoutsHorizontalToolbox: PictureList, ...(mode === "block" ? { metricsManager: AboveMonitor } : {}) },
    move: { scrollbars: true, drag: true, wheel: true },
    zoom: { startScale: picture ? 1.25 : 0.85, wheel: false, controls: false },
  });
  place.classList.add("mihawkBlocks");
  const list = () => workspace.updateToolbox({ kind: "flyoutToolbox", contents: listOf(category, phone, picture ? "picture" : "block", words, ports, workspace.getVariableMap().getAllVariables().map((v) => ({ id: v.getId() }))) as Blockly.utils.toolbox.ToolboxItemInfo[] });
  const makeVariable = () => Blockly.Variables.createVariableButtonHandler(workspace);
  workspace.registerButtonCallback("makeVariable", makeVariable);
  workspace.getFlyout()?.getWorkspace().registerButtonCallback("makeVariable", makeVariable);

  try {
    const blocks = saved?.blocks ?? (phone ? { languageVersion: 0, blocks: phoneStacks() } : undefined);
    if (blocks) Blockly.serialization.workspaces.load({ ...saved, blocks }, workspace, { recordUndo: false });
  } catch (error) {
    workspace.dispose();
    throw error;
  }
  list();
  // The program starts under the buttons, wherever the learner left it.
  const start = () => {
    const { left, right, top } = workspace.getBlocksBoundingBox();
    const { scale } = workspace;
    const x = options.rtl ? workspace.getMetrics().viewWidth - 30 - right * scale : 30 - left * scale;
    workspace.scroll(x, (picture ? 130 : phone ? 24 : 85) - top * scale);
  };
  start();
  const now = (): SavedProgram => ({ ...(Blockly.serialization.workspaces.save(workspace) as SavedBlocks), ports: { ...ports } });
  let before = JSON.stringify(now());

  workspace.addChangeListener((event) => {
    if (event.type === Blockly.Events.VAR_CREATE || event.type === Blockly.Events.VAR_DELETE || event.type === Blockly.Events.VAR_RENAME) list();
    if (event.isUiEvent) return;
    if (event instanceof Blockly.Events.BlockChange && event.element === "field" && event.name === "PORT") {
      const block = workspace.getBlockById(event.blockId!);
      const sensor: Sensor | undefined = block ? sensorOf(specOf(block.type).args.PORT!, (name) => block.getFieldValue(name)) : undefined;
      if (sensor) {
        ports[sensor] = String(event.newValue);
        list();
      }
    }
    if (workspace.isDragging()) return;
    const saving = now();
    const text = JSON.stringify(saving);
    if (text === before) return;
    before = text;
    mark("wrong", []);
    options.onChange(saving);
  });

  const mark = (name: string, blocks: string[]) => {
    for (const block of workspace.getAllBlocks(false)) block.getSvgRoot().classList.toggle(name, blocks.includes(block.id));
  };
  const size = new ResizeObserver(() => Blockly.svgResize(workspace));
  size.observe(place);

  return {
    show(chosen) {
      category = chosen;
      list();
      workspace.getFlyout()?.scrollToStart();
    },
    running: (blocks) => mark("running", blocks),
    wrong: (blocks) => mark("wrong", blocks),
    close() {
      size.disconnect();
      Blockly.hideChaff();
      // Blockly would remember a block of this editor as the one with the focus, and then the next editor
      // can't take blocks from its list. It does forget the workspace itself.
      const focus = Blockly.getFocusManager();
      const { activeElement } = document;
      if (focus.getFocusedNode()) focus.focusNode(workspace);
      workspace.dispose();
      if (activeElement instanceof HTMLElement && activeElement.isConnected) activeElement.focus();
    },
  };
}
