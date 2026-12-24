#include "HubBattery.h"
#include <Arduino.h>
#include "HubNano.h"
#include "HubScreen.h"
#include "HubSleep.h"

namespace Mihawk {

static const uint32_t EVERY_MS = 1000;
static const uint32_t EMPTY_SHOWN_MS = 10000;  // then the hub sleeps and beeps (start value)

void HubBattery::loop(bool hubOn) {
  if (!hubOn) {
    gauge.hubSwitchedOff();
    cell1 = cell2 = 0;
  }
  if (nanoKeeper.state() == MihawkPort::NanoKeeper::READY && millis() - last >= EVERY_MS) {
    last = millis();
    if (nanoLink.battery(cell1, cell2) == MihawkPort::OK) gauge.add(cell1, cell2);
  }
  if (gauge.state() != BATTERY_EMPTY) {
    emptySince = 0;
    return;
  }
  if (!emptySince) {
    emptySince = millis();
    nanoLink.stop();
  }
  if (millis() - emptySince < EMPTY_SHOWN_MS) return;
  nanoLink.sleep();
  screenDark();
  beepAndSleep();
}

}  // namespace Mihawk
