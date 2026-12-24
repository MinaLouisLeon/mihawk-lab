// Updates by manual download (D-025): the app only says that a newer version is on GitHub Releases.
import { app, ipcMain, net, shell } from "electron";
import { newestVersion } from "./hub/version";

const REPOSITORY = "MinaLouisLeon/mihawk-lab";

async function releases(): Promise<unknown> {
  const answer = await net.fetch(`https://api.github.com/repos/${REPOSITORY}/releases?per_page=100`, { signal: AbortSignal.timeout(15_000) });
  return answer.ok ? answer.json() : [];
}

export function setUpNewVersion(list: () => Promise<unknown> = releases, open: (url: string) => Promise<void> = (url) => shell.openExternal(url)): void {
  let found: string | null = null;
  ipcMain.handle("version:newer", async () => (found = newestVersion(await list().catch(() => []), app.getVersion())));
  ipcMain.handle("version:download", () => (found ? open(`https://github.com/${REPOSITORY}/releases/tag/v${found}`) : undefined));
}
