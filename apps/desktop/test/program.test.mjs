// Compiling a learner's program for the hub (src/main/compiler/program.ts).
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { readProgram, toCpp } from "@mihawk/blocks";
import { ProgramCompiler } from "../dist/main/compiler/program.js";
import { b, run as blocks } from "./blocks-program.mjs";

const folders = [];
afterEach(() => folders.splice(0).forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const folder = () => {
  const made = mkdtempSync(join(tmpdir(), "Mihawk Lab "));
  folders.push(made);
  return made;
};
const put = (file, data) => {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, data);
};

function setUp(run) {
  const root = folder();
  const ready = join(root, "app", "ready");
  const library = join(ready, "libraries", "Mihawk");
  put(join(ready, "settings.json"), JSON.stringify({ fqbn: "esp32:esp32:some-board", properties: ["a=1 2", "b=3"] }));
  put(join(library, "library.properties"), "name=Mihawk");
  put(join(library, "src", "Mihawk.h"), "// 1");
  put(join(library, "src", "esp32s3", "libMihawk.a"), "archive");
  const files = join(root, "compiler", "1");
  mkdirSync(files, { recursive: true });
  const work = join(root, "compiler", "work");
  const calls = [];
  const options = {
    files: () => files,
    ready,
    exe: "arduino-cli",
    run: async (exe, args, signal) => {
      calls.push({ exe, args, cpp: readFileSync(join(args.at(-1), "program.ino"), "utf8") });
      assert.ok(!existsSync(join(work, "build", "program.ino.bin")), "an older program is still there");
      await run?.(signal);
      put(join(work, "build", "program.ino.bin"), `built ${calls.at(-1).cpp}`);
    },
  };
  return { options, ready, files, work, calls, library, compiler: new ProgramCompiler(options) };
}
const text = (bytes) => Buffer.from(bytes).toString();
const fails = (promise, code) => assert.rejects(promise, (error) => (assert.equal(error.code, code), true));

test("it compiles with the board and settings of the ready-made library, always in the same folders", async () => {
  const { compiler, calls, files, work } = setUp();
  assert.equal(text(await compiler.compile("one")), "built one");
  assert.equal(text(await compiler.compile("two")), "built two");
  const [first, second] = calls;
  assert.deepEqual(first.args, second.args);
  assert.equal(first.exe, join(files, "arduino-cli", "arduino-cli"));
  // On Windows there is one more setting, for spaces in the path; the real compiler tests it.
  const args = first.args.filter((arg, i, all) => !arg.startsWith("tools.") && !all[i + 1]?.startsWith("tools."));
  assert.deepEqual(args.slice(2), [
    "compile", "--fqbn", "esp32:esp32:some-board", "--libraries", join(work, "libraries"),
    "--build-property", "a=1 2", "--build-property", "b=3", "--build-path", join(work, "build"), join(work, "program"),
  ]);
  assert.ok(readFileSync(first.args[1], "utf8").includes(JSON.stringify(join(files, "arduino-data"))));
});

test("a new app brings its new library", async () => {
  const { compiler, options, work, library } = setUp();
  await compiler.compile("one");
  put(join(library, "src", "Mihawk.h"), "// 2");
  await new ProgramCompiler(options).compile("two");
  assert.equal(readFileSync(join(work, "libraries", "Mihawk", "src", "Mihawk.h"), "utf8"), "// 2");
});

test("cancelling, a second one at the same time, a failure, and missing compiler files", async () => {
  let started;
  const begun = new Promise((done) => (started = done));
  const { compiler, options } = setUp((signal) => new Promise((_done, fail) => (signal.addEventListener("abort", () => fail(signal.reason)), started())));
  const first = compiler.compile("one");
  await begun;
  await fails(compiler.compile("two"), "busy");
  compiler.cancel();
  await fails(first, "cancelled");
  const broken = setUp(async () => {
    throw new Error("error: no");
  });
  await fails(broken.compiler.compile("x"), "failed");
  await fails(new ProgramCompiler({ ...options, files: () => undefined }).compile("x"), "no-files");
});

test("getting ready compiles once in the background; a program waits for it, and can be cancelled", async () => {
  let go;
  const wait = () => new Promise((done) => (go = done));
  const { compiler, options, calls, files, library } = setUp(() => (calls.length === 1 ? wait() : undefined));
  const ready = compiler.getReady("small");
  const again = compiler.getReady("small");
  const cancelled = compiler.compile("one");
  compiler.cancel();
  await fails(cancelled, "cancelled");
  const program = compiler.compile("two");
  while (!go) await new Promise((done) => setTimeout(done, 5));
  assert.equal(calls.length, 1);
  go();
  await Promise.all([ready, again]);
  assert.equal(text(await program), "built two");
  assert.deepEqual(calls.map(({ cpp }) => cpp), ["small", "two"]);
  await compiler.getReady("small"); // done already
  await new ProgramCompiler(options).getReady("small"); // the next start of the app
  assert.equal(calls.length, 2);

  // Again for a new hub library, and for another version of the pack.
  put(join(library, "src", "Mihawk.h"), "// 2");
  await new ProgramCompiler(options).getReady("small");
  assert.equal(calls.length, 3);
  await new ProgramCompiler({ ...options, files: () => join(files, "..", "2") }).getReady("small");
  assert.equal(calls.length, 4);
});

test("getting ready that fails or is stopped says nothing, and is tried at the next start", async () => {
  const { compiler, options, calls } = setUp((signal) => new Promise((_done, fail) => signal.addEventListener("abort", () => fail(signal.reason))));
  const { error } = console;
  console.error = () => {};
  try {
    const ready = compiler.getReady("small");
    while (!calls.length) await new Promise((done) => setTimeout(done, 5));
    compiler.close();
    await ready;
  } finally {
    console.error = error;
  }
  await new ProgramCompiler({ ...options, files: () => undefined }).getReady("small");
  assert.equal(calls.length, 1);
});

// Slow (about a minute): the real compiler. MIHAWK_COMPILE is a folder with the compiler files that the
// test may change, so a copy: arduino-cli writes in it, and the work folder goes next to it.
const files = process.env.MIHAWK_COMPILE;
const sources = process.env.MIHAWK_SOURCES || join(import.meta.dirname, "../../../downloaded-sources");
test("the real compiler makes a program for the hub", { skip: !files && "needs MIHAWK_COMPILE", timeout: 600_000 }, async () => {
  const compiler = new ProgramCompiler({
    files: () => files,
    ready: join(sources, "../firmware/build/ready"),
    exe: process.platform === "win32" ? "arduino-cli.exe" : "arduino-cli",
  });
  const made = [];
  for (const face of ["happy", "sad"]) {
    const from = Date.now();
    const program = await compiler.compile(toCpp(readProgram(blocks(b("show_face", { FACE: face }), b("move_forward", { CM: 30 }))), { yes: "yes", no: "no" }));
    console.log(`${face}: ${program.length} bytes, ${Math.round((Date.now() - from) / 1000)} s`);
    assert.equal(program[0], 0xe9, "an ESP32 image");
    made.push(program);
  }
  assert.notDeepEqual(made[0], made[1]);
});
