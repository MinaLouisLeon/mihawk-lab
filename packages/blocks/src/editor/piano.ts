// The small piano: 13 keys, C4 to C5 (D-029 point 3).
import { MOST_NOTES, NOTES, readMelody, writeMelody, type Melody } from "../spec.js";
import type { BlockWords } from "./words.js";

let audio: AudioContext | undefined;
/** Plays a note in the app, so the learner hears it. Returns what ends it. */
function sing(note: string, after = 0, ms?: number): () => void {
  audio ??= new AudioContext();
  const start = audio.currentTime + after / 1000;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = 261.63 * 2 ** (NOTES.indexOf(note as (typeof NOTES)[number]) / 12);
  volume.gain.setValueAtTime(0.25, start);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(start);
  const end = (at: number) => {
    volume.gain.setTargetAtTime(0, at, 0.02);
    oscillator.stop(at + 0.15);
  };
  if (ms !== undefined) end(start + ms / 1000);
  return () => end(audio!.currentTime);
}

const make = (tag: string, name: string, text = "") => Object.assign(document.createElement(tag), { className: name, textContent: text });

function keys(names: boolean, down: (note: string) => void, up: () => void): HTMLElement {
  const piano = make("div", "mihawkPiano");
  piano.dir = "ltr"; // low notes are always on the left
  let white = 0;
  for (const note of NOTES) {
    const black = note.includes("#");
    const key = make("button", black ? "mihawkKey black" : "mihawkKey", names && !black ? note : "") as HTMLButtonElement;
    key.type = "button";
    key.dataset.note = note;
    key.setAttribute("aria-label", note);
    if (black) key.style.left = `${white * 34 - 11}px`;
    else white++;
    key.addEventListener("pointerdown", (event) => {
      key.setPointerCapture(event.pointerId);
      down(note);
    });
    key.addEventListener("pointerup", up);
    key.addEventListener("pointercancel", up);
    // With the keyboard: Enter or Space plays a short note.
    key.addEventListener("click", (event) => {
      if (event.detail) return;
      down(note);
      setTimeout(up, 250);
    });
    piano.append(key);
  }
  return piano;
}

/** Choosing one note. */
export function notePiano(chosen: string, names: boolean, choose: (note: string) => void): HTMLElement {
  let end = () => {};
  const mark = (note: string) => piano.querySelectorAll<HTMLElement>("button").forEach((key) => key.classList.toggle("on", key.dataset.note === note));
  const piano = keys(
    names,
    (note) => {
      end();
      end = sing(note);
      mark(note);
      choose(note);
    },
    () => (end(), (end = () => {})),
  );
  mark(chosen);
  return piano;
}

const SHORTEST_MS = 50;
const LONGEST_REST_MS = 2000;

/** Recording a melody: how long each key is held, and the silence between two keys. */
export function melodyPiano(recorded: string, names: boolean, words: BlockWords, change: (melody: string) => void): { element: HTMLElement; close(): void } {
  let melody: Melody = readMelody(recorded);
  let playing: (() => void)[] = [];
  let held: { note: string; since: number; end(): void } | undefined;
  let letGo: number | undefined;
  const element = make("div", "mihawkMelody");
  const count = make("span", "mihawkCount");
  const show = () => {
    const played = melody.filter(([note]) => note !== "-").length;
    count.textContent = played ? words.notes.replace("{count}", `${played}`) : words.noNotes;
    listen.disabled = again.disabled = !melody.length;
  };
  const quiet = () => {
    playing.forEach((end) => end());
    playing = [];
  };
  const up = () => {
    if (!held) return;
    held.end();
    melody.push([held.note, Math.max(SHORTEST_MS, Math.round(performance.now() - held.since))]);
    held = undefined;
    letGo = performance.now();
    change(writeMelody(melody));
    show();
  };
  const down = (note: string) => {
    up();
    quiet();
    if (melody.length >= MOST_NOTES) return;
    const rest = letGo === undefined ? 0 : Math.round(performance.now() - letGo);
    if (rest >= SHORTEST_MS && melody.length < MOST_NOTES - 1) melody.push(["-", Math.min(rest, LONGEST_REST_MS)]);
    held = { note, since: performance.now(), end: sing(note) };
  };
  const listen = make("button", "mihawkButton", words.listen) as HTMLButtonElement;
  listen.type = "button";
  listen.addEventListener("click", () => {
    quiet();
    let after = 0;
    for (const [note, ms] of melody) {
      if (note !== "-") playing.push(sing(note, after, ms));
      after += ms;
    }
  });
  const again = make("button", "mihawkButton", words.again) as HTMLButtonElement;
  again.type = "button";
  again.addEventListener("click", () => {
    quiet();
    melody = [];
    letGo = undefined;
    change("");
    show();
  });
  const row = make("div", "mihawkRow");
  row.append(listen, again, count);
  element.append(keys(names, down, up), row);
  show();
  return { element, close: () => (up(), quiet()) };
}
