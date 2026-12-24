// The screens' way to the hub. Only what HubApi names, and only from our own window.
import { app, BrowserWindow, ipcMain } from "electron";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { OPEN_MESSAGES, type ProgramToSave, type RadioResult, type Result } from "../../shared/hub";
import { errorCode, HubError } from "./errors";
import { writeFirmware } from "./firmware";
import { Radio, sortHubs } from "./radio";
import { HubSession, type SessionOptions } from "./session";
import type { Settings } from "../settings";
import { listPorts, openUsb } from "./usb";
import { versionIn } from "./version";
import { openWifi } from "./wifi";

// Firmware images ship inside the app (D-026).
const images = () => (app.isPackaged ? path.join(process.resourcesPath, "firmware") : path.join(app.getAppPath(), "..", "..", "firmware", "build", "images"));
const image = (name: string) => path.join(images(), name);

// So does the program that writes them to the hub (D-029 point 9).
function esptool(): string {
  const folder = app.isPackaged
    ? path.join(process.resourcesPath, "esptool")
    : path.join(app.getAppPath(), "..", "..", "downloaded-sources", "esptool", `${process.platform}-${process.arch}`);
  return path.join(folder, process.platform === "win32" ? "esptool.exe" : "esptool");
}

// The hub's words for its screens: en.json and, later, the other languages.
async function languages(): Promise<Record<string, Uint8Array>> {
  const folder = app.isPackaged ? path.join(process.resourcesPath, "lang") : path.join(app.getAppPath(), "..", "..", "firmware", "card", "system", "lang");
  const names = (await readdir(folder).catch(() => [])).filter((name) => name.endsWith(".json"));
  return Object.fromEntries(await Promise.all(names.map(async (name) => [path.basename(name, ".json"), await readFile(path.join(folder, name))] as const)));
}

export function setUpHub(settings: Settings, pretend: Partial<SessionOptions> = {}): HubSession {
  // The radio is in the app's window.
  const radio = new Radio((command) => tell("radio:command", command));
  const session = new HubSession({
    open: openUsb,
    list: listPorts,
    computerName: () => settings.computerName(),
    bluetooth: radio,
    wifi: () => openWifi(),
    keys: settings,
    pictures: () => readFile(image("card-pictures.bin")).catch(() => null),
    languages,
    firmwareVersion: () => readFile(image("hub-version.json"), "utf8").then(versionIn, () => null),
    writeFirmware: (port, onProgress) => writeFirmware({ esptool: esptool(), images: images() }, port, onProgress),
    ...pretend,
  });
  const tell = (channel: string, value: unknown) => {
    for (const window of BrowserWindow.getAllWindows()) window.webContents.send(channel, value);
  };
  session.on("state", (state) => tell("hub:state", state));
  session.on("event", (event) => tell("hub:event", event));
  session.on("text", (text) => tell("hub:text", text));

  // Electron leaves choosing a Bluetooth device to the app.
  let choose: ((id: string) => void) | undefined;
  const chooseHub = (id: string) => {
    choose?.(id);
    choose = undefined;
  };
  app.on("web-contents-created", (_event, contents) =>
    contents.on("select-bluetooth-device", (event, devices, callback) => {
      event.preventDefault();
      choose = callback;
      tell("hub:bluetoothHubs", sortHubs(devices, settings.knownHubs()));
    }),
  );
  ipcMain.on("radio:answer", (_event, id: number, result: RadioResult) => radio.answer(id, result));
  ipcMain.on("radio:data", (_event, bytes: Uint8Array) => radio.received(bytes));
  ipcMain.on("radio:closed", () => radio.lost());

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
  const progress = (fraction: number) => tell("hub:progress", fraction);

  // Only a port that is really there.
  const port = async (wanted: unknown): Promise<string> => {
    if (!(await session.listPorts()).some((p) => p.path === wanted)) throw new HubError("port-failed");
    return text(wanted);
  };
  handle("hub:connect", async (wanted: unknown) => session.connect(await port(wanted)));
  handle("hub:writeFirmware", async (wanted: unknown) => session.writeFirmware(await port(wanted), progress));
  handle("hub:disconnect", () => {
    chooseHub(""); // ends a search
    return session.disconnect();
  });
  handle("hub:connectBluetooth", () => session.connectBluetooth());
  handle("hub:connectWifi", () => session.connectWifi());
  ipcMain.handle("hub:chooseBluetoothHub", (_event, id: unknown) => chooseHub(String(id)));
  ipcMain.handle("hub:computerName", () => settings.computerName());
  handle("hub:setComputerName", (name: unknown) => settings.setComputerName(text(name)));
  ipcMain.handle("hub:state", () => session.state());
  ipcMain.handle("hub:cancelSave", () => session.cancelSave());
  handle("hub:restart", () => session.restart());
  handle("hub:request", (message: unknown, values: object) => session.request(open(message), values));
  handle("hub:perform", (message: unknown, values: object) => session.perform(open(message), values));
  handle("hub:saveProgram", (program: ProgramToSave) => {
    if (program?.program || !program?.web) bytes(program?.program);
    Object.values(program.web ?? {}).forEach(bytes);
    text(program.name);
    text(program.project);
    return session.saveProgram(program, progress);
  });
  handle("hub:listSlots", () => session.listSlots());
  handle("hub:runSlot", (slot: unknown) => session.runSlot(Number(slot)));
  handle("hub:listFiles", (folder: unknown) => session.listFiles(text(folder)));
  handle("hub:readProgram", (folder: unknown) => session.readProgram(text(folder), progress));
  handle("hub:addProgram", (zip: unknown) => session.addProgram(bytes(zip), progress));
  handle("hub:renameSlot", (folder: unknown, name: unknown) => session.renameSlot(text(folder), text(name)));
  handle("hub:readFile", (file: unknown) => session.readFile(text(file), progress));
  handle("hub:writeFile", (file: unknown, data: unknown) => session.writeFile(text(file), bytes(data), progress));
  handle("hub:deleteFile", (file: unknown) => session.deleteFile(text(file)));
  handle("hub:renameFile", (file: unknown, to: unknown) => session.renameFile(text(file), text(to)));
  handle("hub:cardInfo", () => session.cardInfo());
  handle("hub:formatCard", () => session.formatCard());
  return session;
}
