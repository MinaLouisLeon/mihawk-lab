// Compiles the Launcher, its screens and LVGL for this computer, so they can be tested without a hub.
// Needs a C++ compiler: Visual Studio Build Tools on Windows, or cc and c++ on macOS and Linux.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const firmware = resolve(import.meta.dirname, "..");
const lvgl = resolve(firmware, "..", "downloaded-sources", "arduino-user", "libraries", "lvgl");
const windows = process.platform === "win32";

const find = (dir, ending) =>
  readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(ending)).map((f) => join(dir, f)).sort();

function compilerSettings() {
  if (!windows) return process.env;
  const base = join(process.env["ProgramFiles(x86)"], "Microsoft Visual Studio");
  const where = execFileSync(join(base, "Installer", "vswhere.exe"), [
    "-latest", "-products", "*", "-requires", "Microsoft.VisualStudio.Component.VC.Tools.x86.x64", "-property", "installationPath",
  ]).toString().trim();
  const bat = join(where, "VC", "Auxiliary", "Build", "vcvars64.bat");
  const lines = execFileSync("cmd.exe", ["/d", "/s", "/c", `""${bat}" >nul 2>nul && set"`], { windowsVerbatimArguments: true, stdio: ["ignore", "pipe", "ignore"] }).toString();
  return Object.fromEntries(lines.split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
}

export function buildScreens() {
  if (!existsSync(lvgl)) throw new Error("LVGL is missing. Run: pnpm bundle:tools");
  const out = join(firmware, "tests", "build", "screens");
  mkdirSync(join(out, "lvgl"), { recursive: true });
  mkdirSync(join(out, "ours"), { recursive: true });
  const env = compilerSettings();
  const screens = join(firmware, "libraries", "MihawkScreens", "src");
  const include = [join(firmware, "lvgl"), lvgl, screens, join(firmware, "libraries", "Mihawk", "src"), join(firmware, "hub")];
  const run = (exe, args, cwd) => {
    writeFileSync(join(cwd, "args.txt"), args.map((a) => `"${a.replaceAll("\\", "/")}"`).join("\n"));
    try {
      execFileSync(exe, ["@args.txt"], { cwd, env, stdio: "pipe" });
    } catch (e) {
      throw new Error(`${exe} failed:\n${String(e.stdout).slice(-4000)}${String(e.stderr).slice(-4000)}`);
    }
  };
  const flags = (cpp) =>
    windows
      ? ["/nologo", "/c", "/MP", "/O2", "/W3", "/utf-8", "/D_CRT_SECURE_NO_WARNINGS", "/DLV_CONF_INCLUDE_SIMPLE", ...(cpp ? ["/std:c++20", "/EHsc"] : ["/std:c11"]), ...include.map((i) => `/I${i}`)]
      : ["-c", "-O2", "-Wall", "-DLV_CONF_INCLUDE_SIMPLE", cpp ? "-std=c++20" : "-std=c11", ...include.map((i) => `-I${i}`)];
  const cc = windows ? "cl.exe" : "cc";
  const cxx = windows ? "cl.exe" : "c++";
  const object = windows ? ".obj" : ".o";

  // LVGL is large, so it is compiled again only when its version or our settings change.
  const stamp = join(out, "lvgl.txt");
  const settings = createHash("sha256")
    .update(readFileSync(join(firmware, "lvgl", "lv_conf.h")))
    .update(readFileSync(join(lvgl, "library.properties")))
    .digest("hex");
  if (!existsSync(stamp) || readFileSync(stamp, "utf8") !== settings) {
    run(cc, [...flags(false), ...find(join(lvgl, "src"), ".c")], join(out, "lvgl"));
    writeFileSync(stamp, settings);
  }
  run(cc, [...flags(false), ...find(screens, ".c")], join(out, "ours"));
  run(cxx, [...flags(true), ...find(screens, ".cpp"), join(firmware, "hub", "launcher.cpp"), join(firmware, "tests", "screens", "screens.cpp")], join(out, "ours"));
  const exe = join(out, windows ? "screens.exe" : "screens");
  const objects = [...find(join(out, "lvgl"), object), ...find(join(out, "ours"), object)];
  run(cxx, windows ? ["/nologo", ...objects, `/Fe:${exe}`] : [...objects, "-lm", "-o", exe], out);
  return exe;
}

if (process.argv[1] === import.meta.filename) console.log(buildScreens());
