// The Mihawk hub library: friendly commands, and the normal Arduino commands with port names
// (D-020, D-028 points 59-67).
//
//   DistanceSensor sonar(2);            // plugged into port 2
//   void setup() {
//     face.show(HAPPY);
//     robot.forward(30);                // cm; the next line waits until it is done
//     if (sonar.distance() < 20) robot.turnRight(90);
//   }
//   void loop() {}
#pragma once
#include <stdint.h>
#include "PortNames.h"
#include "Ports.h"
#ifdef ARDUINO
#include <Arduino.h>
#include <HubVersion.h>
#include "HubArduino.h"
#endif

namespace Mihawk {

typedef void (*Function)();

class Robot {
 public:
  void forward(float cm, int speed = 50);  // speed 1-100
  void backward(float cm, int speed = 50);
  void turnRight(float degrees, int speed = 50);
  void turnLeft(float degrees, int speed = 50);
  void drive(int left, int right);  // -100 to 100, until something else
  void stop();
  float turned();  // degrees since the start, right is plus
};

class ServoSocket {
  friend class Face;

 public:
  constexpr explicit ServoSocket(uint8_t number) : number(number) {}
  void move(int angle);  // 0-180

 private:
  uint8_t number;
};

class Speaker {
 public:
  void note(const char *name, int ms);  // "C4", "F#5", "Bb3"; "-" is silence
};

class DistanceSensor {
  friend class Face;

 public:
  constexpr explicit DistanceSensor(int port) : port(port) {}
  float distance();  // cm; 400 when nothing is near

 private:
  int port;
};

class LineSensor {
  friend class Face;

 public:
  constexpr explicit LineSensor(int port) : port(port) {}
  bool seen();

 private:
  int port;
};

// On the screen, until something else is shown. The hub keeps the values up to date.
class Face {
 public:
  void show(FaceName face);
  void show(const DistanceSensor &sensor);
  void show(const LineSensor &sensor);
  void showTurned();
  void showBattery();
  void radar(const ServoSocket &servo, const DistanceSensor &sensor);  // it moves the servo by itself
};

// The app writes this at the end of the blocks: motors and sound stop, the servos hold, the last
// face stays (D-028 point 63).
void blocksEnded();

}  // namespace Mihawk

using Mihawk::DistanceSensor;
using Mihawk::LineSensor;
extern Mihawk::Robot robot;
extern Mihawk::ServoSocket servo1, servo2;
extern Mihawk::Face face;
extern Mihawk::Speaker sound;

// Runs them at the same time. The next line waits until all are done.
void together(Mihawk::Function first, Mihawk::Function second, Mihawk::Function third = nullptr, Mihawk::Function fourth = nullptr);
// Runs it each time the button is pressed. A press while it is still running does nothing.
void whenPressed(ButtonName button, Mihawk::Function run);
bool held(ButtonName button);  // is it down now?
// Like whenPressed, when someone picks the robot up, shakes it or bumps it.
void whenPickedUp(Mihawk::Function run);
void whenShaken(Mihawk::Function run);
void whenBumped(Mihawk::Function run);
