// Changes a Picture mode program to Block mode. There is no way back (D-029 point 2).
import { BLOCKS, NEAR_CM, WHEELS, type BlockType } from "./spec.js";
import { PICTURE, type SavedBlock, type SavedBlocks } from "./program.js";

const number = (value: unknown) => ({ shadow: { type: "number", fields: { NUMBER: Number(value) } } });

function convert(saved: SavedBlock): SavedBlock {
  const type = saved.type.replace(PICTURE, "") as BlockType;
  const { fields = {}, inputs = {}, next, extraState: _, ...rest } = saved;
  const made: SavedBlock = { ...rest, type, fields: { ...fields }, inputs: {} };
  for (const [name, { block }] of Object.entries(inputs)) if (block) made.inputs![name] = { block: convert(block) };
  if (next?.block) made.next = { block: convert(next.block) };

  if (type === "drive_way") {
    // Picture mode's four ways of driving are two wheels here.
    const [left, right] = WHEELS[fields.WAY as keyof typeof WHEELS];
    return { ...made, type: "drive", fields: {}, inputs: { LEFT: number(left), RIGHT: number(right) } };
  }
  if (type === "wait_until_sees") {
    const sees = String(fields.SEES);
    const seen: SavedBlock = sees.endsWith("near")
      ? { type: "less", inputs: { A: { ...number(0), block: { type: "distance", fields: { PORT: fields.PORT } } }, B: number(NEAR_CM) } }
      : { type: "line_seen", fields: { PORT: fields.PORT } };
    const IF = { block: sees.startsWith("no") ? { type: "not", inputs: { A: { block: seen } } } : seen };
    return { ...made, type: "wait_until", fields: {}, inputs: { IF } };
  }
  for (const [name, arg] of Object.entries(BLOCKS[type].args)) {
    if (arg.kind !== "number") continue;
    made.inputs![name] = number(fields[name] ?? arg.value);
    delete made.fields![name];
  }
  return made;
}

export function toBlockMode<T extends SavedBlocks>(saved: T): T {
  const tops = saved.blocks?.blocks ?? [];
  return { ...saved, blocks: { ...saved.blocks, blocks: tops.map(convert) } };
}
