// Writes the app's own hub firmware to the hub over USB, with esptool: "Restore hub" and hub updates
// (D-028, D-029 points 9 and 19). esptool talks to the chip itself, so the hub's firmware may be broken.
import { spawn } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";
import { HubError } from "./errors";
import { FAST, SLOW } from "./usb";

// firmware/hub/partitions.csv. Not here: the space for programs, and the hub's settings
// (its Wi-Fi password and the computers it knows), which stay as they are.
const PLACES: [place: number, file: string][] = [
  [0x0, "hub-hub.ino.bootloader.bin"],
  [0x8000, "hub-hub.ino.partitions.bin"],
  [0xe000, "hub-otadata.bin"], // starts the Launcher
  [0x310000, "hub-hub.ino.bin"],
];

export interface FirmwareWriter {
  esptool: string;
  images: string; // the folder
}

export async function writeFirmware({ esptool, images }: FirmwareWriter, port: string, onProgress?: (fraction: number) => void): Promise<void> {
  const files = PLACES.map(([place, file]) => ({ place, file, size: statSync(path.join(images, file)).size }));
  const all = files.reduce((sum, { size }) => sum + size, 0);
  // esptool prints "Writing at 0x00314000 [=> ] 1.8%" for each file.
  const progress = (text: string) => {
    for (const [, at, percent] of text.matchAll(/Writing at 0x([0-9a-f]+) \[.*?\]\s+([\d.]+)%/g)) {
      const now = files.filter(({ place }) => place <= parseInt(at!, 16)).length - 1;
      const before = files.slice(0, now).reduce((sum, { size }) => sum + size, 0);
      onProgress?.((before + (files[now]!.size * Number(percent)) / 100) / all);
    }
  };
  const write = (speed: number) =>
    run(
      esptool,
      images,
      ["--chip", "esp32s3", "--port", port, "--baud", String(speed), "--before", "default-reset", "--after", "hard-reset",
        "write-flash", "-z", "--flash-mode", "keep", "--flash-freq", "keep", "--flash-size", "keep",
        ...files.flatMap(({ place, file }) => [`0x${place.toString(16)}`, file])],
      progress,
    );
  try {
    await write(FAST);
  } catch (error) {
    // A cable that is bad at 921,600 may work at 115,200, like for files.
    if (!(error instanceof HubError) || error.code !== "failed") throw error;
    await write(SLOW);
  }
}

// esptool prints the files' paths, and crashes on Arabic letters. So it starts in their folder, and gets only names.
function run(exe: string, folder: string, args: string[], onText: (text: string) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { cwd: folder, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let said = "";
    for (const stream of [child.stdout, child.stderr])
      stream.on("data", (text: Buffer) => {
        said += text;
        onText(String(text));
      });
    child.on("error", () => reject(new HubError("failed")));
    child.on("close", (code) => {
      if (code === 0) return resolve();
      console.error(said);
      // After a lost connection esptool opens the port again for a while: then the cable is out.
      if (/could not open/i.test(said)) reject(new HubError(/connected to esp/i.test(said) ? "lost" : "port-failed"));
      else if (/failed to connect/i.test(said)) reject(new HubError("no-answer"));
      else reject(new HubError("failed"));
    });
  });
}
