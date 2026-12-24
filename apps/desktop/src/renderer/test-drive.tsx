// The motors can't measure how far they drive: the robot drives for two seconds, and the learner types
// the measured cm (D-028 point 5).
import { useState } from "react";
import { useTranslations } from "use-intl";
import { errorKey, type HubErrorCode, type OpenMessage } from "../shared/hub";
import { Button, Dialog, Trouble } from "./parts";
import { say, show, useApp } from "./store";

const SHORTEST = 5; // cm; the hub takes only these
const LONGEST = 500;

export function TestDrive() {
  const t = useTranslations();
  const hub = useApp((app) => app.hub);
  const [step, setStep] = useState<"ready" | "driving" | "measure">("ready");
  const [cm, setCm] = useState("");
  const [error, setError] = useState<string>();

  const failed = (code: HubErrorCode, message?: OpenMessage) => setError(t(`hub.errors.${errorKey(code, message)}` as never));
  const drive = async () => {
    setError(undefined);
    setStep("driving");
    // A program that runs on the hub makes room first (D-028 point 17).
    const back = hub.hub?.mode === "program" ? await window.hub.restart() : undefined;
    const done = back && !back.ok ? back : await window.hub.perform("motor.testDrive");
    if (!done.ok) failed(done.error, "motor.testDrive");
    setStep(done.ok && !("stopped" in done.value && done.value.stopped) ? "measure" : "ready");
  };
  const save = async () => {
    const measured = Number(cm.replace(",", "."));
    if (!(measured >= SHORTEST && measured <= LONGEST)) return setError(t("testDrive.wrong", { shortest: SHORTEST, longest: LONGEST }));
    const saved = await window.hub.request("motor.setDistance", { cm: measured });
    if (!saved.ok) return failed(saved.error);
    show();
    say("testDrive.done");
  };

  if (step === "driving")
    return (
      <Dialog title={t("testDrive.driving")}>
        <div className="row">
          <Button look="red" onClick={() => void window.hub.request("stop")}>
            {t("editor.stop")}
          </Button>
        </div>
      </Dialog>
    );
  if (step === "measure")
    return (
      <Dialog title={t("testDrive.measure")} onClose={() => show()}>
        <label>
          <p>{t("testDrive.measureText")}</p>
          <input className="input" inputMode="decimal" value={cm} autoFocus onChange={(event) => setCm(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void save()} />
        </label>
        <Trouble>{error}</Trouble>
        <div className="row">
          <Button look="gold" onClick={() => void save()}>
            {t("common.ok")}
          </Button>
          <Button onClick={() => void drive()}>{t("testDrive.again")}</Button>
        </div>
      </Dialog>
    );
  return (
    <Dialog title={t("testDrive.title")} onClose={() => show()}>
      <p>{t("testDrive.ready")}</p>
      <Trouble>{error}</Trouble>
      <div className="row">
        <Button look="gold" onClick={() => void drive()}>
          {t("testDrive.start")}
        </Button>
      </div>
    </Dialog>
  );
}
