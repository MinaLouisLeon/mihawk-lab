// Run, Stop, Step, the Serial Monitor and the messages about mistakes, in Block mode.
import assert from "node:assert/strict";
import { b, saved } from "../blocks-program.mjs";

export default async function (openApp) {
  const app = await openApp();
  const { hub, js, click, sees, until, shot } = app;
  const start = b("when_run");
  await app.project("Square", "block", saved([[start, b("write", { TEXT: "going" }), b("move_forward", { CM: 30 }), b("write", { TEXT: "there" })]]));
  await app.project("Two sensors", "block", saved([[b("when_run"), b("wait_until", { IF: b("line_seen", { PORT: "2" }) }), b("show_value", { VALUE: "distance", PORT: "2" })]]));

  // Run without a hub asks to connect. One hub on USB: it connects at once.
  await app.open("Square");
  await shot("block-mode");
  await click("Run");
  await sees("Connect to your robot");
  await shot("connect");
  await click("Connect");
  await until(`!document.querySelector("dialog[open]")`);
  await sees("Mihawk-");

  hub.sent.length = 0;
  await click("Run");
  await until(`!!document.querySelector(".blocks .running.move_forward")`);
  await sees("going");
  await shot("running");
  await sees("there");
  await until(`!document.querySelector(".blocks .running")`);
  await sees("Run");
  assert.ok(hub.sent.some((m) => m.do === "motor.drive" && m.cm === 30), JSON.stringify(hub.sent.map((m) => m.do)));

  // Stop in the middle.
  await click("Run");
  await until(`!!document.querySelector(".blocks .running.move_forward")`);
  await click("Stop");
  await until(`!document.querySelector(".blocks .running")`);
  assert.ok(!(await js(`document.querySelector(".monitor pre").innerText`)).includes("there"));

  // Step: one block at a press.
  await click("Step");
  await until(`!!document.querySelector(".blocks .running.write")`);
  assert.equal(await js(`document.querySelectorAll(".blocks .running").length`), 1);
  await shot("step");
  await click("Step");
  await until(`!!document.querySelector(".blocks .running.move_forward")`);
  await click("Stop");
  await sees("Run");

  // Step while it runs is the pause: it stops after the block that runs (D-029 point 18).
  await click("Run");
  await until(`!!document.querySelector(".blocks .running.move_forward")`);
  await click("Step");
  await until(`document.querySelector(".blocks .running")?.classList.contains("write")`);
  await new Promise((done) => setTimeout(done, 600));
  assert.ok(!(await js(`document.querySelector(".monitor pre").innerText`)).includes("there"), "it waits");
  await click("Step");
  await sees("there");
  await until(`!document.querySelector(".blocks .running")`);

  // Two sensors on one port: a sentence and the marked blocks, and nothing runs.
  await click("Back");
  await app.open("Two sensors");
  await click("Run");
  await sees("Port 2 has two different sensors. Change one of the marked blocks.");
  assert.equal(await js(`document.querySelectorAll(".blocks .wrong").length`), 2);
  await shot("two-sensors");

  // The cable goes while the app is open.
  hub.unplug();
  await until(`/connection was lost|Not connected/.test(document.body.innerText)`);
  await shot("unplugged");
  assert.deepEqual(app.errors, []);
  await app.close();
}
