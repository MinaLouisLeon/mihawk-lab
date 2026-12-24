// The friendly commands (D-028 points 59-62 and 67).
#include "Program.h"

using namespace Mihawk;
using namespace MihawkRobot;

Mihawk::Robot robot;
ServoSocket servo1(0), servo2(1);
Face face;
Speaker sound;

static int inside(int v, int low, int high) { return v < low ? low : v > high ? high : v; }

namespace Mihawk {

void Robot::forward(float cm, int speed) {
  program().act([&](Actions &a, int32_t id, uint32_t ms) { return a.forward(id, cm, speed, ms); });
}
void Robot::backward(float cm, int speed) { forward(-cm, speed); }
void Robot::turnRight(float degrees, int speed) { program().turn(degrees, speed); }
void Robot::turnLeft(float degrees, int speed) { program().turn(-degrees, speed); }
void Robot::drive(int left, int right) {
  program().act([&](Actions &a, int32_t, uint32_t) { return a.run(left, right); });
}
void Robot::stop() {
  program().locked([](Actions &a, uint32_t ms) { a.drive.stop(End::STOPPED, ms); });
}

float Robot::turned() { return program().turned(); }

void ServoSocket::move(int angle) {
  program().act([&](Actions &a, int32_t id, uint32_t ms) { return a.servoMove(id, number, inside(angle, 0, 180), 0, ms); });
}

void Face::show(FaceName f) {
  program().act([&](Actions &a, int32_t, uint32_t) { return a.showFace(f); });
}
void Face::show(const DistanceSensor &s) { program().show(s.port, PORT_DISTANCE); }
void Face::show(const LineSensor &s) { program().show(s.port, PORT_LINE); }
void Face::showTurned() {
  program().turned();  // warns when it can't be measured
  program().act([](Actions &a, int32_t, uint32_t ms) { return a.showValue({READ_MOTION, 0}, ms); });
}
void Face::showBattery() {
  program().act([](Actions &a, int32_t, uint32_t ms) { return a.showValue({READ_BATTERY, 0}, ms); });
}
void Face::radar(const ServoSocket &servo, const DistanceSensor &s) { program().show(s.port, PORT_DISTANCE, servo.number); }

void Speaker::note(const char *name, int ms) {
  const int hz = noteToHz(name);
  if (hz < 0 || ms < 1) return;
  const MihawkRobot::Sound::Note one = {static_cast<uint16_t>(hz), static_cast<uint16_t>(inside(ms, 1, 60000))};
  program().act([&](Actions &a, int32_t id, uint32_t now) { return a.play(id, &one, 1, now); });
}

float DistanceSensor::distance() { return port < 1 || port > 5 ? 400 : program().read(port, PORT_DISTANCE); }
bool LineSensor::seen() { return port >= 1 && port <= 5 && program().read(port, PORT_LINE) != 0; }

void blocksEnded() {
  program().locked([](Actions &a, uint32_t ms) { a.blocksEnded(ms); });
}

}  // namespace Mihawk

void together(Function first, Function second, Function third, Function fourth) {
  const Function given[] = {first, second, third, fourth};
  Function all[Program::MOST_TOGETHER];
  int count = 0;
  for (Function f : given)
    if (f) all[count++] = f;
  program().together(all, count);
}

void whenPressed(ButtonName button, Function run) { program().whenPressed(button, run); }
bool held(ButtonName button) { return program().held(button); }
void whenPickedUp(Function run) { program().whenMoved(Moved::PICKUP, run); }
void whenShaken(Function run) { program().whenMoved(Moved::SHAKE, run); }
void whenBumped(Function run) { program().whenMoved(Moved::BUMP, run); }
