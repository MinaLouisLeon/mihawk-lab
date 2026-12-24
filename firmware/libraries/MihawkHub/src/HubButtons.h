// The hub's three buttons (D-018).
#pragma once
#include "ButtonReader.h"

namespace Mihawk {

Button buttonPressed();     // call every few ms; answers each press once
Button buttonHeld();        // the one that is down now
uint32_t okHeldFor();       // ms, 0 while OK is up

}  // namespace Mihawk
