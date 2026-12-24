// The three buttons share one analog pin (D-018): each pulls it to its own voltage.
// Nothing here depends on the ESP32, so it is tested on a computer.
#pragma once
#include <stdint.h>

namespace Mihawk {

enum Button : uint8_t { NO_BUTTON, LEFT, OK_BUTTON, RIGHT };

class ButtonReader {
 public:
  // 10 kΩ up to 3.3 V; left 2.2 kΩ, OK 4.7 kΩ, right 10 kΩ down: about 595, 1055 and 1650 mV.
  // The limits are in the middle between them.
  static Button at(uint32_t mv) {
    if (mv < 825) return LEFT;
    if (mv < 1350) return OK_BUTTON;
    if (mv < 2300) return RIGHT;
    return NO_BUTTON;
  }

  // Call every few ms. Answers a button once, when it is pressed. A button that was already down
  // at the start doesn't count, so holding OK to leave a program doesn't start it again.
  Button loop(uint32_t mv, uint32_t ms) {
    const Button b = at(mv);
    if (b != candidate) {
      candidate = b;
      since = ms;
      return NO_BUTTON;
    }
    if (b == down || ms - since < STEADY_MS) return NO_BUTTON;
    down = b;
    downSince = ms;
    const bool counts = released;
    if (b == NO_BUTTON) released = true;
    return counts ? b : NO_BUTTON;
  }

  Button held() const { return released ? down : NO_BUTTON; }
  uint32_t heldFor(uint32_t ms) const { return down != NO_BUTTON && released ? ms - downSince : 0; }

 private:
  static const uint32_t STEADY_MS = 20;
  Button candidate = NO_BUTTON;
  Button down = RIGHT;  // unknown until the first steady reading
  bool released = false;
  uint32_t since = 0, downSince = 0;
};

}  // namespace Mihawk
