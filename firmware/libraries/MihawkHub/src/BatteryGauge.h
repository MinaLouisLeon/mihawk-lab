// Decides if the battery is fine, low or empty, from the weakest cell (D-009, D-028).
// Nothing here depends on the ESP32, so it is tested on a computer.
#pragma once
#include <stdint.h>

namespace Mihawk {

enum BatteryState : uint8_t { BATTERY_OK, BATTERY_LOW, BATTERY_EMPTY };

class BatteryGauge {
 public:
  // Start values: the real ones come from the bench test (D-009).
  static const uint16_t EMPTY_MV = 3200, LOW_MV = 3400, FULL_MV = 4150;
  static const uint16_t LOW_ENDS_MV = 3500;  // so the warning doesn't come and go
  static const uint8_t IN_A_ROW = 5;         // a short dip when the motors start doesn't count

  // Call once per reading, about every second.
  void add(uint16_t cell1, uint16_t cell2) {
    weakest = cell1 < cell2 ? cell1 : cell2;
    known = true;
    belowEmpty = weakest < EMPTY_MV ? belowEmpty + (belowEmpty < IN_A_ROW) : 0;
    belowLow = weakest < LOW_MV ? belowLow + (belowLow < IN_A_ROW) : 0;
    if (belowEmpty >= IN_A_ROW) now = BATTERY_EMPTY;  // stays until the hub is switched off
    else if (now == BATTERY_OK && belowLow >= IN_A_ROW) now = BATTERY_LOW;
    else if (now == BATTERY_LOW && weakest >= LOW_ENDS_MV) now = BATTERY_OK;
  }
  void hubSwitchedOff() { *this = BatteryGauge(); }

  BatteryState state() const { return now; }
  uint8_t percent() const {
    if (!known || weakest >= FULL_MV) return 100;
    return weakest <= EMPTY_MV ? 0 : (weakest - EMPTY_MV) * 100UL / (FULL_MV - EMPTY_MV);
  }

 private:
  BatteryState now = BATTERY_OK;
  uint16_t weakest = 0;
  uint8_t belowEmpty = 0, belowLow = 0;
  bool known = false;
};

}  // namespace Mihawk
