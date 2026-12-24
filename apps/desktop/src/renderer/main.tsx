// Manrope has no Arabic letters, so those come from Cairo (D-029 point 20).
import "@fontsource/cairo/arabic-500.css";
import "@fontsource/cairo/arabic-700.css";
import "@fontsource/cairo/arabic-800.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IntlProvider } from "use-intl";
import { BLUETOOTH } from "../shared/hub";
import { App } from "./app";
import { startRadio, type Bluetooth } from "./bluetooth-radio";
import { language } from "./language";
import { start } from "./store";

const { locale, messages, direction } = language;
document.documentElement.lang = locale;
document.documentElement.dir = direction; // screens mirror for right-to-left languages (D-016)
document.title = messages.app.name;

startRadio(window.radio, BLUETOOTH, (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth);
start(messages.blocks);

// Blockly measures its words, so the font must be there first.
void Promise.all(["Manrope", "Cairo"].flatMap((font) => [500, 700, 800].map((weight) => document.fonts.load(`${weight} 14px ${font}`)))).then(() =>
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <IntlProvider locale={locale} messages={messages}>
        <App />
      </IntlProvider>
    </StrictMode>,
  ),
);
