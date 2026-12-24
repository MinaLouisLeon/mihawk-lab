// Builds the pretend robot once, then runs the tests with it. The test files run at the same time, so
// they must not each build it.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { buildRobot } from "../../../firmware/tests/pc-build.mjs";

const files = readdirSync(import.meta.dirname).filter((f) => f.endsWith(".test.mjs")).map((f) => join(import.meta.dirname, f));
const robot = process.env.MIHAWK_ROBOT || buildRobot("app");
const { status } = spawnSync(process.execPath, ["--test", "--test-timeout=120000", ...files], {
  stdio: "inherit",
  env: { ...process.env, MIHAWK_ROBOT: robot },
});
process.exit(status ?? 1);
