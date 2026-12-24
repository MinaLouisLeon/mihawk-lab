// The phone page builder, "Save to robot", and then the page itself with the hub.
import assert from "node:assert/strict";
import { BrowserWindow } from "electron";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { b, saved } from "../blocks-program.mjs";
import { server } from "../hub-web.mjs";

export default async function (openApp) {
  const app = await openApp({ compiler: false });
  const { hub, js, click, sees, until, shot, where, press, drag, listed, category } = app;
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  await click("Close"); // the compiler files: a phone page doesn't need them
  await click("+ New project");
  await sees("Phone page");
  await shot("new-project");
  await press(await where(`document.querySelectorAll(".modes button")[2]`));
  await sees("Drag onto the phone:");
  await click("Save to robot");
  await sees("Put a button on the phone first.");

  // Drag two buttons on the phone, one over the other: the second goes beside it.
  const at = async (x, y) => {
    const box = await js(`(() => { const { x, y, width, height } = document.querySelector(".phone .screen").getBoundingClientRect(); return { x, y, width, height }; })()`);
    return { x: Math.round(box.x + box.width * x), y: Math.round(box.y + box.height * y) };
  };
  const source = `document.querySelector(".palette button")`;
  await drag(await where(source), await at(0.5, 0.26));
  await until(`document.querySelectorAll(".placed").length === 1`);
  assert.ok(!(await js(`document.body.innerText`)).includes("Put a button on the phone first."));
  await js(`document.querySelector(".words input").select()`);
  await app.type("Forward");
  await drag(await where(source), await at(0.5, 0.27));
  await until(`document.querySelectorAll(".placed").length === 2`);
  await js(`document.querySelector(".words input").select()`);
  await app.type("Dance");
  const apart = await js(`(() => { const [a, b] = [...document.querySelectorAll(".placed")].map((e) => e.getBoundingClientRect()); return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top; })()`);
  assert.ok(apart, "the buttons don't cover each other");
  // Beside the phone nothing changes; and a button moves.
  await drag(await where(source), { x: 900, y: 600 });
  assert.equal(await js(`document.querySelectorAll(".placed").length`), 2);
  const dance = `[...document.querySelectorAll(".placed")].find((e) => e.innerText === "Dance")`;
  await drag(await where(dance), await at(0.5, 0.74));
  assert.equal(await js(`${dance}.style.top`), "69.25%", "the middle at 74%");
  await press(await at(0.5, 0.95));
  await sees("Press a button on the phone to choose what it does.");
  await shot("phone-buttons");

  // What "Forward" does.
  await press(await where(`[...document.querySelectorAll(".placed")].find((e) => e.innerText === "Forward")`));
  await until(`!!document.querySelector(".does .phone_pressed")`);
  const under = async (type) => {
    const box = await js(`(() => { const { left, bottom } = document.querySelector(".does .${type} > .blocklyPath").getBoundingClientRect(); return { x: Math.round(left + 8), y: Math.round(bottom + 14) }; })()`);
    return box;
  };
  await drag(await listed("drive"), await under("phone_pressed"));
  assert.equal(await js(`document.querySelectorAll(".cats button").length`), 8, "no start blocks");
  await category(4);
  await until(`!!document.querySelector(".blocklyFlyout .repeat")`);
  assert.ok(!(await js(`!!document.querySelector(".blocklyFlyout .write")`)), "no Serial Monitor");
  await shot("phone-blocks");
  // "Dance": a note, and a face when it is let go.
  await press(await where(dance));
  await until(`document.querySelector(".words input").value === "Dance" && !!document.querySelector(".does .phone_let_go")`);
  await category(3);
  await drag(await listed("play_note"), await under("phone_pressed"));
  await category(2);
  await drag(await listed("show_face"), await under("phone_let_go"));

  assert.equal(await js(`document.querySelectorAll(".does .phone_pressed .play_note, .does .phone_let_go .show_face").length`), 2);

  // Save.
  await click("Not connected");
  await click("Connect");
  await until(`!document.querySelector("dialog[open]")`);
  await click("Save to robot");
  await sees("Name (up to 24 letters)");
  assert.ok(!(await js(`document.body.innerText`)).includes("Picture on the hub"));
  await click("Save to robot");
  await sees("Saved. Now choose “Phone” on the hub");
  await shot("phone-saved");
  await click("OK");
  assert.deepEqual(JSON.parse(hub.read("slots/01-my-robot-1/info.json")).icon, "remote");
  assert.ok(!hub.has("slots/01-my-robot-1/program.bin"));

  // The page on a phone. The app still has the robot.
  const web = await server(hub);
  const phone = new BrowserWindow({ show: false, width: 390, height: 780, useContentSize: true, webPreferences: { offscreen: true } });
  const errors = [];
  phone.webContents.on("console-message", ({ level, message }) => level === "error" && !message.includes("favicon") && errors.push(message));
  await phone.loadURL(`${web.page}01-my-robot-1/`);
  const see = async (code) => {
    for (let i = 0; i < 200; i++, await pause(50)) if (await phone.webContents.executeJavaScript(code)) return;
    assert.fail(`never on the phone: ${code}\n${await phone.webContents.executeJavaScript("document.body.innerText")}\n${errors.join("\n")}`);
  };
  const words = (text) => see(`document.getElementById("message").innerText === ${JSON.stringify(text)}`);
  const photo = async (name) => {
    if (!process.argv[3]) return;
    await pause(200);
    writeFileSync(join(process.argv[3], `${name}.png`), (await phone.webContents.capturePage()).toPNG());
  };
  await words("Someone else is driving");
  await photo("phone-page-busy");
  await click(await js(`document.querySelector(".pill").innerText.trim()`));
  await click("Disconnect");
  await words("");
  await photo("phone-page");

  hub.sent.length = 0;
  const finger = async (name, type) => {
    const place = await phone.webContents.executeJavaScript(`(() => { const b = [...document.querySelectorAll("button")].find((e) => e.innerText === "${name}").getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; })()`);
    phone.webContents.sendInputEvent({ type, ...place, button: "left", clickCount: 1 });
  };
  const did = async (test) => {
    for (let i = 0; i < 100; i++, await pause(20)) if (hub.sent.some(test)) return;
    assert.fail(JSON.stringify(hub.sent));
  };
  await finger("Forward", "mouseDown");
  await did((m) => m.do === "motor.run" && m.left === 50);
  await photo("phone-page-held");
  assert.ok(!hub.sent.some((m) => m.do === "motor.stop"));
  await finger("Forward", "mouseUp");
  await did((m) => m.do === "motor.stop");
  await finger("Dance", "mouseDown");
  await did((m) => m.do === "sound.note");
  await finger("Dance", "mouseUp");
  await did((m) => m.do === "face.show" && m.face === "happy");
  await did((m) => m.do === "ping");

  // The hub's switch, and a lost network: it connects again by itself.
  await hub.cmd("hub 0");
  await words("Your hub is switched off. Turn it on to use motors, servos and sensors.");
  await hub.cmd("hub 1");
  await words("");
  web.drop();
  await words("The connection was lost. Connecting again…");
  await hub.cmd("phoneDown 0");
  await words("");

  // A page with a sensor, a loop, and a turn that gets stuck.
  const does = (id, name, y, ...blocks) => ({ id, words: name, x: 50, y, blocks: [{ type: "phone_pressed", next: { block: saved([blocks]).blocks.blocks[0] } }, { type: "phone_let_go" }] });
  const near = b("wait_until", { IF: b("less", { A: b("distance", { PORT: "2" }), B: 20 }) });
  await phone.loadURL("about:blank");
  await hub.cmd("phoneDown 0");
  await hub.cmd("mm 900");
  await click("Close"); // the window with "Disconnect"
  await click("Back");
  const buttons = [
    does("b1", "Look", 26, near, b("show_face", { FACE: "angry" })),
    does("b2", "Twice", 50, b("repeat", { TIMES: 2 }, { DO: [b("play_note", { NOTE: "D4", SECONDS: 0.2 })] })),
    does("b3", "Turn", 74, b("turn_right", { DEGREES: 90 }), b("play_note", { NOTE: "E4", SECONDS: 0.2 })),
  ];
  await app.project("Eyes", "phone", { buttons }, "page.json");
  await click("Close"); // the compiler files
  await press(await where(`[...document.querySelectorAll("button.project")].find((e) => e.innerText.includes("Eyes"))`));
  await sees("Press a button on the phone");
  await click("Not connected");
  await click("Connect");
  await until(`!document.querySelector("dialog[open]")`);
  await click("Save to robot");
  await click("Save to robot");
  await sees("Saved. Now choose");
  await click("OK");
  await click(await js(`document.querySelector(".pill").innerText.trim()`));
  await click("Disconnect");
  await phone.loadURL(`${web.page}02-eyes/`);
  await words("");
  hub.sent.length = 0;
  const tap = async (name) => {
    await finger(name, "mouseDown");
    await pause(50);
    await finger(name, "mouseUp");
  };
  await tap("Look");
  await pause(500);
  assert.ok(!hub.sent.some((m) => m.do === "face.show"), "nothing is near yet");
  await hub.cmd("mm 100");
  await did((m) => m.do === "face.show" && m.face === "angry");
  // A tap: these blocks go on to their end, and another tap doesn't start them again.
  await tap("Twice");
  await tap("Twice");
  await pause(1500);
  assert.equal(hub.sent.filter((m) => m.do === "sound.note").length, 2);
  // Held while the robot can't turn; the next block still runs.
  await hub.cmd("stuck 1");
  await finger("Turn", "mouseDown");
  await words("The turn didn't finish. Check that nothing is holding the robot.");
  await did((m) => m.do === "sound.note" && m.note === "E4");
  await finger("Turn", "mouseUp");
  phone.destroy();
  await web.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(app.errors, []);
  await app.close();
}
