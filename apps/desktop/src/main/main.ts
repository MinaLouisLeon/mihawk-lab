import { app } from "electron";
import { startApp } from "./app";

// --lang=ar shows the Arabic draft, to check the mirrored screens.
void startApp({ query: app.commandLine.getSwitchValue("lang") === "ar" ? { lang: "ar" } : undefined });
