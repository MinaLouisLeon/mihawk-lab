#include "HubMotion.h"
#include <Arduino.h>
#include <Wire.h>
#include "HubNano.h"

namespace Mihawk {

static const uint8_t ADDRESS = 0x69;  // its AD0 pin is high (D-021)
static const uint32_t AGAIN_MS = 500;

static bool set(uint8_t place, uint8_t value) {
  Wire.beginTransmission(ADDRESS);
  Wire.write(place);
  Wire.write(value);
  return Wire.endTransmission() == 0;
}

bool motionRead(MotionReading &r) {
  static bool ready = false;
  static uint32_t tried = 0;
  I2cTurn turn;
  if (!turn.wiresOn()) return ready = false;
  if (!ready) {
    if (tried && millis() - tried < AGAIN_MS) return false;  // a missing sensor doesn't slow the rest
    tried = millis();
    // Awake; readings smoothed at about 44 Hz; up to 500 degrees per second; up to 4 g.
    ready = set(0x6B, 0x01) && set(0x1A, 3) && set(0x1B, 0x08) && set(0x1C, 0x08);
    return false;
  }
  Wire.beginTransmission(ADDRESS);
  Wire.write(0x3B);
  uint8_t b[14];
  if (Wire.endTransmission(false) != 0 || Wire.requestFrom(ADDRESS, static_cast<uint8_t>(14)) != 14 || Wire.readBytes(b, 14) != 14)
    return ready = false;
  const auto at = [&](int i) { return static_cast<int16_t>(b[i] << 8 | b[i + 1]); };
  if (!at(0) && !at(2) && !at(4)) return ready = false;  // it lost its power for a moment and sleeps
  r = {at(0) / 8192.0f, at(2) / 8192.0f, at(4) / 8192.0f, at(12) / 65.5f};
  return true;
}

}  // namespace Mihawk
