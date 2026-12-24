#include "Ports.h"
#include "Program.h"

using namespace MihawkPort;
using namespace MihawkRobot;

static int inside(int v, int low, int high) { return v < low ? low : v > high ? high : v; }

namespace Mihawk {

static bool isPin(uint8_t name) { return name >= PORT1_A && name <= PORT5_B; }
static bool isMotor(uint8_t name) { return name == MOTOR_A || name == MOTOR_B; }

void portMode(uint8_t name, PortJob job) {
  if (isPin(name)) program().pinMode(name - PORT1_A, job == JOB_OUTPUT ? MODE_OUTPUT : job == JOB_PULLUP ? MODE_INPUT_PULLUP : MODE_INPUT);
}
void portWrite(uint8_t name, bool high) {
  if (isPin(name)) program().pinWrite(name - PORT1_A, high);
  if (isMotor(name)) program().motor(name - MOTOR_A, high ? 100 : 0);
}
int portRead(uint8_t name) { return isPin(name) ? program().pinRead(name - PORT1_A, false) : 0; }
int portAnalogRead(uint8_t name) { return isPin(name) ? program().pinRead(name - PORT1_A, true) : 0; }
void portAnalogWrite(uint8_t name, int value) {
  if (isPin(name)) program().pinPwm(name - PORT1_A, inside(value, 0, 255));
  if (isMotor(name)) program().motor(name - MOTOR_A, inside(value, -255, 255) * 100 / 255);
}
unsigned long portPulse(uint8_t name, bool level, unsigned long waitUs) {
  return isPin(name) ? program().pulse(name - PORT1_A, level, waitUs) : 0;
}

}  // namespace Mihawk

using Mihawk::program;

bool Servo::attach(uint8_t name) {
  socket = name == SERVO1 ? 0 : name == SERVO2 ? 1 : -1;
  return attached();
}
void Servo::write(int a) {
  if (!attached()) return;
  angle = inside(a, 0, 180);
  program().waitUntilReady();
  program().locked([&](Actions &r, uint32_t ms) { r.servoMove(0, socket, angle, 0, ms); });
}
void Servo::detach() {
  if (attached()) program().locked([&](Actions &r, uint32_t) { r.servoOff(socket); });
  socket = -1;
}
