#include "HubParts.h"
#include <Preferences.h>

namespace Mihawk {

void saveCmPerSecond(float v) {
  Preferences store;
  store.begin("robot");
  store.putFloat("cmPerSecond", v);
  store.end();
}

void loadCmPerSecond(MihawkRobot::Drive &drive) {
  Preferences store;
  if (!store.begin("robot", true)) return;
  drive.setCmPerSecond(store.getFloat("cmPerSecond", drive.getCmPerSecond()));
  store.end();
}

}  // namespace Mihawk
