// The white pictures of Picture mode. Approved in docs/design/app/12-blocks-picture-mode.png and drawn
// the same way in docs/design/app/draw_blocks.py. New here, not in that picture: the ten faces and the four values.
import { COLOURS, type BlockType, type Category } from "../spec.js";

const line = (d: string, width = 10) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
const words = (text: string, size = 34) => `<text y="${size / 2.8}" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="${size}" font-weight="800" fill="#fff">${text}</text>`;
const flipped = (picture: string) => `<g transform="scale(-1 1)">${picture}</g>`;
const robot = (colour: string, more: string, x = 0, y = 0) =>
  `<g transform="translate(${x} ${y})"><rect x="-20" y="-16" width="40" height="34" rx="9" fill="#fff"/><circle cx="-8" cy="-1" r="5" fill="${colour}"/><circle cx="8" cy="-1" r="5" fill="${colour}"/></g>${more}`;

const TURN = line("M-28 30 V0 A24 24 0 0 1 -4 -22 H24 M6 -42 L28 -22 L6 -2");
const CURVE = line("M-14 4 C-12 -14 4 -24 26 -24 M10 -42 L28 -24 L10 -6") + line("M-15 20 V24 M-15 38 V42", 9);
const RING = `<circle r="38" fill="none" stroke="#fff" stroke-width="8"/>`;
const face = (eyes: string, mouth: string) => `<circle r="34" fill="none" stroke="#fff" stroke-width="8"/>${eyes}${line(mouth, 8)}`;
const EYES = dot(-13, -9, 6) + dot(13, -9, 6);
const heart = (x: number) => `<path d="M${x} -1 l-8 -8 a5 5 0 0 1 8 -7 a5 5 0 0 1 8 7 Z" fill="#fff"/>`;

type Picture = string | Record<string, string>;
const { start, control } = COLOURS;
/** Viewed from -50 to 50. More than one: the block's choices. */
const PICTURES: Partial<Record<BlockType, Picture>> = {
  when_run: `<path d="M-24 -32 L34 0 L-24 32 Z" fill="#fff"/>`,
  when_button: { left: RING + line("M10 -16 L-10 0 L10 16", 9), ok: RING + words("OK"), right: RING + line("M-10 -16 L10 0 L-10 16", 9) },
  when_moved: {
    shake: robot(start, line("M-34 -22 L-42 -8 L-32 4 L-42 20", 7) + line("M34 -22 L42 -8 L32 4 L42 20", 7)),
    pickup: robot(start, line("M-30 40 H30", 7) + line("M0 -26 V-46 M-12 -36 L0 -48 L12 -36", 7), 0, 8),
    bump: robot(start, line("M42 -40 V40", 9) + line("M22 -28 L14 -40 M22 28 L14 40", 7), -10),
  },
  move_forward: line("M0 32 V-28 M-24 -6 L0 -30 L24 -6"),
  move_back: line("M0 -32 V28 M-24 6 L0 30 L24 6"),
  turn_right: TURN,
  turn_left: flipped(TURN),
  drive_way: {
    forward: line("M0 -4 V-34 M-20 -16 L0 -36 L20 -16") + line("M0 14 V20 M0 34 V40", 9),
    back: line("M0 4 V34 M-20 16 L0 36 L20 16") + line("M0 -14 V-20 M0 -34 V-40", 9),
    curve_left: flipped(CURVE),
    curve_right: CURVE,
  },
  stop_driving: `<rect x="-28" y="-28" width="56" height="56" rx="10" fill="#fff"/>`,
  turn_servo: `<rect x="-34" y="4" width="52" height="34" rx="6" fill="#fff"/>${dot(-8, 2, 11)}${line("M-8 0 L22 -30", 12)}${line("M-40 -18 A36 36 0 0 1 -14 -38", 6)}`,
  show_face: {
    happy: face(EYES, "M-16 12 Q0 28 16 12"),
    calm: face(EYES, "M-13 14 H13"),
    laughing: face(line("M-20 -7 Q-13 -16 -6 -7 M6 -7 Q13 -16 20 -7", 6), "M-15 8 H15 Q12 24 0 24 Q-12 24 -15 8 Z"),
    sad: face(EYES, "M-14 20 Q0 6 14 20"),
    angry: face(EYES + line("M-22 -22 L-7 -15 M22 -22 L7 -15", 6), "M-13 18 Q0 8 13 18"),
    surprised: face(EYES, "M-6 13 A6 7 0 1 1 6 13 A6 7 0 1 1 -6 13"),
    sleepy: face(line("M-20 -9 H-7 M7 -9 H20", 6), "M-8 14 H8"),
    love: face(heart(-13) + heart(13), "M-14 12 Q0 25 14 12"),
    dizzy: face(line("M-19 -15 L-7 -3 M-7 -15 L-19 -3 M7 -15 L19 -3 M19 -15 L7 -3", 5), "M-14 16 Q-7 8 0 15 Q7 22 14 14"),
    wink: face(dot(-13, -9, 6) + line("M6 -9 H20", 6), "M-14 12 Q0 26 14 12"),
  },
  show_value: {
    distance: RING + line("M-22 0 H22 M-14 -9 L-23 0 L-14 9 M14 -9 L23 0 L14 9", 7),
    line: RING + line("M-20 12 H20", 10) + line("M0 -20 V-4", 6),
    motion: RING + `<g transform="scale(.55) translate(2 6)">${TURN}</g>`,
    battery: RING + `<rect x="-20" y="-12" width="36" height="24" rx="5" fill="none" stroke="#fff" stroke-width="6"/><rect x="17" y="-5" width="6" height="10" fill="#fff"/><rect x="-13" y="-5" width="14" height="10" fill="#fff"/>`,
  },
  show_radar: line("M-42 24 A42 42 0 0 1 42 24 Z", 7) + line("M0 24 L22 -10", 7) + dot(-14, 0, 6),
  play_note: line("M-8 22 V-28 L26 -34 V14") + dot(-20, 24, 13) + dot(14, 17, 13),
  play_melody: line("M-36 22 V-20 L-8 -26 V16", 8) + dot(-43, 24, 9) + dot(-15, 18, 9) + line("M26 26 V-18 M26 -18 L38 -8", 8) + dot(18, 28, 9),
  wait: `<circle r="34" fill="none" stroke="#fff" stroke-width="8"/>${line("M0 -18 V2 L14 10", 8)}`,
  repeat: line("M26 -20 A33 33 0 1 0 33 6", 9) + line("M30 -40 V-18 H8", 9),
  forever: line("M0 0 C-14 -24 -40 -20 -40 0 C-40 20 -14 24 0 0 C14 -24 40 -20 40 0 C40 20 14 24 0 0 Z", 9),
  wait_until_sees: {
    near: robot(control, line("M40 -36 V36", 9) + line("M16 -10 Q22 0 16 10 M25 -16 Q34 0 25 16", 6), -24),
    not_near: robot(control, line("M40 -36 V36", 9) + line("M16 -14 L30 14 M30 -14 L16 14", 7), -24),
    line: robot(control, line("M-40 32 H40", 10), 0, -14),
    no_line: robot(control, line("M-40 32 H-22 M22 32 H40", 10) + line("M-9 24 L9 42 M9 24 L-9 42", 7), 0, -14),
  },
};
export const ICON = 36; // the size on a block

export const pictureUrl = (picture: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100">${picture}</svg>`)}`;

export function pictureOf(type: BlockType, choice?: string): string {
  const picture = PICTURES[type]!;
  return pictureUrl(typeof picture === "string" ? picture : picture[choice!]!);
}

/** On the round category buttons of Picture mode. */
export const categoryPicture = (category: Category): string => {
  const types: Partial<Record<Category, [BlockType, string?]>> = {
    start: ["when_run"],
    move: ["move_forward"],
    servo: ["turn_servo"],
    face: ["show_face", "happy"],
    sound: ["play_note"],
    control: ["repeat"],
  };
  return pictureOf(...types[category]!);
};
