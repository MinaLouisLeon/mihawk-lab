// The compiler files' window, settings, choosing between hubs, warnings, and "Save to robot".
import assert from "node:assert/strict";
import { b, run } from "../blocks-program.mjs";

export default async function (openApp) {
  const app = await openApp({ compiler: false, ports: ["COM7", "COM9"] });
  const { hub, js, click, sees, until, shot } = app;
  const closed = () => until(`!document.querySelector("dialog[open]")`);

  // D-026: it opens at the start, can be closed, and opens again from Settings and "Save to robot".
  await sees("Get the compiler files");
  await shot("compiler-files");
  await click("Close");
  await closed();
  await app.project("Hello", "block", run(b("show_face", { FACE: "happy" })));
  await sees("Get the compiler files"); // the next start
  await click("Close");
  await closed();
  await click("Settings");
  await sees("Compiler files folder");
  await shot("settings");
  await click("Get the compiler files");
  await sees("Install from file");
  await click("Close");
  await closed();
  await click("Back");
  await app.open("Hello");
  await click("Save to robot");
  await sees("Install from file");
  await click("Close");
  await closed();
  await app.compilerIsHere();
  // The first program is compiled in the background, with a small text (D-029 point 22).
  await js(`location.reload()`).catch(() => {});
  await sees("Getting ready…");
  await shot("getting-ready");
  await until(`!document.body.innerText.includes("Getting ready…")`);
  await app.open("Hello");

  // Two hubs: choose one.
  await click("Not connected");
  await click("Connect");
  await sees("COM9");
  await shot("two-hubs");
  await click("COM7");
  await closed();

  // The hub's switch is off.
  await click("Save to robot");
  await sees("Name (up to 24 letters)");
  await shot("save");
  await app.press(await app.where(`document.querySelector('[aria-label="Radar"]')`));
  await click("Save to robot");
  await sees("Making your program…");
  await shot("making");
  await sees("Sending “Hello”");
  await shot("sending");
  await sees("Saved. Press OK on the hub to start it.");
  await shot("saved");
  assert.ok(app.compiled[0].includes("face.show(HAPPY);"), app.compiled[0]);
  assert.equal(hub.read("slots/01-hello/program.bin").length, 60_000);
  const { name: slot, icon } = JSON.parse(hub.read("slots/01-hello/info.json"));
  assert.deepEqual([slot, icon], ["Hello", "radar"]);
  await click("OK");
  await closed();
  await hub.cmd("hub 0");
  await sees("Your hub is switched off.");
  await shot("hub-off");

  // The status opens the window with Disconnect.
  const name = await js(`document.querySelector(".pill").innerText.trim()`);
  await click(name);
  await sees(`Connected to ${name}`);
  await click("Disconnect");
  await sees("Plug the hub into the computer.");
  assert.deepEqual(app.errors, []);
  await app.close();
}
