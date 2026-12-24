// The screens' way to the hub. Only what HubApi names, and only from our own window.
import { app, BrowserWindow, ipcMain } from "electron";
import { readFile } from "node:fs/promises";
import { hostname } from "node:os";
import path from "node:path";
import { OPEN_MESSAGES, type ProgramToSave, type Result } from "../../shared/hub";
import { errorCode, HubError } from "./errors";
import { HubSession } from "./session";
import { listPorts, openUsb } from "./usb";
import { versionIn } from "./version";

// Firmware images ship inside the app (D-026).
function image(name: string): string {
  const images = app.isPackaged ? path.join(process.resourcesPath, "firmware") : path.join(app.getAppPath(), "..", "..", "firmware", "build", "images");
  return path.join(images, name);
}

export function setUpHub(): HubSession {
  const session = new HubSession({
    open: openUsb,
    list: listPorts,
    computerName: hostname(),
    pictures: () => readFile(image("card-pictures.bin")).catch(() => null),
    firmwareVersion: () => readFile(image("hub-version.json"), "utf8").then(versionIn, () => null),
  });
  const tell = (channel: string, value: unknown) => {
    for (const window of BrowserWindow.getAllWindows()) window.webContents.send(channel, value);
  };
  session.on("state", (state) => tell("hub:state", state));
  session.on("event", (event) => tell("hub:event", event));
  session.on("text", (text) => tell("hub:text", text));

  const handle = (channel: string, work: (...args: never[]) => unknown) =>
    ipcMain.handle(channel, async (event, ...args): Promise<Result<unknown>> => {
      try {
        if (!BrowserWindow.fromWebContents(event.sender)) throw new HubError("failed");
        return { ok: true, value: await work(...(args as never[])) };
      } catch (error) {
        return { ok: false, error: errorCode(error) };
      }
    });

  const text = (value: unknown): string => {
    if (typeof value !== "string") throw new HubError("bad-value");
    return value;
  };
  const bytes = (value: unknown): Uint8Array => {
    if (!(value instanceof Uint8Array)) throw new HubError("bad-value");
    return value;
  };
  const open = (message: unknown): string => {
    if (!(OPEN_MESSAGES as readonly unknown[]).includes(message)) throw new HubError("unknown");
    return message as string;
  };

  handle("hub:listPorts", () => session.listPorts());
  handle("hub:connect", async (wanted: unknown) => {
    // Only a port that is really there.
    if (!(await session.listPorts()).some((p) => p.path === wanted)) throw new HubError("port-failed");
    return session.connect(text(wanted));
  });
  handle("hub:disconnect", () => session.disconnect());
  ipcMain.handle("hub:state", () => session.state());
  ipcMain.handle("hub:cancelSave", () => session.cancelSave());
  handle("hub:restart", () => session.restart());
  handle("hub:request", (message: unknown, values: object) => session.request(open(message), values));
  handle("hub:perform", (message: unknown, values: object) => session.perform(open(message), values));
  handle("hub:saveProgram", (program: ProgramToSave) => {
    bytes(program?.program);
    text(program.name);
    text(program.project);
    return session.saveProgram(program, (fraction) => tell("hub:progress", fraction));
  });
  handle("hub:listSlots", () => session.listSlots());
  handle("hub:runSlot", (slot: unknown) => session.runSlot(Number(slot)));
  handle("hub:listFiles", (folder: unknown) => session.listFiles(text(folder)));
  handle("hub:readFile", (file: unknown) => session.readFile(text(file)));
  handle("hub:writeFile", (file: unknown, data: unknown) => session.writeFile(text(file), bytes(data)));
  handle("hub:deleteFile", (file: unknown) => session.deleteFile(text(file)));
  handle("hub:renameFile", (file: unknown, to: unknown) => session.renameFile(text(file), text(to)));
  handle("hub:cardInfo", () => session.cardInfo());
  handle("hub:formatCard", () => session.formatCard());
  return session;
}
