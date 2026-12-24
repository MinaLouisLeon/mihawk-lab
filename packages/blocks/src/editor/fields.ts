// The places in the blocks where the learner chooses something.
import * as Blockly from "blockly/core";
import { BLOCKS, NOTES, PORTS, SERVOS, type BlockType, type NumberArg } from "../spec.js";
import { PICTURE } from "../program.js";
import { ICON } from "./icons.js";
import { melodyPiano, notePiano } from "./piano.js";
import type { BlockWords } from "./words.js";

const { dom, Rect, Size, Svg } = Blockly.utils;
export const specOf = (type: string) => BLOCKS[(type.startsWith(PICTURE) ? type.slice(PICTURE.length) : type) as BlockType];
const pictureMode = (block: Blockly.Block | null) => !!block?.type.startsWith(PICTURE);

/** A number that changes to the limit when it is outside. The limits are those of the block it is in. */
export class FieldLimited extends Blockly.FieldNumber {
  constructor(value: number) {
    super(value);
    this.setValidator((value) => {
      const typed = Number(value);
      const limits = this.limits();
      if (!limits) return typed;
      const { min = -Infinity, max = Infinity, step } = limits;
      const inside = Math.min(Math.max(typed, min), max);
      return step ? Number((Math.round(inside / step) * step).toFixed(3)) : inside;
    });
  }
  private limits(): NumberArg | undefined {
    const block = this.getSourceBlock();
    if (pictureMode(block)) return specOf(block!.type)?.args[this.name!] as NumberArg;
    const place = block?.outputConnection?.targetConnection;
    const arg = place && specOf(place.getSourceBlock().type)?.args[place.getParentInput()!.name];
    return arg?.kind === "number" ? arg : undefined;
  }
}

/** Draws a field's words in the middle of a box, for Picture mode. */
function drawBox(field: BoxParts, width: number, height: number, round: number, words: string): void {
  field.textContent_!.nodeValue = words;
  const w = Math.max(width, dom.getTextWidth(field.textElement_!) + 14);
  for (const [name, value] of Object.entries({ width: w, height, rx: round, ry: round })) field.borderRect_!.setAttribute(name, `${value}`);
  for (const [name, value] of Object.entries({ x: w / 2, y: height / 2, "text-anchor": "middle", "dominant-baseline": "central" })) field.textElement_!.setAttribute(name, `${value}`);
  field.size_ = new Size(w, height);
}
interface BoxParts {
  textContent_: Text | null;
  textElement_: SVGTextElement | null;
  borderRect_: SVGRectElement | null;
  size_: Blockly.utils.Size;
}

/** A number in Picture mode: a white pill. */
export class FieldPill extends FieldLimited {
  protected override render_(): void {
    drawBox(this as unknown as BoxParts, 29, 19, 9.5, this.getDisplayText_());
  }
}

/** The port or the servo in Picture mode: a square with its number, as on the hub's screen. */
export class FieldSquare extends Blockly.FieldDropdown {
  constructor(private kind: "port" | "servo") {
    super((kind === "port" ? PORTS : SERVOS).map((number) => [number, number]));
  }
  override initView(): void {
    super.initView();
    if (this.fieldGroup_) dom.addClass(this.fieldGroup_, `mihawk-${this.kind}`);
  }
  protected override shouldAddBorderRect_ = () => true;
  protected override createTextArrow_(): void {} // the box is small
  protected override render_(): void {
    drawBox(this as unknown as BoxParts, 20, 20, 4, this.getText());
  }
  override applyColour(): void {} // from the style sheet
}

// ---- The big picture on a Picture mode block. The whole block opens it. ----
interface PictureParts {
  fieldGroup_: SVGGElement | null;
  picture?: SVGImageElement;
  arrow_?: SVGPathElement;
  size_: Blockly.utils.Size;
}
function drawPicture(field: PictureParts, url: string): void {
  const group = field.fieldGroup_!;
  group.querySelectorAll<SVGElement>(":scope > *").forEach((part) => {
    if (part !== field.picture && part !== field.arrow_) part.style.display = "none";
  });
  field.picture ??= dom.createSvgElement(Svg.IMAGE, { width: ICON, height: ICON }, group);
  field.picture.setAttributeNS(dom.XLINK_NS, "xlink:href", url);
  field.size_ = new Size(ICON, ICON);
}
/** The small triangle: there is something to choose. */
export function drawArrow(field: Blockly.Field, x: number, y: number): void {
  const parts = field as unknown as PictureParts;
  parts.arrow_ ??= dom.createSvgElement(Svg.PATH, { d: "M0 4.5 L4.5 -3.5 H-4.5 Z", fill: "#fff" }, parts.fieldGroup_!);
  parts.arrow_.setAttribute("transform", `translate(${x} ${y})`);
}
const boxOnScreen = (field: PictureParts) => {
  const { top, bottom, left, right } = field.fieldGroup_!.getBoundingClientRect();
  return new Rect(top, bottom, left, right);
};

export class FieldPicture extends Blockly.FieldDropdown {
  constructor(private pictures: [url: string, name: string, value: string][]) {
    super(pictures.map(([src, alt, value]) => [{ src, alt, width: ICON, height: ICON }, value]));
  }
  protected override shouldAddBorderRect_ = () => false;
  protected override showEditor_(event?: MouseEvent): void {
    super.showEditor_(event);
    // White pictures need the block's colour behind them.
    const { colourPrimary, colourTertiary } = (this.getSourceBlock() as Blockly.BlockSvg).style;
    Blockly.DropDownDiv.setColour(colourPrimary, colourTertiary);
  }
  protected override render_(): void {
    drawPicture(this as unknown as PictureParts, this.pictures.find(([, , value]) => value === this.getValue())![0]);
  }
  override getScaledBBox = () => boxOnScreen(this as unknown as PictureParts);
}

// ---- Notes ----
let words: BlockWords;
export const setFieldWords = (chosen: BlockWords) => void (words = chosen);

function showPiano(field: Blockly.Field, element: HTMLElement, close: () => void): void {
  const { DropDownDiv } = Blockly;
  DropDownDiv.hideWithoutAnimation();
  DropDownDiv.clearContent();
  DropDownDiv.getContentDiv().append(element);
  DropDownDiv.getContentDiv().style.height = "auto";
  DropDownDiv.setColour("#f6f4ee", "#cfc8b6");
  DropDownDiv.showPositionedByField(field as Blockly.Field, close);
}

export class FieldNote extends Blockly.FieldDropdown {
  constructor() {
    super(NOTES.map((note) => [note, note]));
  }
  protected override showEditor_(): void {
    showPiano(this, notePiano(String(this.getValue()), !pictureMode(this.getSourceBlock()), (note) => this.setValue(note)), () => {});
  }
}
export class FieldNotePill extends FieldNote {
  protected override shouldAddBorderRect_ = () => true;
  protected override createTextArrow_(): void {} // the box is small
  protected override render_(): void {
    drawBox(this as unknown as BoxParts, 29, 19, 9.5, this.getText());
  }
  override applyColour(): void {}
}

/** Shows "my notes"; the value is the melody. */
export class FieldMelody extends Blockly.FieldDropdown {
  constructor() {
    super(() => [["-", ""]]);
  }
  override getOptions(): Blockly.MenuOption[] {
    return [[words.myNotes, String(this.value_ ?? "")]];
  }
  protected override doClassValidation_(melody?: string): string | null {
    return typeof melody === "string" ? melody : null;
  }
  protected override showEditor_(): void {
    const { element, close } = melodyPiano(String(this.getValue()), !pictureMode(this.getSourceBlock()), words, (melody) => this.setValue(melody));
    showPiano(this, element, close);
  }
}
export class FieldMelodyPicture extends FieldMelody {
  constructor(private url: string) {
    super();
  }
  protected override shouldAddBorderRect_ = () => false;
  protected override render_(): void {
    drawPicture(this as unknown as PictureParts, this.url);
  }
  override getScaledBBox = () => boxOnScreen(this as unknown as PictureParts);
}
