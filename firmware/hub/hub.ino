// Mihawk hub firmware: the Launcher and system services (D-025).
// So far: the hub power check, the link to the Nano, and the Nano's updates.
#include <HubNano.h>
#include <Mihawk.h>
#include "nano_update.h"

void setup() {
  Serial.begin(115200);
  Serial.printf("Mihawk hub %s\n", Mihawk::version());
  Mihawk::nanoBegin();
}

void loop() {
  Mihawk::nanoLoop();
  nanoUpdateLoop();
  static uint8_t shown = 255;
  const uint8_t state = Mihawk::nanoKeeper.state();
  if (state != shown) {
    const char *names[] = {"hub switched off", "starting", "ready", "needs an update", "no answer"};
    Serial.printf("Nano: %s\n", names[shown = state]);
  }
  delay(5);
}
