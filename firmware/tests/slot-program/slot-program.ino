// A small program for the bench test of the Launcher (D-014 stack 9, D-028). Copy the compiled
// slot-program.ino.bin to the card as /slots/01-test/program.bin.
// What must happen on a real hub:
//   hold OK          back to the Launcher, with this program selected
//   type c + Enter   it crashes; the Launcher says "Program stopped"
//   type h + Enter   it hangs without crashing; holding OK still leaves it
//   switch off, on   the Launcher starts
#include <HubStart.h>
#include <Mihawk.h>

void setup() {
  Serial.begin(115200);
  Serial.printf("Test program, Mihawk %s, started as a program: %s\n", Mihawk::version(), Mihawk::runningAsProgram() ? "yes" : "no");
}

void loop() {
  static uint32_t seconds = 0;
  const int c = Serial.read();
  if (c == 'c') abort();
  if (c == 'h')
    for (;;) delay(1000);
  if (millis() / 1000 != seconds) Serial.printf("%lu s\n", static_cast<unsigned long>(seconds = millis() / 1000));
}
