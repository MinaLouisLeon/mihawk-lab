import { useState } from "react";
import { useTranslations } from "use-intl";
import { CompilerFiles } from "./compiler";
import { Connect } from "./connect";
import { Editor } from "./editor";
import { HubFiles } from "./files";
import { HubFirmware } from "./firmware";
import { Home, NewProject } from "./home";
import { Button, Dialog } from "./parts";
import { PhoneEditor } from "./phone";
import { SaveToRobot } from "./save";
import { Settings } from "./settings";
import { show, useApp, type Question } from "./store";
import { TestDrive } from "./test-drive";

export function App() {
  const t = useTranslations();
  const { screen, dialog, question, open } = useApp();
  return (
    <div className="app">
      {screen === "home" && <Home />}
      {screen === "settings" && <Settings />}
      {screen === "files" && <HubFiles />}
      {screen === "editor" && (open?.project.info.mode === "phone" ? <PhoneEditor /> : <Editor />)}
      {dialog === "connect" && <Connect />}
      {dialog === "new" && <NewProject />}
      {dialog === "compiler" && <CompilerFiles />}
      {dialog === "save" && <SaveToRobot />}
      {dialog === "hub-older" && <HubFirmware />}
      {dialog === "test-drive" && <TestDrive />}
      {dialog === "restore" && <HubFirmware restore />}
      {dialog === "hub-newer" && (
        <Dialog title={t("connect.updateApp")}>
          <p>{t("hub.appOld")}</p>
          <div className="row">
            <Button look="gold" onClick={() => show()}>
              {t("common.ok")}
            </Button>
          </div>
        </Dialog>
      )}
      {question && <Ask {...question} />}
    </div>
  );
}

function Ask({ title, text, words, ok: yes, answer }: Question) {
  const t = useTranslations("common");
  const [typed, setTyped] = useState(words ?? "");
  const ok = () => answer(typed.trim());
  return (
    <Dialog title={title} onClose={() => answer(null)}>
      {text && <p>{text}</p>}
      {words !== undefined && <input className="input" aria-label={title} dir="auto" value={typed} autoFocus onChange={(event) => setTyped(event.target.value)} onKeyDown={(event) => event.key === "Enter" && ok()} />}
      <div className="row">
        <Button look="gold" onClick={ok}>
          {yes ?? t("ok")}
        </Button>
        <Button onClick={() => answer(null)}>{t("cancel")}</Button>
      </div>
    </Dialog>
  );
}
