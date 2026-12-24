// Stops the installer build when our compiled files are missing: they must ship inside the app (D-026).
import { existsSync, readdirSync } from "node:fs";

for (const [folder, command] of [
  ["images", "pnpm firmware:build"],
  ["ready", "pnpm firmware:build --ready"],
]) {
  const dir = new URL(`../../../firmware/build/${folder}/`, import.meta.url);
  if (!existsSync(dir) || readdirSync(dir).length === 0) {
    console.error(`Nothing in firmware/build/${folder}. Run: ${command}`);
    process.exit(1);
  }
}
