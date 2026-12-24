// Picture mode with the mouse: a new project, taking blocks, the name's menu, and the change to Block mode.
import assert from "node:assert/strict";

export default async function (openApp) {
  const app = await openApp();
  const { js, click, sees, until, shot, press, where, category, listed, drag } = app;
  await click("+ New project");
  await press(await where(`document.querySelector(".modes button")`));
  await sees("My robot 1");
  const put = async (number, type, x) => {
    await category(number);
    await drag(await listed(`picture_${type}`), { x, y: 330 });
  };
  await put(0, "when_run", 100);
  await put(1, "move_forward", 185);
  await put(5, "repeat", 275);
  await put(1, "turn_right", 350);
  await put(3, "show_face", 440);
  await shot("picture-mode");

  // A number, and a face.
  await press(await where(`document.querySelector(".blocks svg.blocklySvg .picture_move_forward .blocklyFieldRect")`));
  await app.type("7");
  await app.key("Enter");
  await press(await where(`document.querySelector(".blocks svg.blocklySvg .picture_show_face > .blocklyPath")`));
  await until(`document.querySelectorAll(".blocklyDropDownDiv .blocklyMenuItem").length === 10`);
  await shot("faces");
  await press(await where(`document.querySelectorAll(".blocklyDropDownDiv .blocklyMenuItem")[3]`));

  // What the project file has.
  const blocks = async (name) =>
    js(`(async () => {
      await window.projects.flush();
      const { value } = await window.projects.list();
      const { path } = value.find(({ info }) => info.name === ${JSON.stringify(name)});
      const opened = await window.projects.open(path);
      return { path, mode: opened.value.project.info.mode, blocks: JSON.parse(new TextDecoder().decode(opened.value.project.files["blocks.json"])).blocks.blocks };
    })()`);
  const made = await blocks("My robot 1");
  assert.equal(made.mode, "picture");
  assert.equal(made.blocks.length, 1, "all joined");
  const [first] = made.blocks;
  assert.equal(first.type, "picture_when_run");
  assert.equal(first.next.block.fields.CM, 7);
  const loop = first.next.block.next.block;
  assert.equal(loop.type, "picture_repeat");
  assert.equal(loop.inputs.DO.block.type, "picture_turn_right");
  assert.equal(loop.next.block.fields.FACE, "sad");

  // The name's menu (D-029 points 2 and 14).
  await click("My robot 1");
  await sees("Change to Block mode");
  await shot("name-menu");
  await click("Rename");
  await js(`document.querySelector("dialog input").select()`);
  await app.type("Dancer");
  await click("OK");
  await sees("Dancer");
  assert.match(made.path, /My robot 1\.mihawkLab$/);
  await until(`!document.querySelector("dialog[open]")`);
  assert.match((await blocks("Dancer")).path, /Dancer\.mihawkLab$/, "the file gets the name too");
  assert.equal(await js(`document.querySelectorAll(".blocks svg.blocklySvg .picture_show_face").length`), 1, "the blocks stay");

  await click("Dancer");
  await click("Change to Block mode");
  await sees("Are you sure?");
  await shot("are-you-sure");
  await click("Cancel");
  assert.equal((await blocks("Dancer")).mode, "picture");
  await click("Dancer");
  await click("Change to Block mode");
  await click("OK");
  await until(`!!document.querySelector(".cats") && !!document.querySelector(".blocks svg.blocklySvg .show_face")`);
  await shot("changed");
  const changed = await blocks("Dancer");
  assert.equal(changed.mode, "block");
  assert.equal(changed.blocks[0].next.block.inputs.CM.shadow.fields.NUMBER, 7);
  await click("Dancer");
  await sees("Rename");
  assert.ok(!(await js(`document.body.innerText`)).includes("Change to Block mode"));

  // The next project gets the next free name.
  await app.key("Escape");
  await click("Back");
  await sees("Dancer");
  await click("+ New project");
  await press(await where(`document.querySelectorAll(".modes button")[1]`));
  await sees("My robot 1");

  // Copy, rename and delete in the list (D-029 point 17).
  await click("Back");
  await sees("Dancer");
  const names = () => js(`[...document.querySelectorAll(".entry strong")].map((e) => e.innerText)`);
  const more = async (name) => press(await where(`[...document.querySelectorAll(".entry")].find((e) => e.querySelector("strong").innerText === ${JSON.stringify(name)})?.querySelector(".more")`));
  await more("Dancer");
  await sees("Delete");
  await shot("project-menu");
  await click("Copy");
  await sees("Dancer (2)");
  await more("Dancer (2)");
  await click("Rename");
  await js(`document.querySelector("dialog input").select()`);
  await app.type("Singer");
  await click("OK");
  await sees("Singer");
  await more("Dancer");
  await click("Delete");
  await sees("“Dancer” goes to the recycle bin.");
  await shot("delete-project");
  await click("Cancel");
  assert.deepEqual((await names()).sort(), ["Dancer", "My robot 1", "Singer"]);
  await more("Dancer");
  await click("Delete");
  await click("Delete");
  await until(`document.querySelectorAll(".entry").length === 2`);
  assert.deepEqual((await names()).sort(), ["My robot 1", "Singer"]);
  assert.deepEqual(app.errors, []);
  await app.close();
}
