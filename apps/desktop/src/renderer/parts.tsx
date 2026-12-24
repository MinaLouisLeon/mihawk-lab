import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useTranslations } from "use-intl";
import { connected, show, useApp } from "./store";

export const Button = ({ look = "", ...rest }: { look?: string } & ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" className={`btn ${look}`} {...rest} />;

/** Without `onClose` it can't be closed. */
export function Dialog({ title, onClose, wide, children }: { title: string; onClose?: () => void; wide?: boolean; children?: ReactNode }) {
  const t = useTranslations("common");
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const { current } = box;
    current?.showModal();
    return () => current?.close();
  }, []);
  return (
    <dialog
      ref={box}
      className={wide ? "wide" : ""}
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault(); // React closes it
        onClose?.();
      }}
    >
      <h2>{title}</h2>
      {children}
      {onClose && (
        <button type="button" className="close" aria-label={t("close")} onClick={onClose}>
          ✕
        </button>
      )}
    </dialog>
  );
}

export const Trouble = ({ children }: { children?: string }) =>
  children ? (
    <p className="error" role="alert">
      {children}
    </p>
  ) : null;

/** Without `part` it only shows that work goes on. */
export const Progress = ({ part }: { part?: number }) => (
  <div className="track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={part && Math.round(part * 100)}>
    {part === undefined ? <i className="going" /> : <i style={{ width: `${part * 100}%` }} />}
  </div>
);

export function Back({ go }: { go: () => void }) {
  const t = useTranslations("common");
  return (
    <Button look="dark" aria-label={t("back")} onClick={go}>
      {document.documentElement.dir === "rtl" ? "→" : "←"}
    </Button>
  );
}

export function Status() {
  const t = useTranslations("connect");
  const hub = useApp((app) => app.hub);
  const on = connected(hub);
  return (
    <button type="button" className="pill" onClick={() => show("connect")}>
      <span className={on ? "dot on" : "dot"} />
      {on || hub.status === "reconnecting" ? <bdi>{hub.hub?.name ?? hub.path}</bdi> : t("notConnected")}
    </button>
  );
}

/** The messages at the top of every screen. */
export function Banners() {
  const t = useTranslations();
  const { hub, notice } = useApp();
  const off = connected(hub) && hub.hub?.hubOn === false;
  return (
    <div aria-live="polite">
      {off && <div className="banner">{t("hub.errors.hub-off")}</div>}
      {hub.status === "reconnecting" && <div className="banner">{t("hub.reconnecting")}</div>}
      {notice && !(off && notice.key === "hub.errors.hub-off") && (
        <div className="banner">
          <span>{t(notice.key as never, notice.values as never)}</span>
          <button type="button" className="close" aria-label={t("common.close")} onClick={() => useApp.setState({ notice: undefined })}>
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
