// A small program for the bench test of the Launcher and the hub library (D-014 stack 9, D-028).
// Copy the compiled slot-program.ino.bin to the card as /slots/01-test/program.bin.
// What must happen on a real hub:
//   at the start     a happy face, and a note
//   right button     drives a square of 20 cm
//   left button      servo 1 moves while a melody plays
//   hold OK          back to the Launcher, with this program selected
//   type d + Enter   the distance on port 2; without the sensor "Check port 2"
//   type p + Enter   the same distance, measured with pulseIn: both must be equal (D-020)
//   type c + Enter   it crashes; the Launcher says "Program stopped"
//   type h + Enter   it hangs without crashing; holding OK still leaves it
//   type m + Enter   the memory that is left
//   switch off, on   the Launcher starts
#include <Mihawk.h>
#include <Servo.h>

DistanceSensor sonar(2);

void square() {
  for (int i = 0; i < 4; i++) {
    robot.forward(20);
    robot.turnRight(90);
  }
}
void wave() {
  servo1.move(150);
  servo1.move(30);
}
void sing() {
  sound.note("C4", 400);
  sound.note("E4", 400);
  sound.note("G4", 800);
}
void waveAndSing() { together(wave, sing); }

float distanceWithPulse() {
  pinMode(PORT2_A, OUTPUT);
  pinMode(PORT2_B, INPUT);
  digitalWrite(PORT2_A, HIGH);
  delayMicroseconds(10);
  digitalWrite(PORT2_A, LOW);
  return pulseIn(PORT2_B, HIGH, 30000) / 58.0;
}

void setup() {
  Serial.begin(115200);
  Serial.printf("Test program, Mihawk %s\n", Mihawk::version());
  face.show(HAPPY);
  sound.note("C5", 200);
  whenPressed(BUTTON_RIGHT, square);
  whenPressed(BUTTON_LEFT, waveAndSing);
}

void loop() {
  const int c = Serial.read();
  if (c == 'd') Serial.printf("%.1f cm\n", sonar.distance());
  if (c == 'p') Serial.printf("%.1f cm with pulseIn\n", distanceWithPulse());
  if (c == 'm') Serial.printf("%u bytes free, at least %u until now\n", ESP.getFreeHeap(), ESP.getMinFreeHeap());
  if (c == 'c') abort();
  if (c == 'h')
    for (;;) {}
  delay(20);
}
