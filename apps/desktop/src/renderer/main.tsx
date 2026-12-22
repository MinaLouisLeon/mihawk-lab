import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { defaultLocale, direction, messages } from "@mihawk/i18n";
import { Placeholder } from "@mihawk/ui";

const t = messages[defaultLocale];
document.documentElement.lang = defaultLocale;
document.documentElement.dir = direction(defaultLocale);
document.title = t.app.name;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Placeholder>{t.app.placeholder}</Placeholder>
  </StrictMode>,
);
