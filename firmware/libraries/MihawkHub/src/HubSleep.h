// What the hub does when the battery is empty (D-009, D-028): it sleeps, and beeps now and then
// until someone switches it off.
#pragma once

namespace Mihawk {

bool wokeToBeep();     // true when this start is only for the next beep
void beepAndSleep();   // never returns

}  // namespace Mihawk
