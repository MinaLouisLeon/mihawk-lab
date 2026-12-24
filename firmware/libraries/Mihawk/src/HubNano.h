// The Nano on the real hub: its wires, and the hub power check.
#pragma once
#include <NanoLink.h>

namespace Mihawk {

extern MihawkPort::NanoLink nanoLink;
extern MihawkPort::NanoKeeper nanoKeeper;

void nanoBegin();
void nanoLoop();       // call every few ms
bool hubSwitchedOn();  // false while the ESP32 runs from USB only (D-009)

}  // namespace Mihawk
