// Made by scripts/make-screen-art.mjs from firmware/art/. Don't edit: change the drawings instead.
#include "pictures.h"

const mihawk_face_t mihawk_faces[] = {
  {&face_calm, &face_calm_eyes},  // calm
  {&face_happy, NULL},  // happy
  {&face_laughing, NULL},  // laughing
  {&face_sad, &face_sad_eyes},  // sad
  {&face_angry, &face_angry_eyes},  // angry
  {&face_surprised, &face_surprised_eyes},  // surprised
  {&face_sleepy, NULL},  // sleepy
  {&face_love, NULL},  // love
  {&face_dizzy, NULL},  // dizzy
  {&face_wink, &face_wink_eyes},  // wink
};
