// The Nano on the real hub: its wires, and the hub power check.
#pragma once
#include <NanoLink.h>

namespace Mihawk {

extern MihawkPort::NanoLink nanoLink;
extern MihawkPort::NanoKeeper nanoKeeper;

void nanoBegin();
void nanoLoop();       // call every few ms
// The motion sensor is on the same two wires. Hold this while using them.
class I2cTurn {
 public:
  I2cTurn();
  ~I2cTurn();
  bool wiresOn() const;  // false while the hub is switched off: leave the wires alone
};

bool hubSwitchedOn();  // false while the ESP32 runs from USB only (D-009)

}  // namespace Mihawk
