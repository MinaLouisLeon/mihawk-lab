// A project file: a zip with project.json and the project's other files (D-014 stack 10, D-029 point 13).
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { crc32 } from "node:zlib";
import type { Project, ProjectErrorCode, ProjectInfo } from "../../shared/project";

export const FORMAT = 1;
const INFO = "project.json";
// Nothing in a real project comes near this; a file that asks for more is damaged or hostile.
const LARGEST = 200_000_000;

export class ProjectError extends Error {
  constructor(readonly code: ProjectErrorCode) {
    super(code);
  }
}

const safeName = (name: string) =>
  !name.startsWith("/") && !/[\\:]/.test(name) && !name.split("/").some((part) => part === ".." || part === "__proto__");

export function pack(project: Project): Uint8Array {
  const { info, files } = project;
  checkInfo(info);
  if (Object.keys(files).some((name) => name === INFO || !safeName(name))) throw new ProjectError("failed");
  return zipSync({ ...files, [INFO]: strToU8(JSON.stringify(info, null, 2)) });
}

/** The files in a zip, or `project-damaged`. */
export function unzip(data: Uint8Array): Record<string, Uint8Array> {
  let files: Record<string, Uint8Array>;
  try {
    let total = 0;
    files = unzipSync(data, {
      filter: (file) => {
        total += file.originalSize;
        if (total > LARGEST || !safeName(file.name)) throw new ProjectError("project-damaged");
        return !file.name.endsWith("/");
      },
    });
    // fflate doesn't compare checksums, so a changed file would open quietly.
    for (const [name, crc] of checksums(data)) {
      const file = files[name];
      if (file && crc32(file) !== crc) throw new ProjectError("project-damaged");
    }
  } catch {
    throw new ProjectError("project-damaged");
  }
  return files;
}

export function unpack(data: Uint8Array): Project {
  const files = unzip(data);
  const json = files[INFO];
  delete files[INFO];
  return { info: readInfo(json), files: { ...files } };
}

/** Only project.json, for the list of projects. */
export function unpackInfo(data: Uint8Array): ProjectInfo {
  return unpack(data).info;
}

function readInfo(json: Uint8Array | undefined): ProjectInfo {
  let info: ProjectInfo;
  try {
    info = JSON.parse(strFromU8(json!)) as ProjectInfo;
  } catch {
    throw new ProjectError("project-damaged");
  }
  // Before anything else: a newer app may write other things.
  if (typeof info?.format === "number" && info.format > FORMAT) throw new ProjectError("project-newer");
  try {
    checkInfo(info);
  } catch {
    throw new ProjectError("project-damaged");
  }
  return info;
}

function checkInfo(info: ProjectInfo): void {
  if (typeof info?.name !== "string" || !info.name.trim()) throw new ProjectError("no-name");
  const good =
    info.format === FORMAT &&
    typeof info.id === "string" &&
    info.id.length > 0 &&
    info.id.length <= 64 && // what the hub reads
    typeof info.kit === "number" &&
    ["picture", "block", "phone"].includes(info.mode) &&
    typeof info.board === "string";
  if (!good) throw new ProjectError("failed");
}

// The checksum of each file, from the zip's list at its end.
function checksums(data: Uint8Array): [string, number][] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let end = data.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new ProjectError("project-damaged");
  let at = view.getUint32(end + 16, true);
  const list: [string, number][] = [];
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new ProjectError("project-damaged");
    const name = view.getUint16(at + 28, true);
    const utf8 = (view.getUint16(at + 8, true) & 0x800) !== 0;
    list.push([strFromU8(data.subarray(at + 46, at + 46 + name), !utf8), view.getUint32(at + 16, true)]);
    at += 46 + name + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return list;
}
