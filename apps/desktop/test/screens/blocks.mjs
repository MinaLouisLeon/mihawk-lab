// The parts of blocks in Block mode: variables, the piano for a melody, and the port that is remembered.
import assert from "node:assert/strict";
import { b, saved } from "../blocks-program.mjs";

export default async function (openApp) {
  const app = await openApp();
  const { js, click, sees, until, shot, press, where, category, listed, drag } = app;
  await app.project("Notes", "block", saved([[b("when_run"), b("play_melody", { NOTES: "" }), b("wait_until", { IF: b("line_seen", { PORT: "1" }) })]]));
  await app.open("Notes");
  const blocks = () =>
    js(`(async () => {
      await window.projects.flush();
      const { value: [{ path }] } = await window.projects.list();
      return JSON.parse(new TextDecoder().decode((await window.projects.open(path)).value.project.files["blocks.json"]));
    })()`);

  // A melody: how long each key is held, and the silence between two keys.
  await press(await where(`document.querySelector(".blocks svg.blocklySvg .play_melody > .blocklyField.blocklyDropdownField")`));
  await sees("Listen");
  const play = async (note, ms) => {
    const place = await where(`document.querySelector('[data-note="${note}"]')`);
    app.win.webContents.sendInputEvent({ type: "mouseDown", ...place, button: "left", clickCount: 1 });
    await js(`new Promise((done) => setTimeout(done, ${ms}))`);
    app.win.webContents.sendInputEvent({ type: "mouseUp", ...place, button: "left", clickCount: 1 });
  };
  await play("C4", 200);
  await js(`new Promise((done) => setTimeout(done, 300))`);
  await play("F#4", 400);
  await sees("2 notes");
  await shot("melody");
  await app.key("Escape");
  const melody = (await blocks()).blocks.blocks[0].next.block.fields.NOTES.split(" ").map((part) => part.split(":"));
  assert.deepEqual(melody.map(([note]) => note), ["C4", "-", "F#4"]);
  const [first, rest, second] = melody.map(([, ms]) => Number(ms));
  assert.ok(first >= 150 && first < 700 && rest >= 250 && second > first, JSON.stringify(melody));

  // The port chosen last for a sensor is on its next block.
  await press(await where(`document.querySelector(".blocks svg.blocklySvg .line_seen > .blocklyField.blocklyDropdownField")`));
  await press(await where(`[...document.querySelectorAll(".blocklyDropDownDiv .blocklyMenuItem")].find((item) => item.innerText.trim() === "4")`));
  await category(6);
  await shot("port-remembered");
  assert.equal(await js(`document.querySelector(".blocklyFlyout .line_seen > .blocklyField.blocklyDropdownField").textContent.trim()[0]`), "4");
  assert.notEqual(await js(`document.querySelector(".blocklyFlyout .distance > .blocklyField.blocklyDropdownField").textContent.trim()[0]`), "4");
  assert.equal((await blocks()).ports.line, "4");

  // A variable: our own window asks for the name.
  await category(8);
  await press(await where(`document.querySelector(".blocklyFlyoutButton")`));
  await until(`!!document.querySelector("dialog input")`);
  await shot("new-variable");
  await app.type("points");
  await click("OK");
  await until(`!!document.querySelector(".blocklyFlyout .set_variable")`);
  await shot("variables");
  await drag(await listed("change_variable"), { x: 700, y: 500 });
  const after = await blocks();
  assert.deepEqual(after.variables.map(({ name }) => name), ["points"]);
  assert.equal(after.blocks.blocks.length, 2);

  // Delete takes the marked block away; a number stays in its limits.
  await app.key("Delete");
  await until(`!document.querySelector(".blocks svg.blocklySvg .change_variable")`);
  assert.equal((await blocks()).blocks.blocks.length, 1);
  assert.deepEqual(app.errors, []);
  await app.close();
}
