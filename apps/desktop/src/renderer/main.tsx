import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { defaultLocale, direction, messages } from "@mihawk/i18n";
import { Placeholder } from "@mihawk/ui";
import { BLUETOOTH } from "../shared/hub";
import { startRadio, type Bluetooth } from "./bluetooth-radio";

startRadio(window.radio, BLUETOOTH, (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth);

const t = messages[defaultLocale];
document.documentElement.lang = defaultLocale;
document.documentElement.dir = direction(defaultLocale);
document.title = t.app.name;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Placeholder>{t.app.placeholder}</Placeholder>
  </StrictMode>,
);
