// Short ways to write saved blocks in a test.
import { BLOCKS } from "@mihawk/blocks";

let ids = 0;
/** b("move_forward", { CM: 30 }), b("repeat", { TIMES: 4 }, { DO: [ … ] }). A value can be another b(). */
export function b(type, values = {}, inside = {}) {
  const block = { type, id: `${type}-${++ids}`, fields: {}, inputs: {} };
  for (const [name, value] of Object.entries(values)) {
    const { kind } = BLOCKS[type].args[name];
    if (value?.type) block.inputs[name] = { block: value };
    else if (kind === "number") block.inputs[name] = { shadow: { type: "number", fields: { NUMBER: value } } };
    else if (kind === "text") block.inputs[name] = { shadow: { type: "text", fields: { TEXT: value } } };
    else if (kind === "variable") block.fields[name] = { id: value };
    else block.fields[name] = value;
  }
  for (const [name, blocks] of Object.entries(inside)) block.inputs[name] = { block: chain(blocks) };
  return block;
}
const chain = ([first, ...rest]) => first && { ...first, next: rest.length ? { block: chain(rest) } : undefined };
/** Each stack starts with its start block. */
export const saved = (stacks, variables = {}) => ({
  blocks: { languageVersion: 0, blocks: stacks.map(chain) },
  variables: Object.entries(variables).map(([id, name]) => ({ id, name })),
});
export const run = (...blocks) => saved([[b("when_run"), ...blocks]]);
