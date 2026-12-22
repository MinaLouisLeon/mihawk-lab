import { defaultLocale, messages } from "@mihawk/i18n";
import { Placeholder } from "@mihawk/ui";

export default function Home() {
  return <Placeholder>{messages[defaultLocale].app.placeholder}</Placeholder>;
}
