// The two Arduino commands that the ESP32 tools don't let us extend.
#pragma once
#include <Arduino.h>

namespace Mihawk {
unsigned long pulseIn(uint8_t pin, uint8_t level, unsigned long waitUs = 1000000);
void analogWrite(uint8_t pin, int value);
}  // namespace Mihawk

#undef pulseIn
#undef pulseInLong
#undef analogWrite
#define pulseIn(...) Mihawk::pulseIn(__VA_ARGS__)
#define pulseInLong(...) Mihawk::pulseIn(__VA_ARGS__)
#define analogWrite(...) Mihawk::analogWrite(__VA_ARGS__)
