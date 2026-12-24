import * as blocklyAr from "blockly/msg/ar";
import * as blocklyEn from "blockly/msg/en";
import { defaultLocale, direction, drafts, messages, type Messages } from "@mihawk/i18n";

// The drafts are only for looking at the mirrored screens, not offered to learners yet (D-016).
const all: Record<string, Messages> = { ...drafts, ...messages };
const asked = new URLSearchParams(location.search).get("lang") ?? defaultLocale;
const locale = asked in all ? asked : defaultLocale;

export const language = {
  locale,
  messages: all[locale]!,
  direction: direction(locale),
  blockly: (locale === "ar" ? blocklyAr : blocklyEn) as unknown as Record<string, string>,
};
