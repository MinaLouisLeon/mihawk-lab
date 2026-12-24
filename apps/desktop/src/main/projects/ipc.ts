// The screens' way to the projects.
import { app, BrowserWindow, ipcMain, shell } from "electron";
import path from "node:path";
import type { NewProject, Project, ProjectResult } from "../../shared/project";
import { projectErrorCode, ProjectStore } from "./store";

export function setUpProjects(trash = (file: string) => shell.trashItem(file)): ProjectStore {
  const store = new ProjectStore({
    folder: path.join(app.getPath("documents"), "Mihawk Lab"),
    trash,
    onSaveError: (file, error) => {
      for (const window of BrowserWindow.getAllWindows()) window.webContents.send("projects:saveError", { path: file, error });
    },
  });
  const handle = (channel: string, work: (...values: never[]) => unknown) =>
    ipcMain.handle(`projects:${channel}`, async (_event, ...values): Promise<ProjectResult<unknown>> => {
      try {
        return { ok: true, value: await work(...(values as never[])) };
      } catch (error) {
        return { ok: false, error: projectErrorCode(error) };
      }
    });

  handle("list", () => store.list());
  handle("create", (project: NewProject) => store.create(project));
  handle("open", (file: string) => store.open(file));
  handle("rename", (file: string, name: string) => store.rename(file, name));
  handle("copy", (file: string) => store.copy(file));
  handle("remove", (file: string) => store.remove(file));
  handle("change", (file: string, project: Project) => store.change(file, project));
  handle("flush", () => store.flush());

  // Quitting waits for the last save. If that fails, the app still closes.
  app.on("before-quit", (event) => {
    if (!store.unsaved) return;
    event.preventDefault();
    void store
      .flush()
      .then(() => app.quit())
      .catch(() => app.exit(1));
  });
  return store;
}
