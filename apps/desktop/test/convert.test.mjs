// "Change to Block mode": the program must stay the same program (D-029 point 2).
import assert from "node:assert/strict";
import { test } from "node:test";
import { BLOCKS, BLOCK_TYPES, readProgram, toBlockMode, toCpp } from "@mihawk/blocks";

const types = BLOCK_TYPES.filter((type) => BLOCKS[type].modes.includes("picture"));
let ids = 0;
/** One Picture mode block, with this choice where it has one. */
const picture = (type, choice) => {
  const fields = {};
  for (const [name, arg] of Object.entries(BLOCKS[type].args)) {
    if (arg.kind === "choice") fields[name] = choice ?? arg.options[0];
    else if (arg.kind === "number") fields[name] = arg.value + 1;
    else if (arg.kind === "note") fields[name] = "D4";
    else if (arg.kind === "melody") fields[name] = "C4:500 -:200 E4:250";
    else fields[name] = "2";
  }
  const block = { type: `picture_${type}`, id: `${++ids}`, fields };
  if (BLOCKS[type].inside) block.inputs = { DO: { block: { type: "picture_stop_driving", id: `${++ids}` } } };
  return block;
};
const cpp = (blocks) => {
  const program = readProgram(blocks);
  assert.deepEqual(program.problems, []);
  // "not not" is the same as nothing.
  return toCpp(program, { yes: "yes", no: "no" }).replace(/!\(!\((.*)\)\)(?=\) delay)/, "$1").replace(/!\(!(.*)\)(?=\) delay)/, "$1");
};

for (const type of types)
  test(`${type} does the same in Block mode`, () => {
    const { args, shape } = BLOCKS[type];
    const choices = Object.values(args).find(({ kind }) => kind === "choice")?.options ?? [undefined];
    for (const choice of choices) {
      const block = picture(type, choice);
      const top = shape === "start" ? { ...block, next: { block: picture("stop_driving") } } : { ...picture("when_run"), next: { block } };
      const before = { blocks: { languageVersion: 0, blocks: [{ ...top, x: 5, y: 5 }] }, ports: { distance: "3" } };
      const after = toBlockMode(before);
      assert.ok(!JSON.stringify(after).includes("picture_"));
      assert.deepEqual(after.ports, before.ports);
      assert.equal(cpp(after), cpp(before), `${type} ${choice ?? ""}`);
    }
  });
