// The screens' sentences, read the way the window reads them (use-intl).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createTranslator } from "use-intl/core";

const file = (path) => readFileSync(new URL(`../../../packages/i18n/src/${path}`, import.meta.url), "utf8");
const en = JSON.parse(file("locales/en.json"));

const sentences = (object, path = "") =>
  Object.entries(object).flatMap(([key, value]) =>
    typeof value === "string" ? [[`${path}${key}`, value]] : sentences(value, `${path}${key}.`),
  );

test("every sentence comes out as written", () => {
  const t = createTranslator({
    locale: "en",
    messages: en,
    onError: (error) => assert.fail(error.message),
  });
  for (const [key, sentence] of sentences(en)) {
    const names = [...sentence.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    const values = Object.fromEntries(names.map((name) => [name, `{${name}}`]));
    assert.equal(t(key, values), sentence, key);
  }
});
