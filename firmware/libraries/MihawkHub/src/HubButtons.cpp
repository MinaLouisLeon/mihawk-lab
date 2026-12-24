#include "HubButtons.h"
#include <Arduino.h>
#include "HubPins.h"

namespace Mihawk {

static ButtonReader reader;

Button buttonPressed() { return reader.loop(analogReadMilliVolts(HubPins::BUTTONS), millis()); }
Button buttonHeld() { return reader.held(); }
uint32_t okHeldFor() { return reader.held() == OK_BUTTON ? reader.heldFor(millis()) : 0; }

}  // namespace Mihawk
