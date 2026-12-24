// Puts the compiler pack's version and release tag next to the built app (D-026).
// tools/bundle/versions.json is the one place they are written.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const { pack } = JSON.parse(readFileSync(new URL("../../../tools/bundle/versions.json", import.meta.url), "utf8"));
const folder = new URL("../dist/main/compiler/", import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL("pack-version.json", folder), JSON.stringify({ version: pack.version, releaseTag: pack.releaseTag }));
