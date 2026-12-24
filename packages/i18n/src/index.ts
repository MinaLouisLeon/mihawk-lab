import ar from "./locales/ar.json";
import en from "./locales/en.json";

export type Messages = typeof en;

export const defaultLocale = "en";

export const messages = { en } satisfies Record<string, Messages>;

export type Locale = keyof typeof messages;

type Part<T> = { [K in keyof T]?: T[K] extends string ? string : Part<T[K]> };

/** Not in version 1, and never offered to learners (D-029 point 25). They may miss sentences: those stay in English. */
export const drafts: Record<string, Part<Messages>> = { ar };

const rtlLocales: ReadonlySet<string> = new Set(["ar", "fa", "he", "ur"]);

/** Text direction for a locale, so layouts can be RTL-ready from the start (D-016). */
export function direction(locale: string): "ltr" | "rtl" {
  return rtlLocales.has(locale.split("-")[0] ?? locale) ? "rtl" : "ltr";
}
