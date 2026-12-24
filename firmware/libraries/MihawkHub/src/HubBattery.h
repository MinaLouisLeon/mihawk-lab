// The battery of the hub: measured by the Nano, and what happens when it is empty (D-009, D-028 point 10).
#pragma once
#include "BatteryGauge.h"

namespace Mihawk {

struct HubBattery {
  BatteryGauge gauge;
  uint16_t cell1 = 0, cell2 = 0;  // mV, 0 = not measured yet
  void loop(bool hubOn);  // an empty battery: after a while the hub sleeps and beeps, and this doesn't come back

 private:
  uint32_t last = 0, emptySince = 0;
};

}  // namespace Mihawk
