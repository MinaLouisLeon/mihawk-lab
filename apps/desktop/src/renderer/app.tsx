import { useTranslations } from "use-intl";
import { Placeholder } from "@mihawk/ui";

export function App() {
  const t = useTranslations("app");
  return <Placeholder>{t("placeholder")}</Placeholder>;
}
