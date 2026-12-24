// The real app in a hidden window, used with the mouse, with the real hub code on this computer.
// Pictures of the screens go to the folder in MIHAWK_PICTURES, if there is one.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { robotProgram } from "./pretend-hub.mjs";

const electron = createRequire(import.meta.url)("electron");
const here = (file) => join(import.meta.dirname, "screens", file);

for (const script of ["picture", "blocks", "run", "windows", "phone", "files", "arabic"])
  test(`the screens: ${script}`, { timeout: 60_000 }, async () => {
    const { MIHAWK_PICTURES: pictures, ELECTRON_RUN_AS_NODE: _, ...env } = process.env;
    const child = spawn(electron, [here("app.mjs"), here(`${script}.mjs`), ...(pictures ? [pictures] : [])], {
      env: { ...env, MIHAWK_ROBOT: robotProgram() },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let said = "";
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (text) => (said += text));
    const code = await new Promise((done) => child.on("exit", done));
    assert.equal(code, 0, said);
  });
