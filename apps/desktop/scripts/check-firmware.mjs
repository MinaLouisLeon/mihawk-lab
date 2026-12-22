// Stops the installer build when the firmware images are missing: they must ship inside the app (D-026).
import { existsSync, readdirSync } from "node:fs";

const dir = new URL("../../../firmware/build/images/", import.meta.url);
if (!existsSync(dir) || readdirSync(dir).length === 0) {
  console.error("No firmware images in firmware/build/images. Run: pnpm firmware:build");
  process.exit(1);
}
