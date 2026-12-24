import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { defaultLocale, direction, messages } from "@mihawk/i18n";
import { IntlProvider } from "use-intl";
import { App } from "./app";
import { BLUETOOTH } from "../shared/hub";
import { startRadio, type Bluetooth } from "./bluetooth-radio";

startRadio(window.radio, BLUETOOTH, (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth);

const locale = defaultLocale;
document.documentElement.lang = locale;
document.documentElement.dir = direction(locale); // screens mirror for right-to-left languages (D-016)
document.title = messages[locale].app.name;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <IntlProvider locale={locale} messages={messages[locale]}>
      <App />
    </IntlProvider>
  </StrictMode>,
);
