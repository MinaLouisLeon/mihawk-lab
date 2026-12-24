// Compiles the Launcher, its screens and LVGL, and the live-mode code for this computer, so they can
// be tested without a hub.
// Needs a C++ compiler: Visual Studio Build Tools on Windows, or cc and c++ on macOS and Linux.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const firmware = resolve(import.meta.dirname, "..");
// Only read. MIHAWK_SOURCES: another checkout's downloads, so nothing is downloaded twice.
const sources = process.env.MIHAWK_SOURCES || resolve(firmware, "..", "downloaded-sources");
const lvgl = resolve(sources, "arduino-user", "libraries", "lvgl");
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

const cc = windows ? "cl.exe" : "cc";
const cxx = windows ? "cl.exe" : "c++";
const object = windows ? ".obj" : ".o";

function compiler(include) {
  const env = compilerSettings();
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
  const link = (objects, exe, cwd) => run(cxx, windows ? ["/nologo", ...objects, `/Fe:${exe}`] : [...objects, "-lm", "-pthread", "-o", exe], cwd);
  return { run, flags, link };
}

// The robot's code with one test program around it. Test files run at the same time, so each has its own folder.
export function buildRobot(folder = "robot", test = ["robot", "robot.cpp"], more = []) {
  const tools = resolve(sources, "compiler", `${process.platform}-${process.arch}`, "arduino-data", "packages", "esp32", "tools", "esp32-libs");
  if (!existsSync(tools)) throw new Error("The ESP32 tools are missing. Run: pnpm bundle:tools");
  const jsmn = join(tools, readdirSync(tools)[0], "include", "espressif__jsmn", "include");
  const out = join(firmware, "tests", "build", folder);
  rmSync(out, { recursive: true, force: true }); // no leftovers of files that are gone
  mkdirSync(out, { recursive: true });
  const libraries = join(firmware, "libraries");
  const robot = join(libraries, "MihawkRobot", "src");
  const { run, flags, link } = compiler([robot, join(libraries, "Mihawk", "src"), join(libraries, "MihawkPort", "src"), join(libraries, "MihawkScreens", "src"), jsmn, resolve(lvgl, "..", "LovyanGFX", "src")]);
  // The unpacker that is built into the ESP32 chip, as LovyanGFX also has it.
  run(cc, [...flags(false), "-DMINIZ_NO_STDIO", "-DMINIZ_NO_TIME", "-DMINIZ_NO_ARCHIVE_APIS", join(lvgl, "..", "LovyanGFX", "src", "lgfx", "utility", "lgfx_miniz.c")], out);
  run(cxx, [...flags(true), ...find(robot, ".cpp"), ...more, resolve(firmware, "tests", ...test)], out);
  const exe = join(out, windows ? "robot.exe" : "robot");
  link(find(out, object), exe, out);
  return exe;
}

// The hub library: a program from the card on the pretend robot.
export function buildProgram(folder = "program", test = ["program", "learner.cpp"]) {
  const library = join(firmware, "libraries", "Mihawk", "src");
  return buildRobot(folder, test, [join(library, "Program.cpp"), join(library, "Commands.cpp"), join(library, "Ports.cpp")]);
}

export function buildScreens() {
  if (!existsSync(lvgl)) throw new Error("LVGL is missing. Run: pnpm bundle:tools");
  const out = join(firmware, "tests", "build", "screens");
  mkdirSync(join(out, "lvgl"), { recursive: true });
  rmSync(join(out, "ours"), { recursive: true, force: true }); // no leftovers of files that are gone
  mkdirSync(join(out, "ours"), { recursive: true });
  const screens = join(firmware, "libraries", "MihawkScreens", "src");
  const { run, flags, link } = compiler([join(firmware, "lvgl"), lvgl, screens, join(firmware, "libraries", "MihawkHub", "src"), join(firmware, "hub")]);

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
  link(objects, exe, out);
  return exe;
}

if (process.argv[1] === import.meta.filename) console.log(buildScreens());
