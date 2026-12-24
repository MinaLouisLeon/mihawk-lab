// The Arabic draft: the screens mirror (D-016).
import assert from "node:assert/strict";
import { b, saved } from "../blocks-program.mjs";

export default async function (openApp) {
  const app = await openApp({ lang: "ar" });
  const { js, shot, press, where, until, category } = app;
  assert.equal(await js(`document.documentElement.dir`), "rtl");
  await app.project("روبوتي", "block", saved([[b("when_run"), b("repeat", { TIMES: 4 }, { DO: [b("move_forward", { CM: 30 }), b("show_face", { FACE: "happy" })] })]]));
  assert.ok(await js(`document.fonts.check("800 14px Cairo", "ر") && [...document.fonts].some((f) => /Cairo/.test(f.family) && f.status === "loaded")`), "Cairo");
  await shot("arabic-home");
  await app.open("روبوتي");
  await category(3);
  await shot("arabic-block-mode");
  const side = await js(`(() => { const list = document.querySelector(".blocklyFlyout").getBoundingClientRect(); return innerWidth - list.right; })()`);
  assert.ok(side < 100, "the list is on the right");
  await press(await where(`document.querySelector("header .btn")`));
  await press(await where(`document.querySelector(".head .btn")`));
  await press(await where(`document.querySelector(".modes button")`));
  await until(`!!document.querySelector(".rounds")`);
  await category(0);
  await app.drag(await app.listed("picture_when_run"), { x: 1180, y: 330 });
  await category(1);
  await app.drag(await app.listed("picture_move_forward"), { x: 1095, y: 330 });
  await category(5);
  await app.drag(await app.listed("picture_repeat"), { x: 1005, y: 330 });
  await category(1);
  await app.drag(await app.listed("picture_turn_right"), { x: 930, y: 330 });
  await shot("arabic-picture-mode");
  const joined = await js(`document.querySelectorAll(".blocks svg.blocklySvg > g > .blocklyBlockCanvas > .blocklyDraggable").length`);
  assert.equal(joined, 1, "the blocks joined, from right to left");
  assert.deepEqual(app.errors, []);
  await app.close();
}
