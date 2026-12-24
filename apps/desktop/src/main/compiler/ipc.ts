// The screens' way to the compiler files. The app checks them at every start (D-026).
import { app, BrowserWindow, dialog, ipcMain, type OpenDialogOptions } from "electron";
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
  const handle = (channel: string, work: () => CompilerStatus | Promise<CompilerStatus>) =>
    ipcMain.handle(`compiler:${channel}`, async (): Promise<CompilerResult> => {
      try {
        return { ok: true, value: await work() };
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
  ipcMain.handle("compiler:cancel", () => compiler.cancel());
  app.on("before-quit", () => compiler.cancel());
  return compiler;
}
