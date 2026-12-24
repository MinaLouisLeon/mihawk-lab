// Slots and files on the hub's card (docs/protocol/app-to-hub.md, D-028 points 40-47 and 58).
import { zipSync } from "fflate";
import { crc32, deflateSync, gzipSync } from "node:zlib";
import { LONGEST_NAME, PROGRAM_ICONS, type FileEntry, type ProgramToSave, type SlotInfo } from "../../shared/hub";
import type { HubClient, Reply } from "./client";
import { unzip } from "../projects/format";
import { HubError } from "./errors";

const PIECE = 1024;
const ON_THE_WAY = 2; // pieces; a third gets busy
export const PICTURES = "/system/pictures.bin";
const PICTURES_HEAD = 16;

export interface WriteOptions {
  packed?: boolean;
  restore?: boolean; // to put a default /system file back
  signal?: AbortSignal;
  onProgress?: (fraction: number) => void;
}

const card = (client: HubClient, message: string, values: object = {}) => client.request(message, values, client.timing.cardMs);

async function allParts<T>(client: HubClient, message: string, key: string, values: object = {}): Promise<T[]> {
  const all: T[] = [];
  for (let from: unknown = 0; typeof from === "number"; ) {
    const reply: Reply = await card(client, message, { ...values, from });
    all.push(...(reply[key] as T[]));
    if (typeof reply.next === "number" && reply.next <= from) throw new HubError("failed");
    from = reply.next;
  }
  return all;
}

export const listSlots = (client: HubClient) => allParts<SlotInfo>(client, "slot.list", "slots");
export const listFiles = (client: HubClient, path: string) => allParts<FileEntry>(client, "file.list", "files", { path });

export async function readFile(client: HubClient, path: string, { signal, onProgress }: WriteOptions = {}): Promise<Buffer> {
  const pieces: Buffer[] = [];
  for (let from = 0; ; ) {
    stopIfCancelled(signal);
    const reply = await card(client, "file.read", { path, from });
    const piece = Buffer.from(String(reply.data), "base64");
    pieces.push(piece);
    from += piece.length;
    onProgress?.(reply.size ? from / (reply.size as number) : 1);
    if (from >= (reply.size as number)) return Buffer.concat(pieces);
    if (!piece.length) throw new HubError("failed");
  }
}

const stopIfCancelled = (signal?: AbortSignal) => {
  if (signal?.aborted) throw new HubError("cancelled");
};

/** Sends a whole file. Packed files fall back to unpacked when the hub can't unpack. */
export async function writeFile(client: HubClient, path: string, data: Uint8Array, options: WriteOptions = {}): Promise<void> {
  const { packed = false, restore, signal, onProgress } = options;
  const body = packed ? deflateSync(data) : Buffer.from(data);
  const piece = (from: number) =>
    card(client, "file.write", {
      path,
      from,
      data: body.subarray(from, from + PIECE).toString("base64"),
      ...(from === 0 && { size: data.length }),
      ...(from === 0 && packed && { packed: true }),
      ...(from === 0 && restore && { restore: true }),
    });

  stopIfCancelled(signal);
  try {
    await piece(0); // alone: the hub says here if it can't unpack
  } catch (error) {
    if (packed && (error as HubError).code === "failed") return writeFile(client, path, data, { ...options, packed: false });
    throw error;
  }

  let failed: HubError | undefined;
  let sent = Math.min(PIECE, body.length);
  const onTheWay: Promise<void>[] = [];
  onProgress?.(body.length ? sent / body.length : 1);
  for (let from = PIECE; from < body.length && !failed && !signal?.aborted; from += PIECE) {
    const length = Math.min(PIECE, body.length - from);
    onTheWay.push(
      piece(from).then(
        () => onProgress?.((sent += length) / body.length),
        (error: HubError) => void (failed ??= error),
      ),
    );
    if (onTheWay.length >= ON_THE_WAY) await onTheWay.shift();
  }
  await Promise.all(onTheWay);
  if (failed) throw failed;
  stopIfCancelled(signal);
  const check = crc32(data).toString(16).padStart(8, "0");
  await card(client, "file.finish", { path, size: data.length, check, ...(restore && { restore: true }) });
}

/** Small letters, digits and "-". "program" when the name has none of the first two (D-029 point 7). */
export function folderName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, LONGEST_NAME) || "program";
}

/** The project's own slot, otherwise a new folder with the lowest free number. */
export function chooseSlot(slots: SlotInfo[], project: string, name: string): { slot: number; folder: string } {
  const mine = slots.filter((s) => s.project === project).sort((a, b) => a.slot - b.slot)[0];
  if (mine) return { slot: mine.slot, folder: mine.folder };
  const used = new Set(slots.map((s) => s.slot));
  let slot = 1;
  while (used.has(slot)) slot++;
  if (slot > 99) throw new HubError("no-free-slot");
  return { slot, folder: `${String(slot).padStart(2, "0")}-${folderName(name)}` };
}

export type SaveOptions = Pick<WriteOptions, "signal" | "onProgress"> & { onNewSlot?: (folder: string) => void };

export function saveProgram(client: HubClient, { project, name, icon, program, web = {} }: ProgramToSave, options: SaveOptions = {}): Promise<{ slot: number; folder: string }> {
  // The hub sends a page's files packed to the phone.
  const pages = Object.entries(web).map(([file, data]) => [`web/${file}.gz`, gzipSync(data)] as const);
  return putProgram(client, { name, icon, project }, { ...(program && { "program.bin": program }), ...Object.fromEntries(pages) }, options);
}

/** `files`: by their names in the program's folder, without info.json. */
async function putProgram(
  client: HubClient,
  { project, name, icon }: Pick<ProgramToSave, "project" | "name" | "icon">,
  files: Record<string, Uint8Array>,
  options: SaveOptions,
): Promise<{ slot: number; folder: string }> {
  const slots = await listSlots(client);
  const target = chooseSlot(slots, project, name);
  if (!slots.some((s) => s.folder === target.folder)) options.onNewSlot?.(target.folder);
  const info = Buffer.from(JSON.stringify({ name, icon, project }));
  await writeFile(client, `/slots/${target.folder}/info.json`, info, { signal: options.signal });
  const { signal, onProgress } = options;
  // index.html is last: with it a page is complete.
  const all = Object.entries(files).sort(([a], [b]) => Number(a === `web/${PAGE}`) - Number(b === `web/${PAGE}`));
  const size = all.reduce((sum, [, data]) => sum + data.length, 0);
  let sent = 0;
  for (const [file, data] of all) {
    await writeFile(client, `/slots/${target.folder}/${file}`, data, { signal, onProgress: (part) => onProgress?.((sent + part * data.length) / size), packed: !file.endsWith(".gz") });
    sent += data.length;
  }
  return target;
}

const PAGE = "index.html.gz";

/** A whole program as one zip file, to keep, or for another hub. */
export async function readProgram(client: HubClient, folder: string, { signal, onProgress }: WriteOptions = {}): Promise<Uint8Array> {
  const found: { file: string; size: number }[] = [];
  const look = async (inside: string) => {
    for (const { name, size = 0, folder: isFolder } of await listFiles(client, `/slots/${folder}${inside && `/${inside}`}`)) {
      const file = inside ? `${inside}/${name}` : name;
      if (isFolder) await look(file);
      else found.push({ file, size });
    }
  };
  await look("");
  const all = found.reduce((sum, { size }) => sum + size, 0) || 1;
  const files: Record<string, Uint8Array> = {};
  let read = 0;
  for (const { file, size } of found) {
    files[file] = await readFile(client, `/slots/${folder}/${file}`, { signal, onProgress: (part) => onProgress?.((read + part * size) / all) });
    read += size;
  }
  return zipSync(files);
}

export interface ProgramFile {
  info: Pick<ProgramToSave, "project" | "name" | "icon">;
  files: Record<string, Uint8Array>;
}

/** Reads what `readProgram` made. */
export function openProgram(zip: Uint8Array): ProgramFile {
  try {
    const { "info.json": json, ...files } = unzip(zip);
    const { project, name, icon } = JSON.parse(Buffer.from(json!).toString()) as ProgramFile["info"];
    if (typeof project !== "string" || typeof name !== "string") throw new HubError("bad-program");
    checkProgram({ project, name, icon, program: files["program.bin"] ?? files[`web/${PAGE}`] });
    return { info: { project, name, icon }, files };
  } catch {
    throw new HubError("bad-program");
  }
}

/** Like "Save to robot": the program goes to its project's place, or to the lowest free one. */
export const addProgram = (client: HubClient, { info, files }: ProgramFile, options: SaveOptions = {}) => putProgram(client, info, files, options);

/** The name that the hub shows. The folder keeps its own, so the project still finds its slot. */
export async function renameSlot(client: HubClient, folder: string, name: string): Promise<void> {
  checkName(name);
  const path = `/slots/${folder}/info.json`;
  const info = JSON.parse(String(await readFile(client, path))) as object;
  await writeFile(client, path, Buffer.from(JSON.stringify({ ...info, name: name.trim() })));
}

/** Deletes a slot folder that got no program and no whole phone page. */
export async function removeUnfinished(client: HubClient, folder: string): Promise<void> {
  const files = await listFiles(client, `/slots/${folder}`);
  if (files.some((f) => f.name.toLowerCase() === "program.bin")) return;
  if (files.some((f) => f.name === "web") && (await listFiles(client, `/slots/${folder}/web`)).some((f) => f.name === PAGE)) return;
  await card(client, "file.delete", { path: `/slots/${folder}` });
}

/** Letters as people see them: an accent or a joined emoji is part of one. */
export const letterCount = (text: string) => [...new Intl.Segmenter().segment(text)].length;

export function checkProgram({ project, name, icon, program, web }: ProgramToSave): void {
  if (!project || !(program ?? web) || !(PROGRAM_ICONS as readonly string[]).includes(icon)) throw new HubError("bad-value");
  checkName(name);
}
function checkName(name: string): void {
  if (!name.trim() || letterCount(name) > LONGEST_NAME) throw new HubError("bad-name");
}

/** The hub's words for its screens, by language: "en" (D-029 point 23). */
export async function putLanguages(client: HubClient, copies: Record<string, Uint8Array>): Promise<void> {
  for (const [language, copy] of Object.entries(copies)) {
    const path = `/system/lang/${language}.json`;
    const there = await readFile(client, path).catch((error: HubError) => {
      if (error.code === "not-found") return undefined;
      throw error;
    });
    if (!there?.equals(copy)) await writeFile(client, path, copy, { restore: true });
  }
}

/** Is the card's pictures file there, and the same as the app's? */
export async function hasPictures(client: HubClient, copy: Uint8Array): Promise<boolean> {
  try {
    const reply = await card(client, "file.read", { path: PICTURES, from: 0 });
    const head = Buffer.from(String(reply.data), "base64").subarray(0, PICTURES_HEAD);
    return head.equals(copy.subarray(0, PICTURES_HEAD));
  } catch (error) {
    if ((error as HubError).code === "not-found") return false;
    throw error;
  }
}
