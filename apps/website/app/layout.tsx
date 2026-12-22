import type { ReactNode } from "react";
import { defaultLocale, direction, messages } from "@mihawk/i18n";

export const metadata = { title: messages[defaultLocale].app.name };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={defaultLocale} dir={direction(defaultLocale)}>
      <body>{children}</body>
    </html>
  );
}
