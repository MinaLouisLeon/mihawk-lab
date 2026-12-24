import { app, BrowserWindow, safeStorage } from "electron";
import { hostname } from "node:os";
import path from "node:path";
import { setUpCompiler } from "./compiler/ipc";
import { setUpHub } from "./hub/ipc";
import { setUpProjects } from "./projects/ipc";
import { Settings } from "./settings";

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, "..", "preload", "preload.js"),
    },
  });

  const devServer = process.env.VITE_DEV_SERVER_URL;
  if (devServer) {
    void win.loadURL(devServer);
  } else {
    void win.loadFile(path.join(__dirname, "..", "renderer", "index.html"));
  }
}

app.whenReady().then(() => {
  const settings = new Settings(path.join(app.getPath("userData"), "settings.json"), safeStorage, hostname());
  const hub = setUpHub(settings);
  setUpCompiler(settings);
  setUpProjects();
  let said = false;
  // Say bye to the hub before the app goes.
  app.on("before-quit", (event) => {
    if (said || hub.state().status === "closed") return;
    event.preventDefault();
    said = true;
    void hub.disconnect().finally(() => app.quit());
  });
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
