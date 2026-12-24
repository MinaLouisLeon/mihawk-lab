// The files of a phone page, as they go in the slot's web folder.
import { readPage, toPageHtml, toPageScript } from "@mihawk/blocks";
import runtime from "../phone/mihawk.js?raw";
import style from "../phone/page.css?raw";
import { PROTOCOL } from "../shared/hub";
import { language } from "./language";
import { savedPage, useApp } from "./store";

// The hub's errors that a button can meet.
const ERRORS = ["hub-off", "battery-low", "no-card", "bad-card", "no-device", "failed", "needs-update", "motion-sensor", "face-no-card", "face-no-pictures"] as const;

export function phoneFiles(): Record<string, Uint8Array> {
  const { locale, direction, messages } = language;
  const { phone, hub, connect } = messages;
  const words = {
    phone: phone.name,
    connecting: connect.connecting,
    busy: phone.busy,
    lost: hub.reconnecting,
    tapToConnect: phone.tapToConnect,
    stuck: hub.turnStuck,
    ...Object.fromEntries(ERRORS.map((error) => [error, hub.errors[error]])),
  };
  const page = savedPage();
  const files = {
    "page.css": style,
    "mihawk.js": runtime,
    "page.js": toPageScript(readPage(page), { protocol: PROTOCOL, words }),
    "index.html": toPageHtml(page, { title: useApp.getState().open!.project.info.name, language: locale, direction }),
  };
  return Object.fromEntries(Object.entries(files).map(([name, text]) => [name, new TextEncoder().encode(text)]));
}
