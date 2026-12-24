import { app, BrowserWindow, Menu, safeStorage } from "electron";
import { hostname } from "node:os";
import path from "node:path";
import { setUpCompiler } from "./compiler/ipc";
import { setUpHub } from "./hub/ipc";
import type { HubSession, SessionOptions } from "./hub/session";
import { setUpNewVersion } from "./new-version";
import { setUpProjects } from "./projects/ipc";
import { Settings } from "./settings";

interface Pretend {
  hub?: Partial<SessionOptions>;
  /** Instead of GitHub Releases, and of the browser. */
  releases?: () => Promise<unknown>;
  openPage?: (url: string) => Promise<void>;
  /** Instead of the recycle bin. */
  trash?: (file: string) => Promise<void>;
  /** Draws the window without showing it. */
  hidden?: boolean;
  query?: Record<string, string>;
}

function createWindow({ query, hidden }: Pretend, hub: HubSession): BrowserWindow {
  const win = new BrowserWindow({
    show: !hidden,
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      offscreen: hidden,
      preload: path.join(__dirname, "..", "preload", "preload.js"),
    },
  });

  // Not while the hub's firmware is being written: the hub couldn't start.
  win.on("close", (event) => hub.writing && event.preventDefault());

  const devServer = process.env.VITE_DEV_SERVER_URL;
  if (devServer) {
    void win.loadURL(devServer);
  } else {
    void win.loadFile(path.join(__dirname, "..", "renderer", "index.html"), query && { query });
  }
  return win;
}

/** The tests give a pretend hub and a hidden window. `query`: what the window's page gets, its language. */
export async function startApp(pretend: Pretend = {}): Promise<BrowserWindow> {
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
  await app.whenReady();
  if (process.platform !== "darwin") Menu.setApplicationMenu(null); // only our own buttons
  const settings = new Settings(path.join(app.getPath("userData"), "settings.json"), safeStorage, hostname());
  const hub = setUpHub(settings, pretend.hub);
  setUpCompiler(settings);
  setUpProjects(pretend.trash);
  setUpNewVersion(pretend.releases, pretend.openPage);
  let said = false;
  // Say bye to the hub before the app goes.
  app.on("before-quit", (event) => {
    if (said || (hub.state().status === "closed" && !hub.writing)) return;
    event.preventDefault();
    said = true;
    void hub.disconnect().finally(() => app.quit());
  });
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(pretend, hub);
  });
  return createWindow(pretend, hub);
}
