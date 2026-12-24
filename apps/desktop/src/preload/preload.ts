// `window.hub`. A sandboxed preload can't load our other files, so it imports only types.
import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import type { HubApi, RadioBridge } from "../shared/hub";

const call = (channel: string, ...args: unknown[]) => ipcRenderer.invoke(`hub:${channel}`, ...args);

function on<T>(channel: string) {
  return (listener: (value: T) => void) => {
    const pass = (_event: IpcRendererEvent, value: T) => listener(value);
    ipcRenderer.on(`hub:${channel}`, pass);
    return () => void ipcRenderer.removeListener(`hub:${channel}`, pass);
  };
}

const hub: HubApi = {
  listPorts: () => call("listPorts"),
  connect: (path) => call("connect", path),
  connectBluetooth: () => call("connectBluetooth"),
  chooseBluetoothHub: (id) => call("chooseBluetoothHub", id),
  onBluetoothHubs: on("bluetoothHubs"),
  connectWifi: () => call("connectWifi"),
  computerName: () => call("computerName"),
  setComputerName: (name) => call("setComputerName", name),
  disconnect: () => call("disconnect"),
  state: () => call("state"),
  restart: () => call("restart"),
  request: (message, values) => call("request", message, values),
  perform: (message, values) => call("perform", message, values),
  saveProgram: (program) => call("saveProgram", program),
  cancelSave: () => call("cancelSave"),
  listSlots: () => call("listSlots"),
  runSlot: (slot) => call("runSlot", slot),
  listFiles: (path) => call("listFiles", path),
  readFile: (path) => call("readFile", path),
  writeFile: (path, data) => call("writeFile", path, data),
  deleteFile: (path) => call("deleteFile", path),
  renameFile: (path, to) => call("renameFile", path, to),
  cardInfo: () => call("cardInfo"),
  formatCard: () => call("formatCard"),
  onState: on("state"),
  onEvent: on("event"),
  onText: on("text"),
  onProgress: on("progress"),
};

const radio: RadioBridge = {
  onCommand: (listener) => void ipcRenderer.on("radio:command", (_event, command) => listener(command)),
  answer: (id, result) => ipcRenderer.send("radio:answer", id, result),
  data: (bytes) => ipcRenderer.send("radio:data", bytes),
  closed: () => ipcRenderer.send("radio:closed"),
};

contextBridge.exposeInMainWorld("hub", hub);
contextBridge.exposeInMainWorld("radio", radio);
