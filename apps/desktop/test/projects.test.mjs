// Project files (D-029 points 2, 7, 8 and 13), in temporary folders only.
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { after, test } from "node:test";
import { strToU8, zipSync } from "fflate";
import { pack, unpack } from "../dist/main/projects/format.js";
import { fileName, ProjectStore } from "../dist/main/projects/store.js";
import { PROJECT_ENDING, PROJECT_ERRORS } from "../dist/shared/project.js";

const temp = mkdtempSync(join(tmpdir(), "mihawk-projects-"));
after(() => rmSync(temp, { recursive: true, force: true }));
const make = (more = {}) => {
  const folder = join(mkdtempSync(join(temp, "docs-")), "Mihawk Lab");
  return { folder, store: new ProjectStore({ folder, delayMs: 20, longestMs: 100, ...more }) };
};
const NEW = { name: "Line follower", kit: 1, mode: "block", board: "test-board" };
const INFO = { format: 1, id: "x", ...NEW };
const bytes = (text) => Buffer.from(text);
const changed = (project, files, info = {}) => ({ info: { ...project.info, ...info }, files });
const fails = (promise, code) => assert.rejects(promise, { code });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const onDisk = (file) => unpack(readFileSync(file));

test("a new project is a zip with project.json, named .mihawkLab", async () => {
  assert.equal(PROJECT_ENDING, ".mihawkLab");
  const { folder, store } = make();
  const { path, project } = await store.create(NEW);
  assert.equal(path, join(folder, "Line follower.mihawkLab"));
  assert.deepEqual(onDisk(path), { info: project.info, files: {} });
  assert.match(project.info.id, /^[0-9a-f-]{36}$/);
  assert.equal(readFileSync(path).subarray(0, 2).toString(), "PK");
  await fails(store.create({ ...NEW, name: "  " }), "no-name");
});

test("names in any language; two projects with one name; names a computer can't take", async () => {
  const { store } = make();
  const arabic = "سيارة السباق";
  const first = await store.create({ ...NEW, name: arabic });
  const second = await store.create({ ...NEW, name: arabic });
  assert.deepEqual([basename(first.path), basename(second.path)], [`${arabic}.mihawkLab`, `${arabic} (2).mihawkLab`]);
  assert.equal(onDisk(first.path).info.name, arabic);
  assert.equal(fileName('a/b: c?*"'), "a b c");
  assert.equal(fileName(".."), "project");
  assert.equal(fileName("CON"), "_CON");
  assert.ok(Buffer.byteLength(fileName("س".repeat(500))) <= 150);
  await store.create({ ...NEW, name: "س".repeat(500) });
});

test("files inside are kept as they are, also with Arabic paths", () => {
  const files = { "web/index.html": bytes("<p>"), "images/صورة.png": bytes("x"), "something-new.bin": bytes("y") };
  const back = unpack(pack({ info: { ...INFO, more: 1 }, files }));
  assert.deepEqual(back.info, { ...INFO, more: 1 });
  assert.deepEqual(Object.keys(back.files).sort(), Object.keys(files).sort());
  assert.equal(Buffer.from(back.files["images/صورة.png"]).toString(), "x");
  assert.throws(() => pack({ info: INFO, files: { "../up": bytes("x") } }), { code: "failed" });
});

test("damaged files and files from a newer app", async () => {
  const good = Buffer.from(pack({ info: INFO, files: { "web/index.html": bytes("a".repeat(2000)) } }));
  const stored = Buffer.from(zipSync({ "project.json": strToU8(JSON.stringify(INFO)) }, { level: 0 }));
  stored[stored.indexOf("Line follower")] ^= 1; // still valid JSON, but not what was written
  const zip = (files) => zipSync(Object.fromEntries(Object.entries(files).map(([n, t]) => [n, strToU8(t)])));
  const damaged = [
    Buffer.alloc(0),
    bytes("not a zip at all, only some words"),
    good.subarray(0, good.length - 10),
    good.subarray(50),
    stored,
    zip({ "other.txt": "x" }),
    zip({ "project.json": "{" }),
    zip({ "project.json": "null" }),
    zip({ "project.json": JSON.stringify({ ...INFO, mode: "other" }) }),
    zip({ "project.json": JSON.stringify(INFO), "../up": "x" }),
  ];
  for (const data of damaged) assert.throws(() => unpack(data), { code: "project-damaged" });
  const newer = zip({ "project.json": JSON.stringify({ format: 2, anything: true }) });
  assert.throws(() => unpack(newer), { code: "project-newer" });

  const { folder, store } = make();
  await store.create(NEW);
  writeFileSync(join(folder, "broken.MIHAWKLAB"), "x");
  writeFileSync(join(folder, "newer.mihawklab"), newer);
  writeFileSync(join(folder, "notes.txt"), "x");
  const list = await store.list();
  assert.deepEqual(
    list.map((e) => [basename(e.path), e.error ?? e.info.name]).sort(),
    [["Line follower.mihawkLab", "Line follower"], ["broken.MIHAWKLAB", "project-damaged"], ["newer.mihawklab", "project-newer"]],
  );
  await fails(store.open(join(folder, "broken.MIHAWKLAB")), "project-damaged");
  assert.equal(readFileSync(join(folder, "broken.MIHAWKLAB")).toString(), "x");
});

test("any upper or lower case in the ending; only files in the projects folder", async () => {
  const { folder, store } = make();
  await store.create(NEW);
  const upper = join(folder, "Upper.MIHAWKLAB");
  writeFileSync(upper, pack({ info: INFO, files: {} }));
  assert.equal((await store.open(upper)).project.info.id, "x");
  await fails(store.open(join(folder, "..", "elsewhere.mihawkLab")), "project-not-found");
  await fails(store.open(join(folder, "a.mihawk")), "project-not-found");
  await fails(store.open(join(folder, "gone.mihawkLab")), "project-not-found");
});

test("changes are saved by themselves, a moment later, and not only when typing stops", async () => {
  const { store } = make();
  const { path, project } = await store.create(NEW);
  store.change(path, changed(project, { "a": bytes("1") }));
  assert.deepEqual(onDisk(path).files, {});
  // A busy computer may take longer than the delay.
  for (const end = Date.now() + 3000; store.unsaved; await sleep(10)) assert.ok(Date.now() < end, "not saved");
  assert.equal(Buffer.from(onDisk(path).files.a).toString(), "1");
  // A change every 10 ms never leaves 20 ms of quiet.
  const end = Date.now() + 400;
  let n = 0;
  while (Date.now() < end) {
    store.change(path, changed(project, { a: bytes(String(++n)) }));
    await sleep(10);
  }
  assert.notEqual(Buffer.from(onDisk(path).files.a).toString(), "1");
  await store.flush();
  assert.equal(Buffer.from(onDisk(path).files.a).toString(), String(n));
  assert.equal(Buffer.from((await store.open(path)).project.files.a).toString(), String(n));
});

test("Picture can become Block, not back; another project's ID is refused", async () => {
  const { store } = make();
  const { path, project } = await store.create({ ...NEW, mode: "picture" });
  store.change(path, changed(project, {}, { mode: "block" }));
  assert.throws(() => store.change(path, changed(project, {}, { mode: "picture" })), { code: "picture-mode" });
  assert.throws(() => store.change(path, changed(project, {}, { id: "other" })), { code: "failed" });
  assert.throws(() => store.change(path, changed(project, {}, { name: "", mode: "block" })), { code: "no-name" });
  await store.flush();
  assert.equal(onDisk(path).info.mode, "block");
});

test("a save that stops halfway keeps the old file, and is tried again", async () => {
  let failure;
  const errors = [];
  const { folder, store } = make({
    onSaveError: (path, error) => errors.push(error),
    write: async (file, data) => {
      writeFileSync(file, failure ? data.subarray(0, 30) : data);
      if (failure) throw Object.assign(new Error("stopped"), { code: failure });
    },
  });
  const { path, project } = await store.create(NEW);
  const before = readFileSync(path);
  for (const [code, shown] of [["ENOSPC", "no-space"], ["EIO", "save-failed"]]) {
    failure = code;
    store.change(path, changed(project, { a: bytes("new") }));
    await fails(store.flush(), shown);
    assert.equal(errors.at(-1), shown);
    assert.deepEqual(readFileSync(path), before);
    assert.deepEqual(readdirSync(folder), [basename(path)], "no half files stay");
    assert.ok(store.unsaved);
  }
  failure = undefined;
  await store.flush();
  assert.equal(Buffer.from(onDisk(path).files.a).toString(), "new");
});

test("a sentence for every error", () => {
  const en = JSON.parse(readFileSync(new URL("../../../packages/i18n/src/locales/en.json", import.meta.url), "utf8"));
  assert.deepEqual([...PROJECT_ERRORS].sort(), Object.keys(en.projects.errors).sort());
});
