// Runs inside Electron: opens the real app with a pretend hub and empty folders, in a window that isn't
// shown, then does what the script says. `electron test/screens/app.mjs <script.mjs> [folder for pictures]`
import { app, ipcMain } from "electron";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { pretendHub } from "../pretend-hub.mjs";

const [script, pictures] = process.argv.slice(2);
const folder = mkdtempSync(join(tmpdir(), "mihawk-screens-"));
app.setPath("userData", join(folder, "data"));
app.setPath("documents", join(folder, "documents"));
mkdirSync(app.getPath("documents"));

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

async function openApp({ lang, compiler = true, ports = ["COM7"], firmware = null, writeFirmware, releases = async () => [], openPage } = {}) {
  const { startApp } = createRequire(import.meta.url)("../../dist/main/app.js");
  const hub = await pretendHub();
  // The hub's clock runs by itself.
  let going = true;
  void (async () => {
    for (; going; await pause(20)) await hub.advance(20).catch(() => {});
  })();
  const win = await startApp({
    hub: { open: hub.open, list: async () => ports.map((path) => ({ path })), pictures: async () => null, firmwareVersion: async () => firmware, writeFirmware },
    trash: async (file) => renameSync(file, join(folder, basename(file))),
    releases,
    openPage,
    hidden: true,
    query: lang && { lang },
  });
  // The real compiler is slow; test/program.test.mjs uses it.
  const compiled = [];
  const compilerIsHere = () => {
    for (const channel of ["compiler:status", "compiler:compile", "compiler:getReady"]) ipcMain.removeHandler(channel);
    ipcMain.handle("compiler:compile", async (_event, cpp) => {
      compiled.push(cpp);
      await pause(400);
      return { ok: true, value: new Uint8Array(60_000).fill(7).with(0, 0xe9) };
    });
    ipcMain.handle("compiler:getReady", () => pause(1500)); // the real one is slower
    ipcMain.handle("compiler:status", () => ({ ok: true, value: { ready: true, folder: "C:\\Mihawk", chosen: false, problems: [] } }));
  };
  if (compiler) compilerIsHere();
  const errors = [];
  win.webContents.on("console-message", ({ level, message }) => level === "error" && errors.push(message));
  await new Promise((done) => win.webContents.once("did-finish-load", done));

  const js = (code) =>
    win.webContents.executeJavaScript(code, true).catch(async (error) => {
      await shot("failed");
      throw new Error(`${code}\n${errors.join("\n")}`, { cause: error });
    });
  /** Waits until the code gives something true. */
  const until = async (code, what = code) => {
    for (let i = 0; i < 200; i++, await pause(50)) {
      const value = await js(code);
      if (value) return value;
    }
    await shot("failed");
    assert.fail(`never: ${what}\n${errors.join("\n")}`);
  };
  /** A real mouse press in the middle of something. `find`: code that gives an element. */
  const where = (find) => until(`(() => { const e = ${find}; if (!e) return; if (e.closest("main.pad")) e.scrollIntoView({ block: "nearest" }); const b = e.getBoundingClientRect(); return b.width && { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; })()`, find);
  const mouse = (type, { x, y }) => win.webContents.sendInputEvent({ type, x, y, button: "left", clickCount: 1 });
  const press = async (place) => {
    mouse("mouseMove", place);
    mouse("mouseDown", place);
    await pause(30);
    mouse("mouseUp", place);
    await pause(120);
  };
  const button = (words) => `[...document.querySelectorAll("dialog[open] button, button")].find((b) => (b.innerText.trim() === ${JSON.stringify(words)} || b.ariaLabel === ${JSON.stringify(words)}) && (!document.querySelector("dialog[open]") || b.closest("dialog[open]")))`;
  const click = async (words) => press(await where(button(words)));
  const drag = async (from, to) => {
    mouse("mouseMove", from);
    mouse("mouseDown", from);
    for (let i = 1; i <= 12; i++) {
      await pause(20);
      win.webContents.sendInputEvent({ type: "mouseMove", x: Math.round(from.x + ((to.x - from.x) * i) / 12), y: Math.round(from.y + ((to.y - from.y) * i) / 12), button: "left", modifiers: ["leftButtonDown"] });
    }
    await pause(80);
    mouse("mouseUp", to);
    await pause(200);
  };
  const type = async (words) => {
    for (const keyCode of words) win.webContents.sendInputEvent({ type: "char", keyCode });
    await pause(80);
  };
  const key = async (keyCode) => {
    for (const kind of ["keyDown", "keyUp"]) win.webContents.sendInputEvent({ type: kind, keyCode });
    await pause(80);
  };
  const shot = async (name) => {
    if (!pictures) return;
    await pause(200);
    mkdirSync(pictures, { recursive: true });
    writeFileSync(join(pictures, `${name}.png`), (await win.webContents.capturePage()).toPNG());
  };
  /** Puts a project in the folder, as if the learner made it before. */
  const project = async (name, mode, blocks, as = "blocks.json") => {
    const code = `(async () => {
      const { value: { path, project } } = await window.projects.create(${JSON.stringify({ name, kit: 1, mode, board: "mihawk-hub" })});
      const file = new TextEncoder().encode(${JSON.stringify(JSON.stringify(blocks))});
      await window.projects.change(path, { ...project, files: { ...project.files, ${JSON.stringify(as)}: file } });
      await window.projects.flush();
      location.reload();
    })()`;
    await js(code).catch(() => {}); // the page goes away
    await sees(name);
  };
  const open = async (name) => {
    await press(await where(`[...document.querySelectorAll("button.project")].find((b) => b.innerText.includes(${JSON.stringify(name)}))`));
    await until(`!!document.querySelector(".blocks .blocklyBlockCanvas .blocklyDraggable")`);
  };
  /** The place of a button in the editor's list of categories, and of a block in the list. */
  const category = async (number) => {
    await press(await where(`document.querySelectorAll(".cats button, .rounds button")[${number}]`));
    await pause(200);
  };
  /** A place on the block itself: a block that goes around others has a hole in its middle. */
  const listed = (type) =>
    until(`(() => {
      const svg = document.querySelector(".blocklyFlyout .blocklyDraggable.${type} > .blocklyPath");
      const box = svg?.getBoundingClientRect();
      const rtl = document.documentElement.dir === "rtl";
      return box && { x: Math.round(rtl ? box.right - 6 : box.x + 6), y: Math.round(box.bottom - 14) };
    })()`);
  const sees = (words) => until(`document.body.innerText.includes(${JSON.stringify(words)})`, `"${words}" on the screen`);
  const close = async () => {
    going = false;
    win.destroy();
    await hub.close();
  };
  return { hub, win, compilerIsHere, compiled, errors, documents: app.getPath("documents"), js, until, where, press, click, project, open, category, listed, drag, type, key, shot, sees, close };
}

app.on("window-all-closed", () => {}); // the script says when it ends
async function main() {
  let code = 0;
  try {
    const { default: run } = await import(pathToFileURL(resolve(script)).href);
    await run(openApp);
  } catch (error) {
    console.error(error);
    code = 1;
  }
  try {
    rmSync(folder, { recursive: true, force: true });
  } catch {} // Windows may still hold a file
  app.exit(code);
}
void main(); // Electron gets ready only after this file, so it can't wait here
