// Packs the compiled hub files into one ready-made Arduino library, so a learner's program compiles
// without compiling them again (D-014 stack 5, D-026). It only fits the compiler it was made with.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OWN = ["Mihawk", "MihawkHub", "MihawkRobot", "MihawkScreens", "MihawkPort"];
/** What a learner's program can include. */
const HEADERS = { Mihawk: ["Mihawk.h", "Ports.h", "PortNames.h", "HubArduino.h", "Servo.h"], MihawkHub: ["HubVersion.h"] };

export function packLibrary({ root, work, out, tools, fqbn, flags }) {
  const compiled = readdirSync(join(work, "libraries"));
  const objects = (library) =>
    readdirSync(join(work, "libraries", library), { recursive: true }).filter((f) => f.endsWith(".o")).map((f) => join(work, "libraries", library, f));
  const missing = OWN.filter((l) => !compiled.includes(l) || !objects(l).length);
  if (missing.length) throw new Error(`Not compiled: ${missing.join(", ")}`);
  const [version] = readdirSync(join(tools, "esp-x32"));
  const exe = process.platform === "win32" ? ".exe" : "";
  const tool = (name) => join(tools, "esp-x32", version, "bin", `xtensa-esp32s3-elf-${name}${exe}`);

  rmSync(out, { recursive: true, force: true });
  const parts = join(out, "parts");
  const library = join(out, "libraries", "Mihawk");
  mkdirSync(parts, { recursive: true });
  mkdirSync(join(library, "src", "esp32s3"), { recursive: true });
  // Our own files become one piece. They replace functions of the board core, for example the check that
  // goes back to the Launcher; from separate pieces the linker could leave them out without a word.
  execFileSync(tool("gcc"), ["-r", "-nostdlib", "-o", join(parts, "hub.o"), ...OWN.flatMap(objects)]);
  const names = ["hub.o"];
  for (const other of compiled.filter((l) => !OWN.includes(l)))
    objects(other).forEach((file, i) => {
      copyFileSync(file, join(parts, `${other}-${i}.o`));
      names.push(`${other}-${i}.o`);
    });
  writeFileSync(join(parts, "list.txt"), names.join("\n"));
  const archive = join(library, "src", "esp32s3", "libMihawk.a");
  execFileSync(tool("gcc-ar"), ["crs", archive, "@list.txt"], { cwd: parts });
  execFileSync(tool("strip"), ["--strip-debug", archive]);
  rmSync(parts, { recursive: true });

  for (const [from, files] of Object.entries(HEADERS))
    for (const file of files) copyFileSync(join(root, "firmware", "libraries", from, "src", file), join(library, "src", file));
  const about = readFileSync(join(root, "firmware", "libraries", "Mihawk", "library.properties"), "utf8").trimEnd();
  writeFileSync(join(library, "library.properties"), `${about}\nprecompiled=full\n`);
  // What the app gives to arduino-cli, next to --libraries.
  const properties = ["compiler.c.extra_flags", "compiler.cpp.extra_flags"].map((name) => `${name}=${flags}`);
  writeFileSync(join(out, "settings.json"), JSON.stringify({ fqbn, properties }, null, 2));
  return statSync(archive).size;
}
