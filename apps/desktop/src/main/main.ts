import { app, BrowserWindow } from "electron";
import path from "node:path";
import { setUpHub } from "./hub/ipc";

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
  const hub = setUpHub();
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
