// The names of the hub's sockets, for all commands (D-020, D-028 point 4). They are not pin numbers
// of the ESP32: the library knows which chip and pin each name means.
#pragma once
#include <stdint.h>

enum PortName : uint8_t {
  PORT1_A = 100, PORT1_B, PORT2_A, PORT2_B, PORT3_A, PORT3_B, PORT4_A, PORT4_B, PORT5_A, PORT5_B,
  SERVO1, SERVO2,
  MOTOR_A, MOTOR_B,  // left, right
};
enum ButtonName : uint8_t { BUTTON_LEFT = 1, BUTTON_OK, BUTTON_RIGHT };
enum FaceName : uint8_t { CALM, HAPPY, LAUGHING, SAD, ANGRY, SURPRISED, SLEEPY, LOVE, DIZZY, WINK };
