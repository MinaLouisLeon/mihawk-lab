// The Arduino commands on the names in PortNames.h. HubArduino.cpp connects them to the ESP32 tools.
#pragma once
#include "PortNames.h"

namespace Mihawk {

inline bool isPortName(uint8_t pin) { return pin >= PORT1_A && pin <= MOTOR_B; }

enum PortJob : uint8_t { JOB_INPUT, JOB_PULLUP, JOB_OUTPUT };
void portMode(uint8_t name, PortJob job);
void portWrite(uint8_t name, bool high);        // a motor: full speed forwards, or stop
int portRead(uint8_t name);
int portAnalogRead(uint8_t name);               // 0-1023, signal A of ports 1-4
void portAnalogWrite(uint8_t name, int value);  // 0-255; a motor also takes -255 to -1, backwards
unsigned long portPulse(uint8_t name, bool level, unsigned long waitUs);

}  // namespace Mihawk

// The usual Arduino servo, on SERVO1 and SERVO2. It doesn't wait until the servo has arrived.
class Servo {
 public:
  bool attach(uint8_t name);
  void write(int angle);  // 0-180
  int read() const { return angle; }
  bool attached() const { return socket >= 0; }
  void detach();

 private:
  int8_t socket = -1;
  int angle = 0;
};
