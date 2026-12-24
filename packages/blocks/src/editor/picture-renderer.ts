// Picture mode: blocks that join side by side (D-011, D-014). Blockly only has renderers for blocks
// under each other, so this one places everything itself. The shapes are the approved ones
// (docs/design/app/12-blocks-picture-mode.png), at half their size.
import * as Blockly from "blockly/core";
import { drawArrow, FieldMelodyPicture, FieldPicture, specOf } from "./fields.js";

const HEIGHT = 78;
const MIDDLE = 39; // where a block's joint is
const BEFORE = 59; // the part of a block that goes around others: before its place, the place, after it
const PLACE = 75;
const AFTER = 17;
const ABOVE = 17;
const GAP = 5;

type Connection = Blockly.RenderedConnection;
interface Block extends Blockly.BlockSvg {
  joint?: number; // how far under its top the joints are
}

/** A block, and what is joined to its end. A drop place counts too. */
function rowSize(block: Block | null, mark = { width: 0 }): { width: number; joint: number } {
  let width = mark.width;
  let joint = MIDDLE;
  for (let at = block; at; at = at.getNextBlock() as Block | null) {
    width += at.childlessWidth + ((at.nextConnection as Connection | null)?.getInsertionMarker()?.getHeightWidth().width ?? 0);
    joint = Math.max(joint, at.joint ?? MIDDLE);
  }
  return { width, joint };
}

// Blockly moves the next block down for a drop place; here it moves to the side.
function joinSideBySide(connection: Connection): void {
  connection.tightenEfficiently = () => {
    const target = connection.targetConnection;
    if (!target) return;
    const { x, y } = Blockly.utils.Coordinate.difference(connection.getOffsetInBlock(), target.getOffsetInBlock());
    const mark = connection.getInsertionMarker()?.getHeightWidth().width ?? 0;
    connection.targetBlock()!.translate(x + (connection.getSourceBlock().RTL ? -mark : mark), y);
  };
}

const knob = (x: number, y: number) => `V ${y - 9} C ${x + 12} ${y - 17} ${x + 12} ${y + 17} ${x} ${y + 9} `;
const socket = (x: number, y: number) => `V ${y + 9} C ${x + 12} ${y + 17} ${x + 12} ${y - 17} ${x} ${y - 9} `;

class PictureRenderer extends Blockly.blockRendering.Renderer {
  override render(block: Block): void {
    const { shape, inside } = specOf(block.type);
    const connections = [block.nextConnection, inside && block.getInput("DO")!.connection] as (Connection | null)[];
    for (const connection of connections) if (connection) joinSideBySide(connection);

    const [picture, ...under] = block.inputList.flatMap((input) => (input.isVisible() ? input.fieldRow : [])).filter((field) => field.isVisible());
    const chooses = picture instanceof FieldPicture || picture instanceof FieldMelodyPicture;
    const sizes = under.map((field) => field.getSize());
    const used = sizes.reduce((sum, { width }) => sum + width, GAP * Math.max(0, sizes.length - 1));
    const first = shape === "start";
    const place = inside && (block.getInput("DO")!.connection as Connection);
    const row = place && rowSize(place.targetBlock() as Block | null, place.getInsertionMarker()?.getHeightWidth());

    const front = place ? BEFORE : Math.max(chooses && under.length ? 82 : 68, used + 22);
    const width = place ? front + (row!.width || PLACE) + AFTER : front;
    const joint = place ? row!.joint + ABOVE : MIDDLE;
    const height = joint + MIDDLE;
    const top = height - HEIGHT; // the pictures stay at the height of the other blocks

    // ---- the outline ----
    const left = first ? 30 : 7;
    let path = `M ${left} 0 H ${width - 7} Q ${width} 0 ${width} 7 `;
    if (shape !== "last") path += knob(width, joint);
    path += `V ${height - 7} Q ${width} ${height} ${width - 7} ${height} `;
    if (place) path += `H ${width - AFTER} ${socket(width - AFTER, joint)}V ${ABOVE} H ${front} ${knob(front, joint)}V ${height} `;
    path += `H ${left} Q 0 ${height} 0 ${height - left} `;
    if (!first) path += socket(0, joint);
    path += `V ${left} Q 0 0 ${left} 0 Z`;
    block.pathObject.setPath(path);

    // ---- what is on it ----
    const { RTL } = block;
    const put = (field: Blockly.Field, x: number, y: number) =>
      field.getSvgRoot()!.setAttribute("transform", `translate(${RTL ? -x - field.getSize().width : x} ${y})`);
    const size = picture!.getSize();
    const across = (front - size.width) / 2 + (first && !under.length ? -2 : 3) - (chooses && under.length ? 4 : 0);
    const down = top + (under.length ? (50 - size.height) / 2 + 1 : (HEIGHT - size.height) / 2);
    put(picture!, across, down);
    if (chooses) drawArrow(picture!, (RTL ? across + size.width - front + 12 : front - 12 - across), 13 - down);
    let x = (front - used) / 2 + (first ? 0 : 2);
    under.forEach((field, i) => {
      put(field, x, top + 51 + (19 - sizes[i]!.height) / 2);
      x += sizes[i]!.width + GAP;
    });

    // ---- joints and size ----
    const side = RTL ? -1 : 1;
    (block.previousConnection as Connection | null)?.setOffsetInBlock(0, joint);
    (block.nextConnection as Connection | null)?.setOffsetInBlock(width * side, joint);
    place?.setOffsetInBlock(front * side, joint);
    if (RTL) block.pathObject.flipRTL!();
    block.joint = joint;
    block.height = height;
    block.width = block.childlessWidth = width;
    block.getHeightWidth = () => ({ width: rowSize(block).width, height: Math.max(block.height, (block.getNextBlock() as Block | null)?.getHeightWidth().height ?? 0) });
  }
}

export const PICTURE_RENDERER = "mihawk-picture";
Blockly.blockRendering.register(PICTURE_RENDERER, PictureRenderer);
