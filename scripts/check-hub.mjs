#!/usr/bin/env node
// Checks the hub's own files for mistakes in seconds, without building the whole firmware.
// It reuses the settings of the last build, so run `pnpm firmware:build` once first, and again at the end.
// Usage: pnpm firmware:check
import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const hub = join(root, "firmware", "hub");
const database = join(root, "firmware", "build", "work", "hub", "compile_commands.json");
if (!existsSync(database)) {
  console.error("There is no earlier build. Run: pnpm firmware:build");
  process.exit(1);
}
const { arguments: args, directory } = JSON.parse(readFileSync(database, "utf8")).find((c) => c.file.endsWith("start_program.cpp"));
const settings = args.filter((a) => !a.endsWith("start_program.cpp") && !a.endsWith("start_program.cpp.o") && !["-c", "-o", "-MMD"].includes(a));
// The last build may not have used these yet.
const core = settings.map((a) => /^-I(.*[\\/]hardware[\\/]esp32[\\/][^\\/]+)[\\/]cores[\\/]/.exec(a)?.[1]).find(Boolean);
const libraries = ["WiFi", "Network", "SD", "FS", "SPI", "Wire", "Preferences"].map((l) => `-I${join(core, "libraries", l, "src")}`);

const files = readdirSync(hub).filter((f) => f.endsWith(".cpp"));
let failed = 0;
const next = async () => {
  for (let f; (f = files.shift()); )
    await new Promise((done) =>
      execFile(settings[0], [...settings.slice(1), ...libraries, "-fsyntax-only", join(hub, f)], { cwd: directory, maxBuffer: 1 << 26 }, (error, _, words) => {
        if (error) failed++;
        console.log(error ? `${f}: mistakes\n${words}` : `${f}: good`);
        done();
      }),
    );
};
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, next));
process.exit(failed ? 1 : 0);
