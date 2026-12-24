// The compiler pack (D-026), with a small made-up pack and a file server on this computer only.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { CompilerFiles } from "../dist/main/compiler/compiler.js";
import { defaultRoot, folderProblems } from "../dist/main/compiler/folders.js";
import { builtPack } from "../dist/main/compiler/pack.js";
import { COMPILER_ERRORS } from "../dist/shared/compiler.js";

const platform = `${process.platform}-${process.arch}`;
const exe = process.platform === "win32" ? ".exe" : "";
const tar = process.platform === "win32" ? join(process.env.SystemRoot, "System32", "tar.exe") : "tar";
const temp = mkdtempSync(join(tmpdir(), "mihawk-pack-"));
const name = `mihawk-compiler-1-${platform}.tar.gz`;
let bytes, pinned, web, releases;
let serve; // how the server behaves
const ranges = [];

function makePack(file, stamp = { pack: "1", platform }) {
  const from = mkdtempSync(join(temp, "content-"));
  const put = (path, data) => {
    mkdirSync(dirname(join(from, path)), { recursive: true });
    writeFileSync(join(from, path), data);
  };
  put("pack.json", JSON.stringify(stamp));
  put(`arduino-cli/arduino-cli${exe}`, randomBytes(200_000));
  put(`clangd/clangd_23.1.0/bin/clangd${exe}`, "x");
  put("arduino-data/packages/esp32/hardware/a.txt", "x");
  put("arduino-data/packages/arduino/hardware/a.txt", "x");
  execFileSync(tar, ["-czf", file, "-C", from, "."]);
  const data = readFileSync(file);
  return { data, pin: { sha256: createHash("sha256").update(data).digest("hex"), size: data.length, unpackedSize: 300_000 } };
}

before(async () => {
  ({ data: bytes, pin: pinned } = makePack(join(temp, name)));
  web = createServer((request, response) => {
    assert.equal(request.url, `/compiler-v1/${name}`);
    ranges.push(request.headers.range);
    const from = request.headers.range && serve !== "no-range" ? Number(request.headers.range.match(/\d+/)[0]) : 0;
    response.writeHead(from ? 206 : 200, {
      "content-length": bytes.length - from,
      ...(from && { "content-range": `bytes ${from}-${bytes.length - 1}/${bytes.length}` }),
    });
    if (serve === "cut") response.write(bytes.subarray(from, from + 50_000), () => setTimeout(() => response.destroy(), 30));
    else if (serve === "stall") response.write(bytes.subarray(from, from + 50_000));
    else if (serve === "damaged") response.end(Buffer.from(bytes.subarray(from)).fill(1, 0, 100));
    else response.end(bytes.subarray(from));
  });
  await new Promise((done) => web.listen(0, "127.0.0.1", done));
  releases = `http://127.0.0.1:${web.address().port}`;
});
after(() => {
  web.closeAllConnections();
  web.close();
  rmSync(temp, { recursive: true, force: true });
});

function files(more = {}) {
  const root = mkdtempSync(join(temp, "compiler-"));
  let chosen;
  const progress = [];
  const compiler = new CompilerFiles({
    platform,
    pack: { version: "1", releaseTag: "compiler-v1", files: { [platform]: pinned } },
    releases,
    defaultRoot: root,
    folder: { compilerFolder: () => chosen, setCompilerFolder: (f) => (chosen = f ?? undefined) },
    progress: (p) => progress.push(p),
    ...more,
  });
  serve = undefined;
  ranges.length = 0;
  return { compiler, root, progress, part: join(root, `${name}.part`) };
}
const fails = (promise, code) => assert.rejects(promise, { code });

test("the app's pack is the one in tools/bundle/versions.json", () => {
  const { pack } = JSON.parse(readFileSync(new URL("../../../tools/bundle/versions.json", import.meta.url), "utf8"));
  const built = builtPack();
  assert.deepEqual([built.version, built.releaseTag], [pack.version, pack.releaseTag]);
});

test("missing at start; downloaded, checked, unpacked; then ready", async () => {
  const { compiler, root, progress, part } = files();
  assert.deepEqual([compiler.status().ready, compiler.status().folder], [false, join(root, "1")]);
  const status = await compiler.download();
  assert.equal(status.ready, true);
  assert.ok(!existsSync(part));
  assert.equal(progress.findLast((p) => p.step === "download").fraction, 1);
  rmSync(join(root, "1", "arduino-cli"), { recursive: true });
  assert.equal(compiler.status().ready, false, "not complete");
  assert.equal((await compiler.download()).ready, true);
});

test("an interrupted download goes on where it stopped", async () => {
  const { compiler, part } = files();
  serve = "cut";
  await fails(compiler.download(), "download-failed");
  const have = readFileSync(part).length;
  assert.ok(have > 0 && have < bytes.length);
  serve = undefined;
  assert.equal((await compiler.download()).ready, true);
  assert.equal(ranges.at(-1), `bytes=${have}-`);
});

test("cancelled while downloading; a second start is busy; a server that sends all again", async () => {
  const { compiler, part, progress } = files();
  serve = "stall";
  const first = compiler.download();
  await fails(compiler.download(), "busy");
  for (const end = Date.now() + 3000; !progress.length; ) {
    assert.ok(Date.now() < end);
    await new Promise((done) => setTimeout(done, 5));
  }
  compiler.cancel();
  await fails(first, "cancelled");
  assert.ok(existsSync(part));
  serve = "no-range";
  assert.equal((await compiler.download()).ready, true);
});

test("a damaged download is thrown away", async () => {
  const { compiler, part } = files();
  serve = "damaged";
  await fails(compiler.download(), "bad-pack");
  assert.ok(!existsSync(part));
  assert.equal(compiler.status().ready, false);
});

test("not published, no space, and no server", async () => {
  await fails(files({ pack: { ...builtPack(), files: {} } }).compiler.download(), "pack-not-published");
  const full = files({ freeBytes: async () => 100_000 });
  await fails(full.compiler.download(), "no-space");
  await fails(full.compiler.installFromFile(join(temp, name)), "no-space");
  assert.equal(ranges.length, 0);
  await fails(files({ releases: "http://127.0.0.1:1" }).compiler.download(), "download-failed");
});

test("install from a file: only the pinned one; never over other people's files", async () => {
  const { compiler, root } = files();
  const other = join(temp, "other.tar.gz");
  makePack(other);
  await fails(compiler.installFromFile(other), "bad-pack");
  await fails(compiler.installFromFile(join(temp, "none")), "bad-pack");
  mkdirSync(join(root, "1"));
  writeFileSync(join(root, "1", "homework.txt"), "mine");
  await fails(compiler.installFromFile(join(temp, name)), "folder-not-empty");
  assert.ok(existsSync(join(root, "1", "homework.txt")));
  rmSync(join(root, "1"), { recursive: true });
  assert.equal((await compiler.installFromFile(join(temp, name))).ready, true);
  assert.equal(ranges.length, 0);
});

test("a pack for another computer isn't taken", async () => {
  const wrong = join(temp, "wrong.tar.gz");
  const { pin } = makePack(wrong, { pack: "1", platform: "other" });
  const { compiler, root } = files({ pack: { version: "1", releaseTag: "compiler-v1", files: { [platform]: pin } } });
  await fails(compiler.installFromFile(wrong), "bad-pack");
  assert.ok(!existsSync(join(root, "1")));
});

test("a chosen folder: used every time, and checked", () => {
  const { compiler, root } = files();
  const mine = join(root, "mine");
  assert.deepEqual([compiler.setFolder(mine).folder, compiler.status().chosen], [join(mine, "1"), true]);
  assert.equal(compiler.setFolder(null).folder, join(root, "1"));
  assert.throws(() => compiler.setFolder("relative"), { code: "failed" });
  assert.ok(compiler.setFolder(join(root, "مجلد")).problems.includes("arabic-letters"));
  const check = (folder, more) => folderProblems(folder, { platform: "win32", chosen: true, longest: 224, ...more });
  assert.deepEqual(check(join(root, "x".repeat(60))), ["path-too-long"]);
  assert.deepEqual(check(join(root, "x".repeat(60)), { chosen: false }), []);
  assert.deepEqual(check(root, { longest: 0, canWrite: () => false }), ["needs-admin"]);
  writeFileSync(join(root, "a-file"), "");
  assert.deepEqual(check(join(root, "a-file", "1"), { longest: 0 }), ["failed"]);
  if (process.platform === "win32") assert.deepEqual(check("Q:\\compiler\\1"), ["drive-not-connected"]);
});

test("the default folders, and a sentence for every error", () => {
  assert.equal(defaultRoot("win32", { LOCALAPPDATA: "C:\\Users\\a\\AppData\\Local" }, "C:\\Users\\a"), "C:\\Users\\a\\AppData\\Local\\Mihawk Lab\\compiler");
  assert.equal(defaultRoot("darwin", {}, "/Users/a"), "/Users/a/Library/Application Support/Mihawk Lab/compiler");
  assert.equal(defaultRoot("linux", {}, "/home/a"), "/home/a/.local/share/mihawk-lab/compiler");
  assert.equal(defaultRoot("linux", { XDG_DATA_HOME: "/data" }, "/home/a"), "/data/mihawk-lab/compiler");
  const en = JSON.parse(readFileSync(new URL("../../../packages/i18n/src/locales/en.json", import.meta.url), "utf8"));
  assert.deepEqual([...COMPILER_ERRORS].sort(), Object.keys(en.compiler.errors).sort());
});
