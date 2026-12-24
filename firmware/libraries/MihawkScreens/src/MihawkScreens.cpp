#include "MihawkScreens.h"
#include <lvgl.h>
#include <initializer_list>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "art/pictures.h"

namespace MihawkScreens {

// The company website's colours, darkened for a small bright screen.
// The two blues are picked from the colours the screen really has (RGB565); others turn greenish.
#define DEEP lv_color_hex(0x081421)
#define SOFT lv_color_hex(0x203048)
#define EDGE lv_color_hex(0x45526a)
#define GOLD lv_color_hex(0xd9b653)
#define MINT lv_color_hex(0xa8d5ba)
#define IVORY lv_color_hex(0xf6f4ee)
#define MIST lv_color_hex(0x9aa3b5)
#define RED lv_color_hex(0xe8604f)
#define PORT_BLUE lv_color_hex(0x2f6fd6)
#define WHITE lv_color_hex(0xffffff)

static const int MIDDLE = SIZE / 2;

static lv_obj_t *root;
static lv_obj_t *ring;
static Scene shown;  // NONE: another screen is on
static int lift;     // without its picture, the words of a screen move up to the middle

// ---- Small helpers ----

static void place(lv_obj_t *o, int x, int y, int w, int h) {
  lv_obj_set_pos(o, x, y);
  lv_obj_set_size(o, w, h);
}

static lv_obj_t *box(lv_obj_t *parent, int x, int y, int w, int h, int round, lv_color_t colour) {
  lv_obj_t *o = lv_obj_create(parent);
  lv_obj_set_scrollable(o, false);
  place(o, x, y, w, h);
  lv_obj_set_style_radius(o, round, 0);
  lv_obj_set_style_bg_color(o, colour, 0);
  lv_obj_set_style_bg_opa(o, LV_OPA_COVER, 0);
  return o;
}

static int root2(int v) {
  int r = 0;
  while ((r + 1) * (r + 1) <= v) r++;
  return r;
}

// How wide a text may be at this height of the round glass, with a small edge. Inside the ring if there is one.
static int roomAt(int top, int bottom) {
  const int a = LV_ABS(top - MIDDLE), b = LV_ABS(bottom - MIDDLE);
  const int far = LV_MAX(a, b), radius = MIDDLE - (ring ? 18 : 5);
  return far >= radius ? 0 : 2 * root2(radius * radius - far * far);
}

static void setWords(lv_obj_t *label, const char *words) {
  const int room = (int)(intptr_t)lv_obj_get_user_data(label);
  lv_point_t size;
  lv_text_get_size(&size, words, lv_obj_get_style_text_font(label, LV_PART_MAIN), 0, 0, LV_COORD_MAX, LV_TEXT_FLAG_NONE);
  // A text that is too long ends in dots.
  lv_obj_set_width(label, LV_MIN(size.x + 1, room));
  lv_obj_set_x(label, MIDDLE - LV_MIN(size.x + 1, room) / 2);
  lv_label_set_text(label, words);
}

// A text in the middle, standing on the line `y`, as in the drawings.
static lv_obj_t *words(int y, const char *text, const lv_font_t *font, lv_color_t colour = IVORY) {
  y -= lift;
  lv_obj_t *label = lv_label_create(root);
  const int top = y - (font->line_height - font->base_line);
  lv_obj_set_style_text_font(label, font, 0);
  lv_obj_set_style_text_color(label, colour, 0);
  lv_obj_set_style_text_align(label, LV_TEXT_ALIGN_CENTER, 0);
  lv_label_set_long_mode(label, LV_LABEL_LONG_MODE_DOTS);
  lv_obj_set_height(label, font->line_height);
  lv_obj_set_y(label, top);
  // Small letters reach neither the top nor the bottom of the line.
  lv_obj_set_user_data(label, (void *)(intptr_t)roomAt(y - font->line_height / 2, y));
  setWords(label, text);
  return label;
}

static const int NAME_REST_MS = 1200, NAME_SPEED = 30;  // pixels per second, slow enough to read

// A name that is too long slides to its end and back, with a rest at both ends. One that fits stays still.
static lv_obj_t *programName(int y, const char *name) {
  static lv_anim_t rest;
  lv_anim_init(&rest);
  lv_anim_set_delay(&rest, NAME_REST_MS);
  lv_anim_set_repeat_delay(&rest, NAME_REST_MS);
  lv_anim_set_reverse_delay(&rest, NAME_REST_MS);
  lv_anim_set_repeat_count(&rest, LV_ANIM_REPEAT_INFINITE);
  lv_obj_t *label = words(y, name, &mihawk_text);
  lv_obj_set_style_anim(label, &rest, 0);
  lv_obj_set_style_anim_duration(label, lv_anim_speed(NAME_SPEED), 0);
  lv_label_set_long_mode(label, LV_LABEL_LONG_MODE_SCROLL);
  return label;
}

// ---- Pictures from the card (made by scripts/make-screen-art.mjs) ----

// The picture's place on the screen, or inside its icon square.
struct Place {
  uint16_t w, h;
  int16_t x, y;
  uint32_t from;
  uint32_t size() const { return 64 + (w + 1) / 2 * h; }  // 16 colours, then half a byte per pixel
};
static Place places[NO_PICTURE];
static PictureFile *file;  // nullptr: no card, or no pictures on it

// Only the pictures on the screen are in memory.
struct Loaded {
  lv_image_dsc_t image;
  int users;
  uint8_t *data() { return reinterpret_cast<uint8_t *>(this + 1); }
};
static Loaded *loaded[NO_PICTURE];

bool setPictures(PictureFile *f) {
  file = nullptr;
  struct {
    char name[4];
    uint32_t layout, check;
    uint16_t count, zero;
  } head;
  if (!f || !f->read(0, &head, sizeof(head)) || memcmp(head.name, "MPIC", 4) || head.layout != PICTURES_LAYOUT || head.count != NO_PICTURE) return false;
  if (!f->read(sizeof(head), places, sizeof(places))) return false;
  for (const Place &p : places)
    if (!p.w || !p.h || p.w > SIZE || p.h > SIZE) return false;
  file = f;
  if (shown.kind == Scene::FACE) shown.kind = Scene::NONE;  // it may have said "Insert card"
  return true;
}
bool havePictures() { return file; }

static const lv_image_dsc_t *take(int p) {
  if (!loaded[p]) {
    if (!file) return nullptr;
    const uint32_t size = places[p].size();
    Loaded *l = static_cast<Loaded *>(malloc(sizeof(Loaded) + size));
    if (!l) return nullptr;
    if (!file->read(places[p].from, l->data(), size)) {
      free(l);
      return nullptr;
    }
    memset(l, 0, sizeof(*l));
    l->image.header.magic = LV_IMAGE_HEADER_MAGIC;
    l->image.header.cf = LV_COLOR_FORMAT_I4;
    l->image.header.w = places[p].w;
    l->image.header.h = places[p].h;
    l->image.header.stride = (places[p].w + 1) / 2;
    l->image.data_size = size;
    l->image.data = l->data();
    loaded[p] = l;
  }
  loaded[p]->users++;
  return &loaded[p]->image;
}

static void giveBack(int p) {
  if (p == NO_PICTURE || !loaded[p] || --loaded[p]->users) return;
  lv_image_cache_drop(&loaded[p]->image);
  free(loaded[p]);
  loaded[p] = nullptr;
}

// nullptr: the card can't be read.
static lv_obj_t *picture(lv_obj_t *parent, int p, int x = 0, int y = 0) {
  const lv_image_dsc_t *image = take(p);
  if (!image) return nullptr;
  lv_obj_t *o = lv_image_create(parent);
  lv_image_set_src(o, image);
  lv_obj_set_pos(o, x + places[p].x, y + places[p].y);
  lv_obj_add_event_cb(o, [](lv_event_t *e) { giveBack((int)(intptr_t)lv_event_get_user_data(e)); }, LV_EVENT_DELETE, (void *)(intptr_t)p);
  return o;
}

// The picture of a whole screen. Without it, the words below it move up by `without`.
static void mainPicture(int p, int without, int x = 0, int y = 0) {
  if (!picture(root, p, x, y)) lift = without;
}

static void button(int y, const char *text, int w, int h, lv_color_t colour, lv_color_t letters) {
  box(root, MIDDLE - w / 2, y - lift - h / 2, w, h, LV_RADIUS_CIRCLE, colour);
  words(y + 7, text, &mihawk_text, letters);
}

static void okButton(int y) { button(y, text(TEXT_OK), 62, 32, GOLD, DEEP); }

static void progressRing() {
  ring = lv_arc_create(root);
  place(ring, MIDDLE - 116, MIDDLE - 116, 233, 233);
  lv_obj_set_clickable(ring, false);
  lv_arc_set_rotation(ring, 270);
  lv_arc_set_bg_angles(ring, 0, 360);
  lv_arc_set_range(ring, 0, 100);
  lv_arc_set_value(ring, 0);
  for (lv_part_t part : {LV_PART_MAIN, LV_PART_INDICATOR}) {
    lv_obj_set_style_arc_width(ring, 9, part);
    lv_obj_set_style_arc_color(ring, part == LV_PART_MAIN ? SOFT : GOLD, part);
    lv_obj_set_style_arc_rounded(ring, true, part);
  }
}

static void clear() {
  lv_obj_clean(root);
  ring = nullptr;
  lift = 0;
  shown.kind = Scene::NONE;
}

// ---- Choosing a program ----

static const int TILE_Y = 105, TILE_BIG = 58, TILE_SMALL = 38, TILE_STEP = 112;
static const int TILES = 5;  // the middle one, a neighbour on each side, and one more on each side while sliding
static const int MOVE_MS = 180;
static const int DOTS = 9;  // more than this doesn't fit under the name

static struct {
  Items *items;
  int selected;
  int slide;  // how far the tiles still have to go, in 1/256 of a step
  lv_obj_t *all, *name, *dots;
  struct {
    lv_obj_t *circle, *icon;
    int shown;  // or NO_PICTURE
  } tiles[TILES];
  lv_obj_t *batteryCase, *batteryTip, *batteryFill;
} chooser;

static const mihawk_icon_t PHONE_ICON = {"phone", icon_phone, icon_phone_side};

static const mihawk_icon_t &findIcon(const char *name) {
  for (int i = 0; name && i < mihawk_icon_count; i++)
    if (!strcmp(name, mihawk_icons[i].name)) return mihawk_icons[i];
  return mihawk_icons[0];
}

static const mihawk_icon_t &iconAt(int index) {
  return index == chooser.items->count() ? PHONE_ICON : findIcon(chooser.items->item(index).icon);
}

static void drawTiles() {
  for (int t = 0; t < TILES; t++) {
    auto &tile = chooser.tiles[t];
    const int index = chooser.selected + t - TILES / 2;
    const int away = (t - TILES / 2) * 256 + chooser.slide;  // 0 = in the middle, 256 = a neighbour
    const int far = LV_MIN(LV_ABS(away), 256);
    const int x = MIDDLE + away * TILE_STEP / 256;
    const int radius = TILE_BIG - (TILE_BIG - TILE_SMALL) * far / 256;
    if (index < 0 || index > chooser.items->count() || x + radius < 0 || x - radius > SIZE) {
      lv_obj_set_hidden(tile.circle, true);
      continue;
    }
    lv_obj_set_hidden(tile.circle, false);
    const lv_opa_t strength = 255 - 115 * far / 256;
    place(tile.circle, x - radius, TILE_Y - radius, radius * 2, radius * 2);
    lv_obj_set_style_bg_opa(tile.circle, strength, 0);
    lv_obj_set_style_outline_opa(tile.circle, 255 - 255 * far / 256, 0);
    const mihawk_icon_t &icon = iconAt(index);
    const int want = far < 128 ? icon.big : icon.side;
    const int half = far < 128 ? 50 : 33;
    if (tile.shown != want) {
      const lv_image_dsc_t *image = take(want);
      lv_obj_set_hidden(tile.icon, !image);
      if (image) lv_image_set_src(tile.icon, image);
      giveBack(tile.shown);
      tile.shown = image ? want : NO_PICTURE;
    }
    lv_obj_set_pos(tile.icon, radius - half + places[want].x, radius - half + places[want].y);
    lv_obj_set_style_image_opa(tile.icon, strength, 0);
  }
}

static void drawName() {
  const bool phone = chooser.selected == chooser.items->count();
  setWords(chooser.name, phone ? text(TEXT_PHONE) : chooser.items->item(chooser.selected).name);
  // With many programs the dots show the ones around the selected one.
  const int count = chooser.items->count() + 1, shown = LV_MIN(count, DOTS);
  const int first = LV_CLAMP(0, chooser.selected - DOTS / 2, count - shown);
  lv_obj_clean(chooser.dots);
  for (int i = 0; i < shown; i++) {
    const bool here = first + i == chooser.selected;
    const int size = here ? 9 : 6;
    const int x2 = SIZE - (shown - 1) * 13 + i * 26;  // twice the middle of this dot
    box(chooser.dots, (x2 - size) / 2, 10 - size / 2, size, size, LV_RADIUS_CIRCLE, here ? GOLD : EDGE);
  }
}

static void slideTo(void *, int32_t v) {
  chooser.slide = v;
  drawTiles();
}

void choose(Items &items, int selected, Battery battery) {
  clear();
  chooser.items = &items;
  chooser.selected = selected;
  chooser.slide = 0;

  chooser.batteryCase = box(root, 106, 12, 28, 17, 5, DEEP);
  lv_obj_set_style_border_width(chooser.batteryCase, 2, 0);
  chooser.batteryTip = box(root, 135, 17, 3, 7, 1, MIST);
  chooser.batteryFill = box(root, 110, 16, 20, 9, 2, MIST);
  chooseBattery(battery);

  chooser.all = lv_obj_create(root);
  lv_obj_set_scrollable(chooser.all, false);
  place(chooser.all, 0, 0, SIZE, SIZE);
  for (auto &tile : chooser.tiles) {
    tile.circle = box(chooser.all, 0, 0, 10, 10, LV_RADIUS_CIRCLE, SOFT);
    lv_obj_set_style_outline_width(tile.circle, 4, 0);
    lv_obj_set_style_outline_pad(tile.circle, 3, 0);
    lv_obj_set_style_outline_color(tile.circle, GOLD, 0);
    tile.icon = lv_image_create(tile.circle);
    tile.shown = NO_PICTURE;
    lv_obj_add_event_cb(tile.icon, [](lv_event_t *e) { giveBack(*static_cast<int *>(lv_event_get_user_data(e))); }, LV_EVENT_DELETE, &tile.shown);
  }
  drawTiles();

  chooser.name = programName(200, "");
  chooser.dots = lv_obj_create(root);
  place(chooser.dots, 0, 210, SIZE, 20);
  drawName();
}

void chooseMove(int selected) {
  const int step = selected - chooser.selected;
  chooser.selected = selected;
  chooser.slide += step * 256;  // the tiles stay where they are, then slide
  drawTiles();
  drawName();
  lv_anim_t a;
  lv_anim_init(&a);
  lv_anim_set_var(&a, chooser.all);
  lv_anim_set_exec_cb(&a, slideTo);
  lv_anim_set_values(&a, chooser.slide, 0);
  lv_anim_set_duration(&a, MOVE_MS);
  lv_anim_set_path_cb(&a, lv_anim_path_ease_out);
  lv_anim_start(&a);
}

void chooseBattery(Battery battery) {
  const lv_color_t colour = battery.low ? GOLD : MIST;
  lv_obj_set_style_border_color(chooser.batteryCase, colour, 0);
  lv_obj_set_style_bg_color(chooser.batteryTip, colour, 0);
  lv_obj_set_style_bg_color(chooser.batteryFill, colour, 0);
  lv_obj_set_width(chooser.batteryFill, LV_MAX(20 * LV_MIN(battery.percent, 100) / 100, 2));
}

// ---- The other screens ----

void starting(const char *name, const char *icon) {
  clear();
  progressRing();
  mainPicture(findIcon(icon).big, 56, MIDDLE - 50, 98 - 50);
  programName(184, name);
}

void saving(const char *name, const char *icon) {
  clear();
  progressRing();
  mainPicture(findIcon(icon).big, 53, MIDDLE - 50, 88 - 50);
  programName(168, name);
  words(192, text(TEXT_DONT_UNPLUG), &mihawk_small, MIST);
}

void updating() {
  clear();
  progressRing();
  mainPicture(picture_updating, 53);
  words(168, text(TEXT_UPDATING), &mihawk_title);
  words(192, text(TEXT_DONT_SWITCH_OFF), &mihawk_small, MIST);
}

void progress(int percent) {
  if (ring) lv_arc_set_value(ring, percent);
}

static struct {
  int size;
  uint8_t dark[(QR_MAX * QR_MAX + 7) / 8];
} qr;

static bool qrDark(int x, int y) {
  const int bit = y * qr.size + x;
  return qr.dark[bit / 8] >> (bit % 8) & 1;
}

static void drawQr(lv_event_t *e) {
  lv_area_t all;
  lv_obj_get_coords(lv_event_get_target_obj(e), &all);
  const int one = lv_area_get_width(&all) / qr.size;
  lv_draw_rect_dsc_t black;
  lv_draw_rect_dsc_init(&black);
  black.bg_color = lv_color_black();
  for (int y = 0; y < qr.size; y++)
    for (int x = 0; x < qr.size; x++) {
      if (!qrDark(x, y)) continue;
      const int from = x;
      while (x + 1 < qr.size && qrDark(x + 1, y)) x++;
      const lv_area_t run = {all.x1 + from * one, all.y1 + y * one, all.x1 + (x + 1) * one - 1, all.y1 + (y + 1) * one - 1};
      lv_draw_rect(lv_event_get_layer(e), &black, &run);
    }
}

void phone(int size, bool (*dark)(void *data, int x, int y), void *data, const char *name, const char *password) {
  clear();
  if (size > 0 && size <= QR_MAX) {
    memset(qr.dark, 0, sizeof(qr.dark));
    qr.size = size;
    for (int bit = 0; bit < size * size; bit++)
      if (dark(data, bit % size, bit / size)) qr.dark[bit / 8] |= 1 << (bit % 8);
    // Whole pixels per square, so a phone reads it easily. The white edge is part of the code.
    const int side = 116 / size * size;
    box(root, MIDDLE - side / 2 - 10, 95 - side / 2 - 10, side + 20, side + 20, 10, WHITE);
    lv_obj_t *code = lv_obj_create(root);
    place(code, MIDDLE - side / 2, 95 - side / 2, side, side);
    lv_obj_add_event_cb(code, drawQr, LV_EVENT_DRAW_MAIN, nullptr);
  }
  words(187, name, &mihawk_text);
  words(211, password, &mihawk_text, GOLD);
}

void connect(const char *who) {
  clear();
  mainPicture(picture_connect, 46);
  words(130, text(TEXT_CONNECT), &mihawk_title);
  words(153, who, &mihawk_small, MIST);
  picture(root, picture_no);
  okButton(204);
}

void connected(const char *who) {
  clear();
  mainPicture(picture_connected, 50);
  words(164, text(TEXT_CONNECTED), &mihawk_title);
  words(188, who, &mihawk_small, MIST);
}

void batteryLow() {
  clear();
  mainPicture(picture_battery_low, 50);
  words(162, text(TEXT_LOW_BATTERY), &mihawk_title);
  words(187, text(TEXT_CHARGE_SOON), &mihawk_small, MIST);
}

void batteryEmpty() {
  clear();
  mainPicture(picture_battery_empty, 37);
  words(140, text(TEXT_BATTERY_EMPTY), &mihawk_title);
  button(174, text(TEXT_SWITCH_OFF), 164, 36, RED, WHITE);
}

void switchOn() {
  clear();
  mainPicture(picture_switch_on, 47);
  words(176, text(TEXT_SWITCH_ON), &mihawk_title);
}

void insertCard() {
  clear();
  mainPicture(picture_insert_card, 55);
  words(184, text(TEXT_INSERT_CARD), &mihawk_title);
}

void badCard() {
  clear();
  mainPicture(picture_insert_card, 56);
  words(184, text(TEXT_CANT_READ_CARD), &mihawk_text);
}

static void warning(Text message) {
  clear();
  mainPicture(picture_stopped, 61);
  words(164, text(message), &mihawk_text);
  okButton(198);
}
void programStopped() { warning(TEXT_PROGRAM_STOPPED); }
void programBroken() { warning(TEXT_SEND_AGAIN); }

void cantTurn() {
  clear();
  mainPicture(picture_stopped, 50);
  words(164, text(TEXT_CANT_TURN), &mihawk_title);
  words(188, text(TEXT_MOTION_SENSOR), &mihawk_small, MIST);
}
void blank() { clear(); }

void checkPort(int port, const char *device) {
  clear();
  box(root, 78, 34, 84, 84, 20, PORT_BLUE);
  char number[4], line[64];
  snprintf(number, sizeof(number), "%d", port);
  words(97, number, &mihawk_number, WHITE);
  const char *t = text(TEXT_CHECK_PORT), *hole = strstr(t, "{port}");
  if (hole) snprintf(line, sizeof(line), "%.*s%d%s", (int)(hole - t), t, port, hole + 6);
  words(156, hole ? line : t, &mihawk_title);
  words(180, device, &mihawk_small, MIST);
}

// ---- Faces ----

static const int BLINK_MS = 110;                             // closing; opening takes as long again
static const int BLINK_FROM_MS = 1800, BLINK_TO_MS = 6000;  // start values

static lv_obj_t *lids;  // the eyes are inside this box; it gets lower while they close

static void closeEyes(void *, int32_t closed) {
  const Place &eyes = places[mihawk_faces[shown.face].eyes];
  const int h = eyes.h, open = LV_MAX(h - (h - 6) * closed / 256, 6), above = (h - open) / 2;
  lv_obj_set_y(lids, eyes.y + above);
  lv_obj_set_height(lids, open);
  lv_obj_set_y(lv_obj_get_child(lids, 0), -above);
}

static void blinkLater(lv_anim_t *) {
  lv_anim_t a;
  lv_anim_init(&a);
  lv_anim_set_var(&a, lids);
  lv_anim_set_exec_cb(&a, closeEyes);
  lv_anim_set_values(&a, 0, 256);
  lv_anim_set_duration(&a, BLINK_MS);
  lv_anim_set_reverse_duration(&a, BLINK_MS);
  lv_anim_set_early_apply(&a, false);
  lv_anim_set_delay(&a, lv_rand(BLINK_FROM_MS, BLINK_TO_MS));
  lv_anim_set_completed_cb(&a, blinkLater);
  lv_anim_start(&a);
}

static void floatUp(void *z, int32_t v) {
  lv_obj_t *o = (lv_obj_t *)z;
  lv_obj_set_y(o, (int)(intptr_t)lv_obj_get_user_data(o) + 7 - v * 14 / 256);
  lv_obj_set_style_image_opa(o, v < 64 ? v * 4 : v > 192 ? (256 - v) * 4 - 1 : 255, 0);
}

static void sleepyZ(int p, int delay) {
  lv_obj_t *o = picture(root, p);
  if (!o) return;
  lv_obj_set_user_data(o, (void *)(intptr_t)places[p].y);
  lv_obj_set_style_image_opa(o, 0, 0);
  lv_anim_t a;
  lv_anim_init(&a);
  lv_anim_set_var(&a, o);
  lv_anim_set_exec_cb(&a, floatUp);
  lv_anim_set_values(&a, 0, 256);
  lv_anim_set_duration(&a, 2600);
  lv_anim_set_delay(&a, delay);
  lv_anim_set_repeat_count(&a, LV_ANIM_REPEAT_INFINITE);
  lv_anim_start(&a);
}

static void drawFace() {
  const mihawk_face_t &f = mihawk_faces[shown.face];
  if (!picture(root, f.still)) {
    const Scene s = shown;
    insertCard();
    shown = s;
    return;
  }
  if (f.still == face_sleepy) {
    sleepyZ(face_sleepy_z1, 0);
    sleepyZ(face_sleepy_z2, 700);
  }
  if (f.eyes == NO_PICTURE) return;
  const Place &eyes = places[f.eyes];
  lids = lv_obj_create(root);
  lv_obj_set_scrollable(lids, false);
  place(lids, eyes.x, eyes.y, eyes.w, eyes.h);
  if (picture(lids, f.eyes, -eyes.x, -eyes.y)) blinkLater(nullptr);
}

// ---- Sensor values and the radar ----

static const int FAR_CM = 100, NEAR_CM = 50;  // the edge of the radar and of the ring; red dots (start values)

static struct {
  lv_obj_t *number, *unit, *picture;
} value;

static void drawPort(int port) {
  char number[4];
  snprintf(number, sizeof(number), "%d", port);
  box(root, 103, 29, 34, 34, 9, PORT_BLUE);
  words(54, number, &mihawk_text, WHITE);
}

// A dial that starts at the top and ends with an arrow, on the side the robot turned to.
static void drawTurn(lv_event_t *e) {
  static const int RADIUS = 101, WIDTH = 10;
  lv_layer_t *layer = lv_event_get_layer(e);
  const int turned = LV_CLAMP(-360, shown.value, 360);
  lv_draw_arc_dsc_t arc;
  lv_draw_arc_dsc_init(&arc);
  arc.center = {MIDDLE, MIDDLE};
  arc.radius = RADIUS;
  arc.width = WIDTH;
  arc.color = SOFT;
  arc.start_angle = 0;
  arc.end_angle = 360;
  lv_draw_arc(layer, &arc);
  if (!turned) return;
  arc.color = GOLD;
  arc.start_angle = turned > 0 ? 270 : 270 + turned;
  arc.end_angle = turned > 0 ? 270 + turned : 270;
  lv_draw_arc(layer, &arc);
  // The arrow: a triangle that points along the circle.
  const int at = 270 + turned, middle = RADIUS - WIDTH / 2, way = turned > 0 ? 1 : -1;
  const auto x = [&](int radius, int along) { return MIDDLE + (radius * lv_trigo_cos(at) - way * along * lv_trigo_sin(at)) / LV_TRIGO_SIN_MAX; };
  const auto y = [&](int radius, int along) { return MIDDLE + (radius * lv_trigo_sin(at) + way * along * lv_trigo_cos(at)) / LV_TRIGO_SIN_MAX; };
  lv_draw_triangle_dsc_t arrow;
  lv_draw_triangle_dsc_init(&arrow);
  arrow.color = GOLD;
  arrow.p[0] = {(lv_value_precise_t)x(middle - 15, -4), (lv_value_precise_t)y(middle - 15, -4)};
  arrow.p[1] = {(lv_value_precise_t)x(middle + 15, -4), (lv_value_precise_t)y(middle + 15, -4)};
  arrow.p[2] = {(lv_value_precise_t)x(middle, 20), (lv_value_precise_t)y(middle, 20)};
  lv_draw_triangle(layer, &arrow);
}

static const int RADAR_Y = 150, RADAR_SIZE = 110;
static const int STEP = 3;  // degrees between two dots
static const uint32_t FADE_MS = 6000;
static struct {
  uint8_t cm[180 / STEP + 1];  // 0 = nothing there
  uint32_t at[180 / STEP + 1];
} seen;

static void drawRadar(lv_event_t *e) {
  lv_layer_t *layer = lv_event_get_layer(e);
  lv_draw_arc_dsc_t arc;
  lv_draw_arc_dsc_init(&arc);
  arc.center = {MIDDLE, RADAR_Y};
  arc.start_angle = 180;
  arc.end_angle = 360;
  arc.radius = arc.width = RADAR_SIZE;
  arc.color = SOFT;
  arc.opa = 150;
  lv_draw_arc(layer, &arc);
  // The light behind the sweep: slices on top of each other, brightest at the front.
  arc.color = MINT;
  arc.opa = 24;
  for (int slice = 40; slice > 0; slice -= 6) {
    const int from = shown.angle, to = shown.toLeft ? LV_MAX(from - slice, 0) : LV_MIN(from + slice, 180);
    if (from == to) break;
    arc.start_angle = 360 - LV_MAX(from, to);
    arc.end_angle = 360 - LV_MIN(from, to);
    lv_draw_arc(layer, &arc);
  }
  arc.opa = LV_OPA_COVER;
  arc.start_angle = 180;
  arc.end_angle = 360;
  arc.width = 2;
  arc.color = EDGE;
  for (int k = 1; k < 4; k++) {
    arc.radius = RADAR_SIZE * k / 4;
    lv_draw_arc(layer, &arc);
  }
  arc.radius = RADAR_SIZE;
  arc.width = 3;
  arc.color = MIST;
  lv_draw_arc(layer, &arc);

  const auto x = [](int angle, int far) { return MIDDLE + far * lv_trigo_cos(angle) / LV_TRIGO_SIN_MAX; };
  const auto y = [](int angle, int far) { return RADAR_Y - far * lv_trigo_sin(angle) / LV_TRIGO_SIN_MAX; };
  lv_draw_line_dsc_t line;
  lv_draw_line_dsc_init(&line);
  line.color = EDGE;
  line.width = 2;
  line.p1 = {MIDDLE - RADAR_SIZE, RADAR_Y};
  line.p2 = {MIDDLE + RADAR_SIZE, RADAR_Y};
  lv_draw_line(layer, &line);
  line.color = GOLD;
  line.width = 5;
  line.p1 = {MIDDLE, RADAR_Y};
  line.p2 = {(lv_value_precise_t)x(shown.angle, RADAR_SIZE - 3), (lv_value_precise_t)y(shown.angle, RADAR_SIZE - 3)};
  line.round_end = 1;
  lv_draw_line(layer, &line);

  lv_draw_rect_dsc_t dot;
  lv_draw_rect_dsc_init(&dot);
  dot.radius = LV_RADIUS_CIRCLE;
  const auto circle = [&](int cx, int cy, int r) {
    const lv_area_t a = {cx - r, cy - r, cx + r, cy + r};
    lv_draw_rect(layer, &dot, &a);
  };
  for (int i = 0; i <= 180 / STEP; i++) {
    const uint32_t old = lv_tick_elaps(seen.at[i]);
    if (!seen.cm[i] || old >= FADE_MS) continue;
    dot.bg_color = seen.cm[i] < NEAR_CM ? RED : MINT;
    dot.bg_opa = 255 - 215 * old / FADE_MS;
    const int far = (RADAR_SIZE - 6) * seen.cm[i] / FAR_CM;
    circle(x(i * STEP, far), y(i * STEP, far), 5);
  }
  dot.bg_color = IVORY;
  dot.bg_opa = LV_OPA_COVER;
  circle(MIDDLE, RADAR_Y, 8);
}

static lv_obj_t *ownDrawing(int x, int y, int w, int h, lv_event_cb_t draw) {
  lv_obj_t *o = lv_obj_create(root);
  place(o, x, y, w, h);
  lv_obj_add_event_cb(o, draw, LV_EVENT_DRAW_MAIN, nullptr);
  return o;
}

static void drawValueScreen() {
  switch (shown.kind) {
    case Scene::DISTANCE:
      progressRing();
      drawPort(shown.port);
      value.number = words(142, "", &mihawk_huge);
      value.unit = words(178, "", &mihawk_title, MIST);
      break;
    case Scene::LINE:
      drawPort(shown.port);
      value.picture = lv_obj_create(root);
      place(value.picture, 0, 70, SIZE, 110);
      if (!file) lift = 64;
      value.unit = words(204, "", &mihawk_title);
      break;
    case Scene::MOTION:
      value.picture = ownDrawing(0, 0, SIZE, SIZE, drawTurn);
      value.number = words(134, "", &mihawk_number);
      value.unit = words(164, "", &mihawk_title, MIST);
      break;
    case Scene::BATTERY:
      picture(root, picture_battery);
      value.picture = box(root, 68, 73, 92, 40, 6, MINT);
      value.number = words(184, "", &mihawk_value);
      break;
    case Scene::RADAR:
      memset(&seen, 0, sizeof(seen));
      value.picture = ownDrawing(0, RADAR_Y - RADAR_SIZE - 2, SIZE, RADAR_SIZE + 12, drawRadar);
      value.number = words(204, "", &mihawk_value);
      break;
    default: break;
  }
}

static void drawValue() {
  const int v = shown.value;
  char number[16];
  snprintf(number, sizeof(number), "%d", LV_ABS(v));
  switch (shown.kind) {
    case Scene::DISTANCE: {
      const bool nothing = v >= NOTHING_CM;
      setWords(value.number, nothing ? "" : number);
      setWords(value.unit, nothing ? text(TEXT_NOTHING_NEAR) : "cm");
      lv_obj_set_y(value.unit, (nothing ? 136 : 178) - (mihawk_title.line_height - mihawk_title.base_line));
      lv_obj_set_style_text_color(value.unit, nothing ? IVORY : MIST, 0);
      lv_obj_set_style_arc_color(ring, nothing ? EDGE : GOLD, LV_PART_INDICATOR);
      lv_arc_set_value(ring, LV_MIN(v, FAR_CM) * 100 / FAR_CM);
      break;
    }
    case Scene::LINE:
      lv_obj_clean(value.picture);
      picture(value.picture, v ? picture_line_on : picture_line_off, 0, -70);
      setWords(value.unit, text(v ? TEXT_LINE : TEXT_NO_LINE));
      lv_obj_set_style_text_color(value.unit, v ? IVORY : MIST, 0);
      break;
    case Scene::MOTION:
      strcat(number, "\u00b0");
      setWords(value.number, number);
      setWords(value.unit, v ? text(v > 0 ? TEXT_RIGHT : TEXT_LEFT) : "");
      lv_obj_invalidate(value.picture);
      break;
    case Scene::BATTERY:
      strcat(number, "%");
      setWords(value.number, number);
      lv_obj_set_width(value.picture, LV_MAX(92 * LV_MIN(v, 100) / 100, 8));
      break;
    case Scene::RADAR: {
      const int i = LV_MIN(shown.angle, 180) / STEP;
      seen.cm[i] = v > 0 && v <= FAR_CM ? v : 0;
      seen.at[i] = lv_tick_get();
      strcat(number, " cm");
      setWords(value.number, v >= NOTHING_CM ? "" : number);
      lv_obj_invalidate(value.picture);
      break;
    }
    default: break;
  }
}

void show(const Scene &s) {
  const bool other = s.kind != shown.kind || s.face != shown.face || s.port != shown.port || s.missing != shown.missing;
  const bool changed = other || s.known != shown.known || s.value != shown.value || s.angle != shown.angle;
  if (!changed) return;
  if (other) clear();
  shown = s;
  if (s.missing) {
    if (!other) return;
    checkPort(s.port, text(s.kind == Scene::LINE ? TEXT_LINE_SENSOR : TEXT_DISTANCE_SENSOR));
    shown = s;  // checkPort() has cleared it
    return;
  }
  if (s.kind == Scene::FACE) {
    drawFace();
    return;
  }
  if (other) drawValueScreen();
  if (s.known) drawValue();
}

void begin() {
  root = lv_screen_active();
  lv_obj_set_scrollable(root, false);
  lv_obj_set_style_bg_color(root, DEEP, 0);
  lv_obj_set_style_bg_opa(root, LV_OPA_COVER, 0);
}

}  // namespace MihawkScreens
