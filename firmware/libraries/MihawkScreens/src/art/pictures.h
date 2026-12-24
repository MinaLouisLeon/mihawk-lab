// Made by scripts/make-screen-art.mjs from firmware/art/. Don't edit: change the drawings instead.
#pragma once
#include <lvgl.h>

#ifdef __cplusplus
extern "C" {
#endif

// The places of the pictures in /system/pictures.bin on the card.
enum {
  icon_car,
  icon_car_side,
  icon_dance,
  icon_dance_side,
  icon_gripper,
  icon_gripper_side,
  icon_hello,
  icon_hello_side,
  icon_line,
  icon_line_side,
  icon_obstacle,
  icon_obstacle_side,
  icon_pet,
  icon_pet_side,
  icon_phone,
  icon_phone_side,
  icon_radar,
  icon_radar_side,
  icon_remote,
  icon_remote_side,
  icon_trophy,
  icon_trophy_side,
  face_angry_eyes,
  face_angry,
  face_calm_eyes,
  face_calm,
  face_dizzy,
  face_happy,
  face_laughing,
  face_love,
  face_sad_eyes,
  face_sad,
  face_sleepy_z1,
  face_sleepy_z2,
  face_sleepy,
  face_surprised_eyes,
  face_surprised,
  face_wink_eyes,
  face_wink,
  picture_battery_empty,
  picture_battery_low,
  picture_battery,
  picture_connect,
  picture_connected,
  picture_insert_card,
  picture_line_off,
  picture_line_on,
  picture_no,
  picture_stopped,
  picture_switch_on,
  picture_updating,
  NO_PICTURE
};
#define PICTURES_LAYOUT 0xfbf78169u

// Program icons by the name in the program's info.json. big: 100 x 100, side: 66 x 66.
typedef struct {
  const char *name;
  uint8_t big, side;
} mihawk_icon_t;
extern const mihawk_icon_t mihawk_icons[];
extern const int mihawk_icon_count;

// The faces, in the order of FACE_NAMES in Scene.h.
typedef struct {
  uint8_t still, eyes;  // eyes: the part that blinks, or NO_PICTURE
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
