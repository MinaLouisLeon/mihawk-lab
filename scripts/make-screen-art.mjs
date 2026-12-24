#!/usr/bin/env node
// Turns the drawings in firmware/art/ and the Manrope font into C files for the hub screen (D-028).
// The C files are committed, so this only runs again when a drawing or a font size changes.
//
//   firmware/art/programs/*.svg   program icons, 100 x 100 around the middle; made in two sizes
//   firmware/art/faces/*.svg      the faces; the part that blinks is in its own file, *-eyes.svg
//   firmware/art/screens/*.svg    pictures for the other screens, drawn on the whole 240 x 240 screen
//
// Usage: pnpm firmware:art

import { Resvg } from "@resvg/resvg-js";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const art = join(root, "firmware", "art");
const out = join(root, "firmware", "libraries", "MihawkScreens", "src", "art");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// ---- Fonts: English and the other Western European letters ----
const require = createRequire(import.meta.url);
const manrope = dirname(require.resolve("@fontsource/manrope/package.json"));
const converter = require.resolve("lv_font_conv/lv_font_conv.js");
const LETTERS = "0x20-0x7E,0xA1-0xFF,0x152-0x153,0x2019,0x2026,0x20AC";
// One step bolder than the drawings: letters look thinner on the small screen.
const fonts = [
  { name: "mihawk_small", weight: 700, size: 17, range: LETTERS },
  { name: "mihawk_text", weight: 800, size: 21, range: LETTERS },
  { name: "mihawk_title", weight: 800, size: 25, range: LETTERS },
  { name: "mihawk_value", weight: 800, size: 36, range: "0x20,0x25,0x30-0x39,0x63,0x6D" }, // digits, "cm" and "%"
  { name: "mihawk_number", weight: 800, size: 60, range: "0x30-0x39,0xB0" }, // digits and the degree sign
  { name: "mihawk_huge", weight: 800, size: 78, range: "0x30-0x39" },
];
for (const { name, weight, size, range } of fonts) {
  const file = join(out, `${name}.c`);
  execFileSync(process.execPath, [
    converter, "--font", join(manrope, "files", `manrope-latin-${weight}-normal.woff`), "-r", range,
    "--size", String(size), "--bpp", "4", "--format", "lvgl", "--lv-include", "lvgl.h", "--lv-font-name", name, "-o", file,
  ]);
  // The tool writes the full command, with this computer's folders, into the file.
  const text = readFileSync(file, "utf8").replace(/^ \* Opts:.*$/m, ` * Manrope ${weight} (OFL-1.1), made by scripts/make-screen-art.mjs`);
  writeFileSync(file, text);
}

// ---- Pictures: 16 colours each, half a byte per pixel ----
const COLOURS = 16;

/** Draws an SVG; returns only the part that isn't empty, with its place on the screen. */
function draw(file, width) {
  const image = new Resvg(readFileSync(file, "utf8"), { fitTo: { mode: "width", value: width } }).render();
  const px = image.pixels;
  let [x1, y1, x2, y2] = [image.width, image.height, -1, -1];
  for (let y = 0; y < image.height; y++)
    for (let x = 0; x < image.width; x++)
      if (px[(y * image.width + x) * 4 + 3] > 7) {
        x1 = Math.min(x1, x);
        y1 = Math.min(y1, y);
        x2 = Math.max(x2, x);
        y2 = Math.max(y2, y);
      }
  const w = x2 - x1 + 1;
  const h = y2 - y1 + 1;
  const points = [];
  for (let y = y1; y <= y2; y++)
    for (let x = x1; x <= x2; x++) points.push([...px.subarray((y * image.width + x) * 4, (y * image.width + x) * 4 + 4)]);
  return { x: x1, y: y1, w, h, points };
}

const distance = (a, b) => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0);
const nearest = (p, palette) => palette.reduce((best, c, i) => (distance(p, c) < distance(p, palette[best]) ? i : best), 0);

/** Picks the 16 colours: the common ones first, then moves them to fit the soft edges. Colour 0 is empty. */
function choosePalette(points) {
  const counts = new Map();
  for (const p of points) if (p[3] > 7) counts.set(p.join(), (counts.get(p.join()) ?? 0) + 1);
  const colours = [...counts].map(([k, n]) => ({ p: k.split(",").map(Number), n })).sort((a, b) => b.n - a.n);
  const palette = [[0, 0, 0, 0]];
  while (palette.length < COLOURS && palette.length <= colours.length) {
    // the colour that is worst served so far
    let best = colours[0];
    let worst = -1;
    for (const c of colours) {
      const d = Math.min(...palette.map((q) => distance(c.p, q))) * c.n;
      if (d > worst) [best, worst] = [c, d];
    }
    if (worst <= 0) break;
    palette.push([...best.p]);
  }
  for (let round = 0; round < 12; round++) {
    const sums = palette.map(() => [0, 0, 0, 0, 0]);
    for (const { p, n } of colours) {
      const s = sums[nearest(p, palette)];
      p.forEach((v, i) => (s[i] += v * n));
      s[4] += n;
    }
    for (let i = 1; i < palette.length; i++) if (sums[i][4]) palette[i] = sums[i].slice(0, 4).map((v) => v / sums[i][4]);
  }
  return palette;
}

const pictures = [];
function addPicture(name, file, width) {
  const { x, y, w, h, points } = draw(file, width);
  const palette = choosePalette(points);
  const bytes = [];
  for (let i = 0; i < COLOURS; i++) {
    const [r, g, b, a] = palette[i] ?? [0, 0, 0, 0];
    // resvg gives colours already multiplied by their transparency; LVGL wants them plain
    const plain = (v) => (a ? Math.min(255, Math.round((v * 255) / a)) : 0);
    bytes.push(plain(b), plain(g), plain(r), Math.round(a));
  }
  const stride = (w + 1) >> 1;
  for (let row = 0; row < h; row++)
    for (let col = 0; col < stride; col++) {
      const at = row * w + col * 2;
      const left = nearest(points[at], palette);
      const right = col * 2 + 1 < w ? nearest(points[at + 1], palette) : 0;
      bytes.push((left << 4) | right);
    }
  const rows = [];
  for (let i = 0; i < bytes.length; i += 32) rows.push(`  ${bytes.slice(i, i + 32).join(",")},`);
  pictures.push({
    name,
    bytes: bytes.length,
    code: `static const LV_ATTRIBUTE_MEM_ALIGN uint8_t ${name}_data[] = {\n${rows.join("\n")}\n};
const mihawk_picture_t ${name} = {
  {.header = {.magic = LV_IMAGE_HEADER_MAGIC, .cf = LV_COLOR_FORMAT_I4, .w = ${w}, .h = ${h}, .stride = ${stride}},
   .data_size = sizeof(${name}_data), .data = ${name}_data}, ${x}, ${y}};`,
  });
}

const svgs = (folder) => readdirSync(join(art, folder)).filter((f) => f.endsWith(".svg")).sort();
const cName = (kind, file) => `${kind}_${basename(file, ".svg").replaceAll("-", "_")}`;
const programs = svgs("programs");
for (const f of programs) {
  addPicture(cName("icon", f), join(art, "programs", f), 100);
  addPicture(`${cName("icon", f)}_side`, join(art, "programs", f), 66); // the neighbours at the edges
}
for (const f of svgs("faces")) addPicture(cName("face", f), join(art, "faces", f), 240);
for (const f of svgs("screens")) addPicture(cName("picture", f), join(art, "screens", f), 240);

const note = "// Made by scripts/make-screen-art.mjs from firmware/art/. Don't edit: change the drawings instead.\n";
writeFileSync(
  join(out, "pictures.h"),
  `${note}#pragma once
#include <lvgl.h>

#ifdef __cplusplus
extern "C" {
#endif

// A picture and its place: on the screen, or inside its 100 x 100 (side: 66 x 66) icon square.
typedef struct {
  lv_image_dsc_t image;
  int16_t x, y;
} mihawk_picture_t;

${pictures.map((p) => `extern const mihawk_picture_t ${p.name};`).join("\n")}

// Program icons by the name in the program's info.json.
typedef struct {
  const char *name;
  const mihawk_picture_t *big, *side;
} mihawk_icon_t;
extern const mihawk_icon_t mihawk_icons[];
extern const int mihawk_icon_count;

// The faces, in the order of FACE_NAMES in Scene.h.
typedef struct {
  const mihawk_picture_t *still, *eyes;  // eyes: the part that blinks, or NULL
} mihawk_face_t;
extern const mihawk_face_t mihawk_faces[];

${fonts.map((f) => `extern const lv_font_t ${f.name};`).join("\n")}

#ifdef __cplusplus
}
#endif
`,
);
writeFileSync(join(out, "pictures.c"), `${note}#include "pictures.h"\n\n${pictures.map((p) => p.code).join("\n\n")}\n`);
// In the order of the Kit 1 robots (D-018), but the car comes first: it is shown for an unknown name.
const ORDER = ["car", "hello", "obstacle", "line", "pet", "radar", "gripper", "dance", "remote", "trophy"];
const chooser = ORDER.map((n) => `${n}.svg`);
// "phone" is the Launcher's own last item, so learners can't choose it.
const extra = programs.filter((f) => f !== "phone.svg" && !chooser.includes(f));
if (extra.length) throw new Error(`Add to ORDER: ${extra.join(", ")}`);
writeFileSync(
  join(out, "icons.c"),
  `${note}#include "pictures.h"

const mihawk_icon_t mihawk_icons[] = {
${chooser.map((f) => `  {"${basename(f, ".svg")}", &${cName("icon", f)}, &${cName("icon", f)}_side},`).join("\n")}
};
const int mihawk_icon_count = ${chooser.length};
`,
);
const names = readFileSync(join(out, "..", "Scene.h"), "utf8").match(/FACE_NAMES\[\] = \{([^}]*)\}/)[1].match(/\w+/g);
const drawn = svgs("faces").map((f) => basename(f, ".svg"));
writeFileSync(
  join(out, "faces.c"),
  `${note}#include "pictures.h"

const mihawk_face_t mihawk_faces[] = {
${names.map((n) => `  {&face_${n}, ${drawn.includes(`${n}-eyes`) ? `&face_${n}_eyes` : "NULL"}},  // ${n}`).join("\n")}
};
`,
);
for (const p of pictures) console.log(`${p.name.padEnd(24)} ${String(p.bytes).padStart(6)} bytes`);
