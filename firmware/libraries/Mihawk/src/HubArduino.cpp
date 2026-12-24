// Port names in the normal Arduino commands (D-020). The ESP32 tools leave these commands open, so
// other Arduino libraries understand the names too. The ESP32's own pins work as always.
#include "HubArduino.h"
#include "Ports.h"

using namespace Mihawk;

extern "C" {
void __pinMode(uint8_t pin, uint8_t mode);
void __digitalWrite(uint8_t pin, uint8_t value);
int __digitalRead(uint8_t pin);
uint16_t __analogRead(uint8_t pin);

void pinMode(uint8_t pin, uint8_t mode) {
  if (!isPortName(pin)) return __pinMode(pin, mode);
  portMode(pin, mode == OUTPUT ? JOB_OUTPUT : mode == INPUT_PULLUP ? JOB_PULLUP : JOB_INPUT);
}
void digitalWrite(uint8_t pin, uint8_t value) { isPortName(pin) ? portWrite(pin, value) : __digitalWrite(pin, value); }
int digitalRead(uint8_t pin) { return isPortName(pin) ? portRead(pin) : __digitalRead(pin); }
uint16_t analogRead(uint8_t pin) { return isPortName(pin) ? portAnalogRead(pin) : __analogRead(pin); }
}

#undef pulseIn
#undef analogWrite

namespace Mihawk {
unsigned long pulseIn(uint8_t pin, uint8_t level, unsigned long waitUs) {
  return isPortName(pin) ? portPulse(pin, level, waitUs) : ::pulseIn(pin, level, waitUs);
}
void analogWrite(uint8_t pin, int value) { isPortName(pin) ? portAnalogWrite(pin, value) : ::analogWrite(pin, value); }
}  // namespace Mihawk
