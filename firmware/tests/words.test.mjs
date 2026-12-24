// The hub's English words file for the card, checked against the words in the firmware (D-014 stack 10).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";

test("/system/lang/en.json has every word on the hub's screens, and nothing else", () => {
  const code = readFileSync(resolve(import.meta.dirname, "../libraries/MihawkScreens/src/MihawkTexts.cpp"), "utf8");
  const table = code.slice(code.indexOf("TEXTS[TEXT_COUNT] = {"), code.indexOf("\n};"));
  const words = Object.fromEntries([...table.matchAll(/\{("\w+"), ("[^"\n]*")\}/g)].map(([, key, english]) => [JSON.parse(key), JSON.parse(english)]));
  assert.equal(Object.keys(words).length, table.trim().split("\n").length - 1, "every line was read");
  assert.deepEqual(JSON.parse(readFileSync(resolve(import.meta.dirname, "../card/system/lang/en.json"), "utf8")), words);
});
