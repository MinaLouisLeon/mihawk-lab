// The hub's programs and files, and the bar about a newer app.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";

export default async function (openApp) {
  const opened = [];
  const app = await openApp({ releases: async () => [{ tag_name: "compiler-v3" }, { tag_name: "v100.2.0" }, { tag_name: "v100.10.0" }], openPage: async (url) => opened.push(url) });
  const { hub, js, click, press, where, sees, until, shot, type } = app;
  const gone = (words) => until(`!document.body.innerText.includes(${JSON.stringify(words)})`);
  const closed = () => until(`!document.querySelector("dialog[open]")`);
  const row = (name) => `[...document.querySelectorAll(".entry")].find((e) => e.innerText.includes(${JSON.stringify(name)}))`;
  const more = async (name, item) => {
    await press(await where(`${row(name)}.querySelector(".more")`));
    await shot("files-menu");
    await press(await where(`[...document.querySelectorAll("[role=menuitem]")].find((e) => e.innerText === ${JSON.stringify(item)})`));
  };
  const add = (name, data, button = "Add a file") =>
    js(`(() => {
      const files = new DataTransfer();
      files.items.add(new File([Uint8Array.from(atob(${JSON.stringify(data.toString("base64"))}), (c) => c.charCodeAt(0))], ${JSON.stringify(name)}));
      const input = document.querySelector('input[aria-label="${button}"]');
      input.files = files.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);

  // (Here the app has the version of Electron.)
  // A newer app: only a bar, which can be closed (D-029 point 19).
  await sees("There is a new version of the app: 100.10.0.");
  await shot("new-version");
  await click("Download");
  assert.deepEqual(opened, ["https://github.com/MinaLouisLeon/mihawk-lab/releases/tag/v100.10.0"]);
  await click("Close");
  await gone("There is a new version");

  hub.put("slots/01-line/info.json", '{"name":"Line follower","icon":"line","project":"p1"}');
  hub.put("slots/01-line/program.bin", "program");
  hub.put("slots/07-program/info.json", '{"name":"روبوتي","icon":"dance","project":"p2"}');
  hub.put("slots/07-program/program.bin", "program");
  hub.put("notes/hello.txt", "Hello");
  hub.put("system/lang/en.json", "{}");
  await click("Not connected");
  await click("Connect");
  await closed();
  await click(await js(`document.querySelector(".pill").innerText.trim()`));
  await click("Programs and files");
  await sees("Line follower");
  await sees("notes/");
  await shot("files");

  // Programs: another name, and away.
  await more("Line follower", "Rename");
  await js(`document.querySelector("dialog input").select()`);
  await type("Fast");
  await click("OK");
  await sees("Fast");
  assert.deepEqual(JSON.parse(hub.read("slots/01-line/info.json")), { name: "Fast", icon: "line", project: "p1" });
  const saved = () =>
    new Promise((done) =>
      app.win.webContents.session.once("will-download", (_event, item) => {
        const path = join(app.documents, item.getFilename());
        item.setSavePath(path);
        item.once("done", () => done(path));
      }),
    );
  const zip = saved();
  await more("روبوتي", "Download");
  assert.equal(basename(await zip), "روبوتي.zip");
  await closed();
  await more("روبوتي", "Delete");
  await sees("will be deleted from the hub");
  await click("Delete");
  await until(`!${row("روبوتي")}`);
  assert.ok(!hub.has("slots/07-program") && hub.has("slots/01-line/program.bin"));

  // The whole program comes back from its zip, in the first free place.
  await add("other.zip", Buffer.from("not a zip"), "Add a program");
  await sees("This isn't a program from a Mihawk hub");
  await add("robot.zip", readFileSync(await zip), "Add a program");
  await until(`!!${row("روبوتي")}`);
  await closed();
  assert.equal(String(hub.read("slots/02-program/program.bin")), "program");
  assert.equal(JSON.parse(hub.read("slots/02-program/info.json")).project, "p2");

  // The hub's own files, and the folder with the programs, have no menu.
  assert.equal(await js(`["system/", "slots/"].some((name) => ${row("NAME").replace('"NAME"', "name")}.querySelector(".more"))`), false);
  await press(await where(`${row("system/")}.querySelector("button")`));
  await sees("lang/");
  assert.ok(!(await js(`document.body.innerText.includes("Add a file")`)));
  await click("Memory card");

  // Files.
  await press(await where(`${row("notes/")}.querySelector("button")`));
  await sees("hello.txt");
  await add("song.txt", Buffer.from("la la"));
  await until(`!!${row("song.txt")}`);
  await closed();
  assert.equal(String(hub.read("notes/song.txt")), "la la");
  await add("song.txt", Buffer.from("other"));
  await sees("is already there");
  await click("Add a file");
  await closed();
  await until(`!!${row("song.txt")}`);
  assert.equal(String(hub.read("notes/song.txt")), "other");
  await more("song.txt", "Rename");
  await js(`document.querySelector("dialog input").select()`);
  await type("a?b");
  await click("OK");
  await sees("A name can’t have");
  await more("song.txt", "Rename");
  await js(`document.querySelector("dialog input").select()`);
  await type("tune.txt");
  await click("OK");
  await until(`!!${row("tune.txt")}`);
  assert.ok(hub.has("notes/tune.txt") && !hub.has("notes/song.txt"));

  const hello = saved();
  await more("hello.txt", "Download");
  assert.equal(readFileSync(await hello, "utf8"), "Hello");
  await closed();

  // A big file, and Cancel.
  await add("big.bin", randomBytes(400_000));
  await sees("Adding…");
  await until(`document.querySelector("[role=progressbar]")?.ariaValueNow > 10`);
  await shot("files-adding");
  await click("Cancel");
  await closed();
  await until(`!!${row("tune.txt")}`);
  assert.ok(!hub.has("notes/big.bin"));

  await click("Clean the memory card");
  await sees("This deletes everything on the memory card");
  await press(await where(`document.querySelector("dialog[open] .row .btn")`));
  await sees("There are no programs yet.");
  assert.ok(!hub.has("notes") && !hub.has("slots/01-line"));
  await shot("files-clean");

  await click(await js(`document.querySelector(".pill").innerText.trim()`));
  await click("Disconnect");
  await click("Close");
  await sees("The hub isn't connected. Connect again.");
  assert.deepEqual(app.errors, []);
  await app.close();
}
