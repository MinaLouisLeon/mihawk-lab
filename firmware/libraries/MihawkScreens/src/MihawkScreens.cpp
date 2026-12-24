#include "MihawkScreens.h"
#include <lvgl.h>
#include <initializer_list>
#include <stdio.h>
#include <string.h>
#include "art/pictures.h"

namespace MihawkScreens {

// The company website's colours, darkened for a small bright screen.
// The two blues are picked from the colours the screen really has (RGB565); others turn greenish.
#define DEEP lv_color_hex(0x081421)
#define SOFT lv_color_hex(0x203048)
#define EDGE lv_color_hex(0x45526a)
#define GOLD lv_color_hex(0xd9b653)
#define IVORY lv_color_hex(0xf6f4ee)
#define MIST lv_color_hex(0x9aa3b5)
#define RED lv_color_hex(0xe8604f)
#define PORT_BLUE lv_color_hex(0x2f6fd6)
#define WHITE lv_color_hex(0xffffff)

static const int MIDDLE = SIZE / 2;

static lv_obj_t *root;
static lv_obj_t *ring;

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

static lv_obj_t *picture(lv_obj_t *parent, const mihawk_picture_t &p, int x = 0, int y = 0) {
  lv_obj_t *o = lv_image_create(parent);
  lv_image_set_src(o, &p.image);
  lv_obj_set_pos(o, x + p.x, y + p.y);
  return o;
}

static void button(int y, const char *text, int w, int h, lv_color_t colour, lv_color_t letters) {
  box(root, MIDDLE - w / 2, y - h / 2, w, h, LV_RADIUS_CIRCLE, colour);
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
    const mihawk_picture_t *shown;
  } tiles[TILES];
  lv_obj_t *batteryCase, *batteryTip, *batteryFill;
} chooser;

static const mihawk_icon_t PHONE_ICON = {"phone", &icon_phone, &icon_phone_side};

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
    const mihawk_picture_t *want = far < 128 ? icon.big : icon.side;
    const int half = far < 128 ? 50 : 33;
    if (tile.shown != want) lv_image_set_src(tile.icon, &(tile.shown = want)->image);
    lv_obj_set_pos(tile.icon, radius - half + want->x, radius - half + want->y);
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
    tile.shown = nullptr;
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
  picture(root, *findIcon(icon).big, MIDDLE - 50, 98 - 50);
  programName(184, name);
}

void updating() {
  clear();
  progressRing();
  picture(root, picture_updating);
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
  picture(root, picture_connect);
  words(130, text(TEXT_CONNECT), &mihawk_title);
  words(153, who, &mihawk_small, MIST);
  picture(root, picture_no);
  okButton(204);
}

void connected(const char *who) {
  clear();
  picture(root, picture_connected);
  words(164, text(TEXT_CONNECTED), &mihawk_title);
  words(188, who, &mihawk_small, MIST);
}

void batteryLow() {
  clear();
  picture(root, picture_battery_low);
  words(162, text(TEXT_LOW_BATTERY), &mihawk_title);
  words(187, text(TEXT_CHARGE_SOON), &mihawk_small, MIST);
}

void batteryEmpty() {
  clear();
  picture(root, picture_battery_empty);
  words(140, text(TEXT_BATTERY_EMPTY), &mihawk_title);
  button(174, text(TEXT_SWITCH_OFF), 164, 36, RED, WHITE);
}

void switchOn() {
  clear();
  picture(root, picture_switch_on);
  words(176, text(TEXT_SWITCH_ON), &mihawk_title);
}

void insertCard() {
  clear();
  picture(root, picture_insert_card);
  words(184, text(TEXT_INSERT_CARD), &mihawk_title);
}

static void warning(Text message) {
  clear();
  picture(root, picture_stopped);
  words(164, text(message), &mihawk_text);
  okButton(198);
}
void programStopped() { warning(TEXT_PROGRAM_STOPPED); }
void programBroken() { warning(TEXT_SEND_AGAIN); }

void checkPort(int port, const char *device) {
  clear();
  box(root, 78, 34, 84, 84, 20, PORT_BLUE);
  char number[4], line[64];
  snprintf(number, sizeof(number), "%d", port);
  words(97, number, &mihawk_port, WHITE);
  const char *t = text(TEXT_CHECK_PORT), *hole = strstr(t, "{port}");
  if (hole) snprintf(line, sizeof(line), "%.*s%d%s", (int)(hole - t), t, port, hole + 6);
  words(156, hole ? line : t, &mihawk_title);
  words(180, device, &mihawk_small, MIST);
}

void begin() {
  root = lv_screen_active();
  lv_obj_set_scrollable(root, false);
  lv_obj_set_style_bg_color(root, DEEP, 0);
  lv_obj_set_style_bg_opa(root, LV_OPA_COVER, 0);
}

}  // namespace MihawkScreens
