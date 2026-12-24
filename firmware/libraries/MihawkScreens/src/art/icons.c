// Made by scripts/make-screen-art.mjs from firmware/art/. Don't edit: change the drawings instead.
#include "pictures.h"

const mihawk_icon_t mihawk_icons[] = {
  {"car", &icon_car, &icon_car_side},
  {"hello", &icon_hello, &icon_hello_side},
  {"obstacle", &icon_obstacle, &icon_obstacle_side},
  {"line", &icon_line, &icon_line_side},
  {"pet", &icon_pet, &icon_pet_side},
  {"radar", &icon_radar, &icon_radar_side},
  {"gripper", &icon_gripper, &icon_gripper_side},
  {"dance", &icon_dance, &icon_dance_side},
  {"remote", &icon_remote, &icon_remote_side},
  {"trophy", &icon_trophy, &icon_trophy_side},
};
const int mihawk_icon_count = 10;
