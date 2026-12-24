// The screens' way to the compiler files. The app checks them at every start (D-026).
import { app, BrowserWindow, ipcMain } from "electron";
import { homedir } from "node:os";
import type { CompilerResult, CompilerStatus } from "../../shared/compiler";
import type { Settings } from "../settings";
import { compilerErrorCode, CompilerError, CompilerFiles } from "./compiler";
import { defaultRoot } from "./folders";
import { builtPack, RELEASES } from "./pack";

export function setUpCompiler(settings: Settings): CompilerFiles {
  const compiler = new CompilerFiles({
    platform: `${process.platform}-${process.arch}`,
    pack: builtPack(),
    releases: RELEASES,
    defaultRoot: defaultRoot(process.platform, process.env, homedir()),
    folder: settings,
    progress: (progress) => {
      for (const window of BrowserWindow.getAllWindows()) window.webContents.send("compiler:progress", progress);
    },
  });
  const handle = (channel: string, work: (value: unknown) => CompilerStatus | Promise<CompilerStatus>) =>
    ipcMain.handle(`compiler:${channel}`, async (_event, value: unknown): Promise<CompilerResult> => {
      try {
        return { ok: true, value: await work(value) };
      } catch (error) {
        return { ok: false, error: compilerErrorCode(error) };
      }
    });
  const text = (value: unknown): string => {
    if (typeof value !== "string") throw new CompilerError("failed");
    return value;
  };

  handle("status", () => compiler.status());
  handle("download", () => compiler.download());
  handle("installFromFile", (file) => compiler.installFromFile(text(file)));
  handle("setFolder", (folder) => compiler.setFolder(folder === null ? null : text(folder)));
  ipcMain.handle("compiler:cancel", () => compiler.cancel());
  app.on("before-quit", () => compiler.cancel());
  return compiler;
}
