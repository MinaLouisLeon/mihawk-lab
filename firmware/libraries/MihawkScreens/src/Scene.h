// What a program or the app wants on the screen: a face, a sensor value or the radar (D-018, D-028).
// Nothing here depends on LVGL, so the live-mode code uses it too.
#pragma once
#include <stdint.h>
#include <string.h>

namespace MihawkScreens {

inline const char *const FACE_NAMES[] = {"calm", "happy", "laughing", "sad", "angry", "surprised", "sleepy", "love", "dizzy", "wink"};
const int FACES = sizeof(FACE_NAMES) / sizeof(FACE_NAMES[0]);

const int NOTHING_CM = 400;  // the distance when nothing is in range

struct Scene {
  enum Kind : uint8_t { NONE, FACE, DISTANCE, LINE, MOTION, BATTERY, RADAR };
  Kind kind = NONE;
  uint8_t face = 0;      // place in FACE_NAMES
  uint8_t port = 0;      // 1-5
  bool missing = false;  // the sensor doesn't answer: "Check port"
  bool known = false;    // `value` has been measured
  int value = 0;         // cm, 1 or 0 on or off the line, degrees (positive = right), or percent
  uint8_t angle = 0;     // radar: 0 = right, 180 = left
  bool toLeft = false;   // radar: the way it sweeps
};

}  // namespace MihawkScreens
