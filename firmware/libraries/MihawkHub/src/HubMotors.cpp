#include "HubMotors.h"
#include <Arduino.h>
#include "HubPins.h"

namespace Mihawk {

static const uint32_t MOTOR_HZ = 20000;  // too high to hear (start value)
static const uint8_t BITS = 10;

static void one(uint8_t forwards, uint8_t backwards, int power, bool brake) {
  const uint32_t most = 1 << BITS;
  const uint32_t on = brake ? most : static_cast<uint32_t>(abs(power)) * most / 1000;
  ledcWrite(forwards, brake || power > 0 ? on : 0);
  ledcWrite(backwards, brake || power < 0 ? on : 0);
}

void motorsWrite(int left, int right, bool brake) {
  static bool ready = false;
  static int lastLeft, lastRight;
  static bool lastBrake;
  if (!ready) {
    ready = true;
    for (uint8_t pin : {HubPins::MOTOR_A1, HubPins::MOTOR_A2, HubPins::MOTOR_B1, HubPins::MOTOR_B2}) ledcAttach(pin, MOTOR_HZ, BITS);
  } else if (left == lastLeft && right == lastRight && brake == lastBrake) return;
  lastLeft = left;
  lastRight = right;
  lastBrake = brake;
  one(HubPins::MOTOR_A1, HubPins::MOTOR_A2, constrain(left, -1000, 1000), brake);
  one(HubPins::MOTOR_B1, HubPins::MOTOR_B2, constrain(right, -1000, 1000), brake);
}

void buzzerTone(int hz) {
  static bool ready = false;
  static int last = 0;
  if (hz == last) return;
  if (!ready) ready = ledcAttach(HubPins::BUZZER, 2000, BITS);
  ledcWriteTone(HubPins::BUZZER, last = hz);
}

}  // namespace Mihawk
