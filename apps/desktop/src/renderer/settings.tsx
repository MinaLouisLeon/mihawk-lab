import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import type { CompilerResult, CompilerStatus } from "../shared/compiler";
import { Back, Banners, Button, Status, Trouble } from "./parts";
import { connected, getReady, say, show, useApp } from "./store";

export function Settings() {
  const t = useTranslations();
  const { hub, dialog } = useApp();
  const [name, setName] = useState("");
  const [compiler, setCompiler] = useState<CompilerStatus>();
  const [password, setPassword] = useState<string>();
  useEffect(() => void window.hub.computerName().then(setName), []);
  // Again when a window closes: the files may be there now.
  useEffect(() => void window.compiler.status().then((status) => status.ok && setCompiler(status.value)), [dialog]);

  const folder = async (job: () => Promise<CompilerResult>) => {
    const status = await job();
    if (status.ok) {
      setCompiler(status.value);
      if (status.value.ready) void getReady();
    } else if (status.error !== "cancelled") say(`compiler.errors.${status.error}`);
  };
  const saveName = async () => {
    await window.hub.setComputerName(name);
    setName(await window.hub.computerName()); // empty: the computer's own name again
  };
  const newPassword = async () => {
    const made = await window.hub.request("wifi.newPassword");
    if (made.ok) setPassword(String(made.value.password));
    else say(`hub.errors.${made.error}`);
  };
  return (
    <>
      <header className="bar">
        <Back go={() => useApp.setState({ screen: "home", notice: undefined })} />
        <h1>{t("settings.title")}</h1>
        <Status />
      </header>
      <Banners />
      <main className="pad">
        <div className="column">
          <section className="card setting">
            <h3 id="computer-name">{t("settings.computerName")}</h3>
            <p>{t("settings.computerNameSub")}</p>
            <input
              className="input"
              aria-labelledby="computer-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
              onBlur={() => void saveName()}
            />
          </section>
          <section className="card setting">
            <h3>{t("settings.folder")}</h3>
            {compiler && (
              <>
                <p>{t(compiler.chosen ? "settings.folderChosen" : "settings.folderDefault")}</p>
                <div className="input path">{compiler.folder}</div>
                {compiler.problems.map((problem) => (
                  <Trouble key={problem}>{t(`compiler.errors.${problem}`)}</Trouble>
                ))}
              </>
            )}
            <div className="row">
              <Button onClick={() => void folder(window.compiler.chooseFolder)}>{t("settings.chooseFolder")}</Button>
              {compiler?.chosen && <Button onClick={() => void folder(window.compiler.defaultFolder)}>{t("settings.useDefault")}</Button>}
              {compiler && !compiler.ready && <Button onClick={() => show("compiler")}>{t("compiler.title")}</Button>}
            </div>
          </section>
          <section className="card setting">
            <h3>{t("testDrive.title")}</h3>
            <p>{t("testDrive.sub")}</p>
            <div className="row">
              <Button disabled={!connected(hub)} onClick={() => show("test-drive")}>
                {t("testDrive.title")}
              </Button>
            </div>
          </section>
          <section className="card setting">
            <h3>{t("settings.wifi")}</h3>
            <p>{t("settings.wifiSub")}</p>
            <div className="row">
              <Button disabled={!connected(hub) || hub.via !== "usb"} onClick={() => void newPassword()}>
                {t("settings.wifi")}
              </Button>
              {password && <strong role="status">{t("settings.wifiDone", { password })}</strong>}
            </div>
          </section>
          <section className="card setting">
            <h3>{t("firmware.restore")}</h3>
            <p>{t("firmware.restoreSub")}</p>
            <div className="row">
              <Button onClick={() => show("restore")}>{t("firmware.restore")}</Button>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
