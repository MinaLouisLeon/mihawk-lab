import * as blocklyAr from "blockly/msg/ar";
import * as blocklyEn from "blockly/msg/en";
import { defaultLocale, direction, drafts, messages, type Messages } from "@mihawk/i18n";

/** What a draft doesn't have stays in English. */
function filled(english: object, draft: object = {}): object {
  const words = draft as Record<string, object>;
  return Object.fromEntries(Object.entries(english).map(([key, value]) => [key, typeof value === "string" ? (words[key] ?? value) : filled(value, words[key])]));
}
// The drafts are only for looking at the mirrored screens, not offered to learners (D-016, D-029 point 25).
const all: Record<string, Messages> = { ...messages };
for (const [name, draft] of Object.entries(drafts)) all[name] = filled(messages[defaultLocale], draft) as Messages;
const asked = new URLSearchParams(location.search).get("lang") ?? defaultLocale;
const locale = asked in all ? asked : defaultLocale;

export const language = {
  locale,
  messages: all[locale]!,
  direction: direction(locale),
  blockly: (locale === "ar" ? blocklyAr : blocklyEn) as unknown as Record<string, string>,
};
