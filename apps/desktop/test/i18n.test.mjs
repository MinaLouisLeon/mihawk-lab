// The screens' sentences, read the way the window reads them (use-intl).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createTranslator } from "use-intl/core";

const file = (path) => readFileSync(new URL(`../../../packages/i18n/src/${path}`, import.meta.url), "utf8");

const sentences = (object, path = "") =>
  Object.entries(object).flatMap(([key, value]) =>
    typeof value === "string" ? [[`${path}${key}`, value]] : sentences(value, `${path}${key}.`),
  );

test("every sentence comes out as written", () => {
  for (const locale of ["en", "ar"]) {
    const messages = JSON.parse(file(`locales/${locale}.json`));
    const t = createTranslator({ locale, messages, onError: (error) => assert.fail(error.message) });
    for (const [key, sentence] of sentences(messages)) {
      if (key.startsWith("blocks.words.")) continue; // Blockly reads these
      const names = [...sentence.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      const values = Object.fromEntries(names.map((name) => [name, `{${name}}`]));
      assert.equal(t(key, values), sentence, key);
    }
  }
});

test("every language has the same sentences, with the same places in them", () => {
  const places = (locale) => Object.fromEntries(sentences(JSON.parse(file(`locales/${locale}.json`))).map(([key, sentence]) => [key, (sentence.match(/\{\w+\}|%\d/g) ?? []).sort()]));
  assert.deepEqual(places("ar"), places("en"));
});
