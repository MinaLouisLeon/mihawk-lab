// Made by scripts/make-screen-art.mjs from firmware/art/. Don't edit: change the drawings instead.
#pragma once
#include <lvgl.h>

#ifdef __cplusplus
extern "C" {
#endif

// A picture and its place: on the screen, or inside its 100 x 100 (side: 66 x 66) icon square.
typedef struct {
  lv_image_dsc_t image;
  int16_t x, y;
} mihawk_picture_t;

extern const mihawk_picture_t icon_car;
extern const mihawk_picture_t icon_car_side;
extern const mihawk_picture_t icon_dance;
extern const mihawk_picture_t icon_dance_side;
extern const mihawk_picture_t icon_gripper;
extern const mihawk_picture_t icon_gripper_side;
extern const mihawk_picture_t icon_hello;
extern const mihawk_picture_t icon_hello_side;
extern const mihawk_picture_t icon_line;
extern const mihawk_picture_t icon_line_side;
extern const mihawk_picture_t icon_obstacle;
extern const mihawk_picture_t icon_obstacle_side;
extern const mihawk_picture_t icon_pet;
extern const mihawk_picture_t icon_pet_side;
extern const mihawk_picture_t icon_phone;
extern const mihawk_picture_t icon_phone_side;
extern const mihawk_picture_t icon_radar;
extern const mihawk_picture_t icon_radar_side;
extern const mihawk_picture_t icon_remote;
extern const mihawk_picture_t icon_remote_side;
extern const mihawk_picture_t icon_trophy;
extern const mihawk_picture_t icon_trophy_side;
extern const mihawk_picture_t face_angry_eyes;
extern const mihawk_picture_t face_angry;
extern const mihawk_picture_t face_calm_eyes;
extern const mihawk_picture_t face_calm;
extern const mihawk_picture_t face_dizzy;
extern const mihawk_picture_t face_happy;
extern const mihawk_picture_t face_laughing;
extern const mihawk_picture_t face_love;
extern const mihawk_picture_t face_sad_eyes;
extern const mihawk_picture_t face_sad;
extern const mihawk_picture_t face_sleepy_z1;
extern const mihawk_picture_t face_sleepy_z2;
extern const mihawk_picture_t face_sleepy;
extern const mihawk_picture_t face_surprised_eyes;
extern const mihawk_picture_t face_surprised;
extern const mihawk_picture_t face_wink_eyes;
extern const mihawk_picture_t face_wink;
extern const mihawk_picture_t picture_battery_empty;
extern const mihawk_picture_t picture_battery_low;
extern const mihawk_picture_t picture_battery;
extern const mihawk_picture_t picture_connect;
extern const mihawk_picture_t picture_connected;
extern const mihawk_picture_t picture_insert_card;
extern const mihawk_picture_t picture_line_off;
extern const mihawk_picture_t picture_line_on;
extern const mihawk_picture_t picture_no;
extern const mihawk_picture_t picture_stopped;
extern const mihawk_picture_t picture_switch_on;
extern const mihawk_picture_t picture_updating;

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

extern const lv_font_t mihawk_small;
extern const lv_font_t mihawk_text;
extern const lv_font_t mihawk_title;
extern const lv_font_t mihawk_value;
extern const lv_font_t mihawk_number;
extern const lv_font_t mihawk_huge;

#ifdef __cplusplus
}
#endif
