// "Save to robot": the name and picture, then the progress (D-028 points 40-47, D-029 point 6).
import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { LONGEST_NAME, PROGRAM_ICONS, type HubErrorCode, type ProgramIcon } from "../shared/hub";
import { programPicture } from "./icons";
import { Button, Dialog, Progress, Trouble } from "./parts";
import { compileBlocks, show, useApp } from "./store";

const cut = (name: string) => [...name].slice(0, LONGEST_NAME).join("");

export function SaveToRobot() {
  const t = useTranslations();
  const { hub, open } = useApp();
  const { info } = open!.project;
  const [name, setName] = useState(cut(info.name));
  const [icon, setIcon] = useState<ProgramIcon>("hello");
  const [step, setStep] = useState<"choose" | "making" | "saving" | "saved" | "ask-format" | "formatting">("choose");
  const [part, setPart] = useState(0);
  const [error, setError] = useState<string>();
  useEffect(() => window.hub.onProgress(setPart), []);

  const failed = (code: HubErrorCode) => {
    setStep(code === "bad-card" ? "ask-format" : "choose"); // the app offers to clean the card (protocol, Errors)
    setError(t(`hub.errors.${code}`));
  };
  const save = async () => {
    setError(undefined);
    if (!name.trim()) return setError(t("hub.errors.bad-name"));
    if (hub.via === "bluetooth") return setError(t("save.noBluetooth"));
    if (hub.hub?.hubOn === false) return setError(t("hub.errors.hub-off"));
    setStep("making");
    const made = await compileBlocks();
    if (!made.ok) {
      setStep("choose");
      return setError(made.error === "cancelled" ? undefined : t(`compiler.errors.${made.error}`));
    }
    setPart(0);
    setStep("saving");
    const saved = await window.hub.saveProgram({ project: info.id, name: name.trim(), icon, program: made.value });
    if (saved.ok) setStep("saved");
    else failed(saved.error);
  };
  const format = async () => {
    setError(undefined);
    setStep("formatting");
    const done = await window.hub.formatCard();
    if (done.ok) setStep("choose");
    else failed(done.error);
  };

  if (step === "making")
    return (
      <Dialog title={t("save.saving")}>
        <p>{t("save.making")}</p>
        <Progress />
        <div className="row">
          <Button onClick={() => void window.compiler.cancel()}>{t("common.cancel")}</Button>
        </div>
      </Dialog>
    );
  if (step === "saving")
    return (
      <Dialog title={t("save.saving")}>
        <p>{t(hub.via === "wifi" ? "save.sendingWifi" : "save.sending", { name: name.trim(), hub: hub.hub?.name ?? "" })}</p>
        <Progress part={part} />
        <div className="row">
          <Button onClick={() => void window.hub.cancelSave()}>{t("common.cancel")}</Button>
        </div>
      </Dialog>
    );
  if (step === "saved")
    return (
      <Dialog title={t("save.saved")}>
        <p>{t("hub.saved")}</p>
        <div className="row">
          <Button look="gold" onClick={() => show()}>
            {t("common.ok")}
          </Button>
        </div>
      </Dialog>
    );
  if (step === "formatting") return <Dialog title={t("save.formatting")} />;
  if (step === "ask-format")
    return (
      <Dialog title={t("save.format")} onClose={() => show()}>
        <Trouble>{error}</Trouble>
        <p>{t("save.formatWarning")}</p>
        <div className="row">
          <Button look="red" onClick={() => void format()}>
            {t("save.format")}
          </Button>
          <Button onClick={() => show()}>{t("common.cancel")}</Button>
        </div>
      </Dialog>
    );
  return (
    <Dialog title={t("save.title")} onClose={() => show()}>
      <label>
        <p>{t("save.name")}</p>
        <input className="input" value={name} onChange={(event) => setName(cut(event.target.value))} onKeyDown={(event) => event.key === "Enter" && void save()} />
      </label>
      <p style={{ marginTop: 12 }}>{t("save.picture")}</p>
      <div className="icons">
        {PROGRAM_ICONS.map((one) => (
          <button type="button" key={one} aria-label={t(`save.icons.${one}`)} aria-pressed={one === icon} onClick={() => setIcon(one)}>
            <img src={programPicture(one)} alt="" />
          </button>
        ))}
      </div>
      <Trouble>{error}</Trouble>
      <div className="row">
        <Button look="gold" onClick={() => void save()}>
          {t("save.title")}
        </Button>
      </div>
    </Dialog>
  );
}
