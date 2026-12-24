// The compiler files' window, settings, choosing between hubs, warnings, and "Save to robot".
import assert from "node:assert/strict";
import { b, run } from "../blocks-program.mjs";

export default async function (openApp) {
  const written = [];
  let broken = true;
  const writeFirmware = async (port, onProgress) => {
    written.push(port);
    for (let part = 0; part <= 1; part += 0.1) {
      onProgress(part);
      await new Promise((done) => setTimeout(done, 100));
      if (broken && part > 0.4) throw new Error("the cable");
    }
  };
  const app = await openApp({ compiler: false, ports: ["COM7", "COM9"], firmware: "0.0.1", writeFirmware });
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

  // The app has a newer version for the hub (D-029 point 19).
  await sees("There is a newer version for your hub.");
  await shot("hub-update");
  await click("Later");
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
  // "Later" is for as long as the app is open.
  await click("Connect");
  await click("COM7");
  await closed();

  await click("Back");
  await click("Settings");

  // The test drive (D-028 point 5): the hub is still switched off, then it drives.
  await click("Test drive");
  await sees("Mark where its front is.");
  await shot("test-drive");
  await click("Drive");
  await sees("Turn it on to use motors, servos and sensors.");
  await hub.cmd("hub 1");
  await click("Drive");
  await sees("Driving…");
  await click("Stop");
  await sees("Mark where its front is.");
  await click("Drive");
  await sees("How far did it drive?");
  await app.type("3");
  await click("OK");
  await sees("Type a number from 5 to 500.");
  await js(`document.querySelector("dialog input").focus()`);
  await app.type("7,5");
  await shot("test-drive-measure");
  await click("OK");
  await sees("Your robot knows how far it drives.");
  await closed();
  assert.equal(hub.sent.findLast((m) => m.do === "motor.setDistance").cm, 37.5);

  // Restore hub: here it fails first.
  await click("Restore hub");
  await sees("Restoring the hub…");
  await until(`document.querySelector("[role=progressbar]").ariaValueNow > 20`);
  await shot("restoring");
  app.win.close(); // not now: the hub would be half written
  await sees("That didn't work. Try again.");
  await shot("restore-failed");
  broken = false;
  // It isn't connected any more, so the app asks which hub.
  await click("Restore hub");
  await click("COM9");
  await sees("Restoring the hub…");
  await sees("Your hub is ready.");
  await closed();
  await shot("restored");
  assert.deepEqual(written, ["COM7", "COM9"]);

  // The hub and the app don't understand each other: no "Later".
  hub.onReply = (reply) => (reply.protocol ? { ...reply, protocol: "0.9" } : undefined);
  await click(await js(`document.querySelector(".pill").innerText.trim()`));
  await click("Disconnect");
  await click("Connect");
  await click("COM7");
  await sees("The hub needs an update before you can use it with this app.");
  await shot("hub-must-update");
  assert.ok(!(await js(`document.body.innerText.includes("Later")`)));
  hub.onReply = undefined;
  await click("Update hub");
  await sees("Updating the hub…");
  await sees("Your hub is ready.");
  await closed();
  assert.deepEqual(app.errors, []);
  await app.close();
}
