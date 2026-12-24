// What the screens show, and what the buttons do.
import { create } from "zustand";
import { everyNode, LiveRun, readPage, readProgram, toBlockMode, toCpp, type PhonePage, type Trouble } from "@mihawk/blocks";
import type { SavedProgram } from "@mihawk/blocks/editor";
import type { Messages } from "@mihawk/i18n";
import { errorKey, type HubState } from "../shared/hub";
import type { OpenedProject, ProjectEntry, ProjectMode, ProjectResult } from "../shared/project";

/** A sentence from the translation files. */
export interface Sentence {
  key: string;
  values?: Record<string, string | number>;
}
export interface Question {
  title: string;
  text?: string;
  words?: string; // asks for words
  ok?: string; // on the button, instead of "OK"
  answer(words: string | null): void;
}
interface App {
  hub: HubState;
  screen: "home" | "settings" | "files" | "editor";
  dialog?: "connect" | "new" | "compiler" | "save" | "hub-newer" | "hub-older" | "restore" | "test-drive";
  question?: Question;
  notice?: Sentence;
  projects?: ProjectEntry[];
  open?: OpenedProject;
  running?: "run" | "step";
  marked: string[]; // the blocks that run
  wrong: string[]; // blocks to change before Run
  button?: string; // the chosen button of a phone page
  monitor: string;
  newVersion?: string | null; // of the app
  gettingReady?: boolean; // the first program is compiled in the background
}
export const useApp = create<App>()(() => ({ hub: { status: "closed" }, screen: "home", marked: [], wrong: [], monitor: "" }));
const { setState: set, getState: get } = useApp;

export const connected = ({ status }: HubState) => status === "connected" || status === "silent";
export const say = (key: string, values?: Sentence["values"]) => set({ notice: { key, values } });
export const show = (dialog?: App["dialog"]) => set({ dialog });

const LONGEST_MONITOR = 20_000; // letters
const write = (text: string) => set(({ monitor }) => ({ monitor: (monitor + text).slice(-LONGEST_MONITOR) }));

let live: LiveRun | undefined;
let yesNo = { yes: "", no: "" };

let waits = false;
/** The hub's update waits until the app starts again (D-029 point 19). */
export const later = () => void (waits = true);

export function start(words: Messages["blocks"]): void {
  yesNo = { yes: words.yes, no: words.no };
  window.hub.onState((hub) => {
    const before = get().hub;
    set({ hub });
    if (live && !connected(hub)) live.lost();
    if (hub.update === before.update) return;
    if (hub.update === "hub-newer") show("hub-newer");
    // Updates need the cable. Without one, the app only asks when it can't use this hub.
    if (hub.update === "hub-older" && (hub.status === "needs-update" || (hub.via === "usb" && !waits))) show("hub-older");
  });
  void window.hub.state().then((hub) => set({ hub }));
  window.hub.onEvent((event) => live?.event(event));
  window.hub.onText(write);
  window.projects.onSaveError(({ error }) => say(`projects.errors.${error}`));
  void loadProjects();
  void window.version.newer().then((newVersion) => set({ newVersion }));
  // The compiler files are checked at every start (D-026).
  void compilerReady().then((ready) => (ready ? getReady() : show("compiler")));
}
/** Compiles a small program after the compiler files are installed, so the first save is quick (D-029 point 22). */
export async function getReady(): Promise<void> {
  // Most of the time there is nothing to do, and then nothing is shown.
  const later = setTimeout(() => set({ gettingReady: true }), 500);
  await window.compiler.getReady(toCpp(readProgram({ blocks: { blocks: [{ type: "when_run" }] } }), yesNo));
  clearTimeout(later);
  set({ gettingReady: false });
}
async function compilerReady(): Promise<boolean> {
  const status = await window.compiler.status();
  return status.ok && status.value.ready;
}

// ---- projects ----
const BOARD = "mihawk-hub"; // D-029 point 17
export async function loadProjects(): Promise<void> {
  const list = await window.projects.list();
  if (list.ok) set({ projects: list.value });
  else say(`projects.errors.${list.error}`);
}
/** "My robot 1", or the next number that isn't used (D-029 point 14). */
export async function newProject(mode: ProjectMode, nameOf: (number: number) => string): Promise<void> {
  await loadProjects();
  const used = (get().projects ?? []).flatMap(({ path, info }) => [info?.name, path.split(/[\\/]/).at(-1)!.replace(/\.[^.]+$/, "")]);
  let number = 1;
  while (used.includes(nameOf(number))) number++;
  const made = await window.projects.create({ name: nameOf(number), kit: 1, mode, board: BOARD });
  show();
  if (made.ok) edit(made.value);
  else say(`projects.errors.${made.error}`);
}
export async function openProject(path: string): Promise<void> {
  const opened = await window.projects.open(path);
  if (opened.ok) edit(opened.value);
  else say(`projects.errors.${opened.error}`);
}
export const renameProject = (path: string, name: string) => inList(window.projects.rename(path, name));
export const copyProject = (path: string) => inList(window.projects.copy(path));
export const removeProject = (path: string) => inList(window.projects.remove(path));
async function inList(work: Promise<ProjectResult<unknown>>): Promise<void> {
  const done = await work;
  await loadProjects();
  if (!done.ok) say(`projects.errors.${done.error}`);
}
const edit = (open: OpenedProject) => set({ open, screen: "editor", notice: undefined, monitor: "", wrong: [], button: undefined });

const BLOCKS_FILE = "blocks.json";
const bytes = (blocks: SavedProgram) => new TextEncoder().encode(JSON.stringify(blocks));

let renaming: Promise<void> | undefined;
function change(project: OpenedProject["project"]): void {
  set({ open: { path: get().open!.path, project } });
  if (!renaming) save(); // otherwise the file gets another path first
}
function save(): void {
  const { path, project } = get().open!;
  void window.projects.change(path, project).then((saved) => saved.ok || say(`projects.errors.${saved.error}`));
}
/** The file gets the new name too (D-029 point 17). */
export async function rename(name: string): Promise<void> {
  const { path, project } = get().open!;
  renaming = window.projects.rename(path, name).then((renamed) => {
    renaming = undefined;
    const now = get().open!.project;
    if (renamed.ok) set({ open: { path: renamed.value.path, project: { ...now, info: { ...now.info, name: renamed.value.project.info.name } } } });
    else say(`projects.errors.${renamed.error}`);
    if (now !== project) save();
  });
  await renaming;
}
export function savedBlocks(): SavedProgram | undefined {
  const file = get().open?.project.files[BLOCKS_FILE];
  return file && (JSON.parse(new TextDecoder().decode(file)) as SavedProgram);
}
export function changeBlocks(blocks: SavedProgram): void {
  const { project } = get().open!;
  set({ wrong: [] });
  change({ ...project, files: { ...project.files, [BLOCKS_FILE]: bytes(blocks) } });
}
const PAGE_FILE = "page.json";
export function savedPage(): PhonePage {
  const file = get().open?.project.files[PAGE_FILE];
  return file ? (JSON.parse(new TextDecoder().decode(file)) as PhonePage) : { buttons: [] };
}
export function changePage(page: PhonePage): void {
  const { project } = get().open!;
  set({ wrong: [], notice: undefined });
  change({ ...project, files: { ...project.files, [PAGE_FILE]: new TextEncoder().encode(JSON.stringify(page)) } });
}
/** What one button does. The buttons share their variables. */
export function changeButton(id: string, saved: SavedProgram): void {
  const page = savedPage();
  const buttons = page.buttons.map((button) => (button.id === id ? { ...button, blocks: saved.blocks?.blocks } : button));
  const others = JSON.stringify(buttons.filter((button) => button.id !== id));
  const here = saved.variables ?? [];
  const kept = (page.variables ?? []).filter((old) => !here.some((one) => one.id === old.id) && others.includes(JSON.stringify(old.id)));
  changePage({ buttons, variables: [...here, ...kept], ports: saved.ports });
}
/** There is no way back (D-029 point 2). */
export async function changeToBlockMode(): Promise<void> {
  await stop();
  const { info, files } = get().open!.project;
  const blocks = savedBlocks();
  change({ info: { ...info, mode: "block" }, files: blocks ? { ...files, [BLOCKS_FILE]: bytes(toBlockMode(blocks)) } : files });
}
export async function home(): Promise<void> {
  await stop();
  await renaming;
  await window.projects.flush(); // a save that fails says so by itself
  set({ screen: "home", open: undefined, notice: undefined });
  await loadProjects();
}

/** What is on the hub's card. */
export async function openFiles(): Promise<void> {
  show();
  if (get().screen === "editor") await home();
  set({ screen: "files", notice: undefined });
}

// ---- Run, Step and Stop ----
/** The program. Undefined after saying what is wrong with it. */
function checkedProgram() {
  const program = readProgram(savedBlocks() ?? {});
  const [problem] = program.problems;
  if (!problem) return program;
  set({ wrong: problem.blocks });
  if (problem.kind === "two-sensors") say("editor.twoSensors", { port: problem.port! });
  else say(problem.kind === "no-start" ? "editor.noStart" : "editor.tooManyStarts");
  return undefined;
}

const tell = ({ error, message, values }: Trouble) => {
  if (error === "stuck") say("hub.turnStuck");
  else say(`hub.errors.${errorKey(error as Parameters<typeof errorKey>[0], message, values)}`);
};

export async function run(stepping: boolean): Promise<void> {
  const { running, hub } = get();
  if (running) {
    if (!stepping) return;
    live?.step();
    return set({ running: "step" });
  }
  if (!connected(hub)) return show("connect");
  const program = checkedProgram();
  if (!program) return;
  set({ running: stepping ? "step" : "run", notice: undefined, monitor: "" });
  // A program that runs on the hub makes room first (D-028 point 17).
  if (hub.hub?.mode === "program") {
    const back = await window.hub.restart();
    if (!get().running) return; // stopped meanwhile
    if (!back.ok) {
      set({ running: undefined });
      return say(`hub.errors.${back.error}`);
    }
  }
  live = new LiveRun(
    program,
    {
      hub: { request: (message, values) => window.hub.request(message as never, values), perform: (message, values) => window.hub.perform(message as never, values) },
      words: yesNo,
      onBlocks: (marked) => set({ marked }),
      onWrite: (line) => write(`${line}\n`),
      onTrouble: tell,
      onEnd: (trouble) => {
        live = undefined;
        set({ running: undefined, marked: [] });
        if (trouble) tell(trouble);
      },
    },
    stepping,
  );
  live.start();
}
export async function stop(): Promise<void> {
  if (live) await live.stop();
  else set({ running: undefined });
}

/** False after saying what is wrong with the phone page. */
function checkedPage(): boolean {
  const { buttons, problems } = readPage(savedPage());
  const [problem] = problems;
  if (!buttons.length) say("phone.noButtons");
  else if (problem) {
    const button = buttons.find(({ pressed, letGo }) => [...everyNode([...pressed, ...letGo])].some(({ id }) => problem.blocks.includes(id)));
    set({ wrong: problem.blocks, button: button?.id });
    say("phone.twoSensors", { port: problem.port! });
  } else return true;
  return false;
}

export async function saveToRobot(): Promise<void> {
  if (get().open?.project.info.mode === "phone") {
    // A phone page isn't compiled.
    if (checkedPage()) show(connected(get().hub) ? "save" : "connect");
    return;
  }
  if (!checkedProgram()) return;
  if (!(await compilerReady())) return show("compiler"); // D-026
  show(connected(get().hub) ? "save" : "connect");
}

/** Makes the program file for the hub from the blocks. */
export const compileBlocks = () => window.compiler.compile(toCpp(readProgram(savedBlocks() ?? {}), yesNo));

/** Asks in our own window: Electron has no `prompt`. */
export const ask = (title: string, { text, words, ok }: Pick<Question, "text" | "words" | "ok"> = {}) =>
  new Promise<string | null>((done) => {
    const answer = (value: string | null) => {
      set({ question: undefined });
      done(value);
    };
    set({ question: { title, text, words, ok, answer } });
  });
