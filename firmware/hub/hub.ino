// Mihawk hub firmware: the Launcher and system services (D-025).
// Stage 0 stub: it only compiles, so the release workflow has an image to build.
#include <Mihawk.h>

void setup() {
  Serial.begin(115200);
  Serial.println(Mihawk::version());
}

void loop() {}
