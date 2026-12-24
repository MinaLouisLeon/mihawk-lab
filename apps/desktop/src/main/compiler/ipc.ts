// The screens' way to the compiler files. The app checks them at every start (D-026).
import { app, BrowserWindow, dialog, ipcMain, type OpenDialogOptions } from "electron";
import { homedir } from "node:os";
import path from "node:path";
import type { CompilerResult } from "../../shared/compiler";
import type { Settings } from "../settings";
import { compilerErrorCode, CompilerError, CompilerFiles } from "./compiler";
import { defaultRoot } from "./folders";
import { builtPack, RELEASES } from "./pack";
import { ProgramCompiler } from "./program";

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
  // The ready-made hub library ships inside the app (D-026).
  const ready = app.isPackaged ? path.join(process.resourcesPath, "ready") : path.join(app.getAppPath(), "..", "..", "firmware", "build", "ready");
  const programs = new ProgramCompiler({
    files: () => {
      const { ready: complete, folder } = compiler.status();
      return complete ? folder : undefined;
    },
    ready,
    exe: process.platform === "win32" ? "arduino-cli.exe" : "arduino-cli",
  });
  const handle = <T>(channel: string, work: (value: unknown) => T | Promise<T>) =>
    ipcMain.handle(`compiler:${channel}`, async (_event, value: unknown): Promise<CompilerResult<T>> => {
      try {
        return { ok: true, value: await work(value) };
      } catch (error) {
        return { ok: false, error: compilerErrorCode(error) };
      }
    });
  // The computer's own window for choosing a file or folder.
  const choose = async (options: OpenDialogOptions): Promise<string> => {
    const { filePaths } = await dialog.showOpenDialog(BrowserWindow.getAllWindows()[0]!, options);
    if (!filePaths[0]) throw new CompilerError("cancelled");
    return filePaths[0];
  };

  handle("status", () => compiler.status());
  handle("download", () => compiler.download());
  handle("installFromFile", async () => compiler.installFromFile(await choose({ properties: ["openFile"] })));
  handle("chooseFolder", async () => compiler.setFolder(await choose({ properties: ["openDirectory", "createDirectory"] })));
  handle("defaultFolder", () => compiler.setFolder(null));
  handle("compile", (cpp) => {
    if (typeof cpp !== "string") throw new CompilerError("failed");
    return programs.compile(cpp);
  });
  ipcMain.handle("compiler:getReady", (_event, cpp: unknown) => programs.getReady(String(cpp)));
  const cancel = () => {
    compiler.cancel();
    programs.cancel();
  };
  ipcMain.handle("compiler:cancel", cancel);
  app.on("before-quit", () => {
    cancel();
    programs.close();
  });
  return compiler;
}
