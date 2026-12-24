// The round screen in the face module, with LVGL (D-014 stack 9, D-022).
#pragma once

namespace Mihawk {

void screenBegin();     // starts LVGL; the face may be missing
void screenLoop();      // call every few ms: draws, and notices a face plugged in or out
void screenDrawNow();   // draws everything that is waiting, before a long job
void screenDark();      // before deep sleep
bool facePluggedIn();

}  // namespace Mihawk
