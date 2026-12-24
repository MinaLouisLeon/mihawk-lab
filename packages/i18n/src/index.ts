import ar from "./locales/ar.json";
import en from "./locales/en.json";

export type Messages = typeof en;

export const defaultLocale = "en";

export const messages = { en } satisfies Record<string, Messages>;

export type Locale = keyof typeof messages;

/** Not approved yet, so the app doesn't offer them. They show that the screens mirror (D-016). */
export const drafts = { ar } satisfies Record<string, Messages>;

const rtlLocales: ReadonlySet<string> = new Set(["ar", "fa", "he", "ur"]);

/** Text direction for a locale, so layouts can be RTL-ready from the start (D-016). */
export function direction(locale: string): "ltr" | "rtl" {
  return rtlLocales.has(locale.split("-")[0] ?? locale) ? "rtl" : "ltr";
}
