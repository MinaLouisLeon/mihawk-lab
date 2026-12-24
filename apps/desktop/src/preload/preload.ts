// `window.hub`. A sandboxed preload can't load our other files, so it imports only types.
import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import type { CompilerApi } from "../shared/compiler";
import type { HubApi, RadioBridge } from "../shared/hub";
import type { ProjectApi } from "../shared/project";
import type { VersionApi } from "../shared/version";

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
  writeFirmware: (path) => call("writeFirmware", path),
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
  readProgram: (folder) => call("readProgram", folder),
  addProgram: (zip) => call("addProgram", zip),
  renameSlot: (folder, name) => call("renameSlot", folder, name),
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

const compiler: CompilerApi = {
  status: () => ipcRenderer.invoke("compiler:status"),
  download: () => ipcRenderer.invoke("compiler:download"),
  installFromFile: () => ipcRenderer.invoke("compiler:installFromFile"),
  cancel: () => ipcRenderer.invoke("compiler:cancel"),
  getReady: (cpp) => ipcRenderer.invoke("compiler:getReady", cpp),
  compile: (cpp) => ipcRenderer.invoke("compiler:compile", cpp),
  chooseFolder: () => ipcRenderer.invoke("compiler:chooseFolder"),
  defaultFolder: () => ipcRenderer.invoke("compiler:defaultFolder"),
  onProgress: (listener) => {
    const pass = (_event: IpcRendererEvent, progress: Parameters<typeof listener>[0]) => listener(progress);
    ipcRenderer.on("compiler:progress", pass);
    return () => void ipcRenderer.removeListener("compiler:progress", pass);
  },
};

const projects: ProjectApi = {
  list: () => ipcRenderer.invoke("projects:list"),
  create: (project) => ipcRenderer.invoke("projects:create", project),
  open: (path) => ipcRenderer.invoke("projects:open", path),
  rename: (path, name) => ipcRenderer.invoke("projects:rename", path, name),
  copy: (path) => ipcRenderer.invoke("projects:copy", path),
  remove: (path) => ipcRenderer.invoke("projects:remove", path),
  change: (path, project) => ipcRenderer.invoke("projects:change", path, project),
  flush: () => ipcRenderer.invoke("projects:flush"),
  onSaveError: (listener) => {
    const pass = (_event: IpcRendererEvent, failed: Parameters<typeof listener>[0]) => listener(failed);
    ipcRenderer.on("projects:saveError", pass);
    return () => void ipcRenderer.removeListener("projects:saveError", pass);
  },
};

const version: VersionApi = {
  newer: () => ipcRenderer.invoke("version:newer"),
  download: () => ipcRenderer.invoke("version:download"),
};

const radio: RadioBridge = {
  onCommand: (listener) => void ipcRenderer.on("radio:command", (_event, command) => listener(command)),
  answer: (id, result) => ipcRenderer.send("radio:answer", id, result),
  data: (bytes) => ipcRenderer.send("radio:data", bytes),
  closed: () => ipcRenderer.send("radio:closed"),
};

contextBridge.exposeInMainWorld("hub", hub);
contextBridge.exposeInMainWorld("compiler", compiler);
contextBridge.exposeInMainWorld("projects", projects);
contextBridge.exposeInMainWorld("version", version);
contextBridge.exposeInMainWorld("radio", radio);
