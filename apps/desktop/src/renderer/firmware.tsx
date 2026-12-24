// "Update hub" and "Restore hub": both put the app's own firmware on the hub, over USB (D-029 points 9 and 19).
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import type { PortInfo } from "../shared/hub";
import { Button, Dialog, Progress, Trouble } from "./parts";
import { later, say, show, useApp } from "./store";

export function HubFirmware({ restore }: { restore?: boolean }) {
  const t = useTranslations();
  const hub = useApp((app) => app.hub);
  const [step, setStep] = useState<"ask" | "ports" | "writing">("ask");
  const [ports, setPorts] = useState<PortInfo[]>([]);
  const [part, setPart] = useState<number>();
  const [error, setError] = useState<string>();
  const [old] = useState(hub.status === "needs-update"); // the app and the hub don't understand each other
  useEffect(() => window.hub.onProgress(setPart), []);

  const failed = (sentence: string) => {
    setError(sentence);
    setStep("ask");
  };
  const write = async (path: string) => {
    setError(undefined);
    setPart(undefined);
    setStep("writing");
    const done = await window.hub.writeFirmware(path);
    if (!done.ok) return failed(t(`hub.errors.${done.error}`));
    if (done.value.status === "no-answer") return failed(t("hub.errors.no-answer"));
    show();
    say("firmware.ready");
  };
  const go = async () => {
    if (hub.via === "usb" && hub.path) return write(hub.path);
    const found = await window.hub.listPorts();
    if (!found.ok) return failed(t(`hub.errors.${found.error}`));
    const [first, second] = found.value;
    if (!first) return failed(t("connect.noHub"));
    if (!second) return write(first.path);
    setPorts(found.value);
    setStep("ports");
  };
  // The press in Settings was the question already.
  const started = useRef(false);
  useEffect(() => {
    if (!restore || started.current) return;
    started.current = true;
    void go();
  });
  const close = () => {
    show();
    if (old) void window.hub.disconnect();
    else if (!restore) later();
  };

  if (step === "writing")
    return (
      <Dialog title={t(restore ? "firmware.restoring" : "firmware.updating")}>
        <p>{t("firmware.writing")}</p>
        {/* After the last piece the hub starts again. */}
        <Progress part={part === 1 ? undefined : part} />
      </Dialog>
    );
  if (step === "ports")
    return (
      <Dialog title={t("connect.choose")} onClose={close}>
        {ports.map(({ path }) => (
          <button type="button" key={path} className="card hub" onClick={() => void write(path)}>
            <strong>{path}</strong>
          </button>
        ))}
      </Dialog>
    );
  if (restore && !error) return null; // it starts now
  return (
    <Dialog title={t(restore ? "firmware.restore" : "firmware.title")} onClose={close}>
      {!restore && !error && <p>{t(old ? "hub.errors.needs-update" : "firmware.text")}</p>}
      <Trouble>{error}</Trouble>
      <div className="row">
        <Button look="gold" onClick={() => void go()}>
          {t(restore ? "firmware.restore" : "firmware.update")}
        </Button>
        {!restore && !old && <Button onClick={close}>{t("firmware.later")}</Button>}
      </div>
    </Dialog>
  );
}
