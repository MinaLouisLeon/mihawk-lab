import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import type { BluetoothHub, HubState, PortInfo, Result } from "../shared/hub";
import { Bluetooth, Usb, Wifi } from "./icons";
import { Button, Dialog, Trouble } from "./parts";
import { connected, show, useApp } from "./store";

export function Connect() {
  const t = useTranslations();
  const hub = useApp((app) => app.hub);
  const [step, setStep] = useState<"ways" | "ports" | "search" | "waiting">("ways");
  const [ports, setPorts] = useState<PortInfo[]>([]);
  const [hubs, setHubs] = useState<BluetoothHub[]>([]);
  const [error, setError] = useState<string>();
  useEffect(() => window.hub.onBluetoothHubs(setHubs), []);

  const failed = (sentence?: string) => {
    setError(sentence);
    setStep("ways");
  };
  const connect = async (next: typeof step, job: () => Promise<Result<HubState>>) => {
    setError(undefined);
    setStep(next);
    const result = await job();
    if (!result.ok) return failed(result.error === "cancelled" ? undefined : t(`hub.errors.${result.error}`));
    const { status, update } = result.value;
    if (status === "no-answer") return failed(t("hub.errors.no-answer"));
    if (status === "needs-update" && update !== "hub-newer") return failed(t("hub.errors.needs-update"));
    if (useApp.getState().dialog === "connect") show(); // "hub-newer" may have taken its place
  };
  const usb = async () => {
    const found = await window.hub.listPorts();
    if (!found.ok) return failed(t(`hub.errors.${found.error}`));
    const [first, second] = found.value;
    if (!first) return failed(t("connect.noHub"));
    // One hub: it connects at once (D-029 point 5).
    if (!second) return connect("waiting", () => window.hub.connect(first.path));
    setPorts(found.value);
    setStep("ports");
  };
  const cancel = () => {
    failed();
    void window.hub.disconnect();
  };

  if (step === "ports")
    return (
      <Dialog title={t("connect.choose")} onClose={() => failed()}>
        {ports.map(({ path }) => (
          <button type="button" key={path} className="card hub" onClick={() => void connect("waiting", () => window.hub.connect(path))}>
            <strong>{path}</strong>
          </button>
        ))}
      </Dialog>
    );
  if (step === "search")
    return (
      <Dialog title={t("connect.choose")} onClose={cancel}>
        {!hubs.length && <p>{t("connect.searching")}</p>}
        {hubs.map(({ id, name, known }) => (
          <button
            type="button"
            key={id}
            className="card hub"
            onClick={() => {
              setStep("waiting");
              void window.hub.chooseBluetoothHub(id);
            }}
          >
            <strong>{name}</strong>
            {known && <span className="quiet">{t("connect.usedBefore")}</span>}
          </button>
        ))}
      </Dialog>
    );
  if (step === "waiting")
    return (
      <Dialog title={t("connect.connecting")}>
        {hub.status === "asking" && <p>{t("hub.pressOk")}</p>}
        <div className="row">
          <Button onClick={cancel}>{t("common.cancel")}</Button>
        </div>
      </Dialog>
    );
  if (connected(hub) || hub.status === "reconnecting")
    return (
      <Dialog title={t("connect.connected", { name: hub.hub?.name ?? hub.path ?? "" })} onClose={() => show()}>
        <div className="row">
          <Button onClick={() => void window.hub.disconnect()}>{t("connect.disconnect")}</Button>
        </div>
      </Dialog>
    );
  const way = (icon: ReactNode, name: "usb" | "bluetooth" | "wifi", go: () => void) => (
    <div className="card way">
      {icon}
      <div>
        <strong>{t(`connect.${name}`)}</strong>
        <span className="quiet">{t(`connect.${name}Sub`)}</span>
      </div>
      <Button look="gold" onClick={go}>
        {t(`connect.${name}Go`)}
      </Button>
    </div>
  );
  return (
    <Dialog title={t("connect.title")} wide onClose={() => show()}>
      {way(<Usb />, "usb", () => void usb())}
      {way(<Bluetooth />, "bluetooth", () => {
        setHubs([]);
        void connect("search", window.hub.connectBluetooth);
      })}
      {way(<Wifi />, "wifi", () => void connect("waiting", window.hub.connectWifi))}
      <Trouble>{error}</Trouble>
    </Dialog>
  );
}
