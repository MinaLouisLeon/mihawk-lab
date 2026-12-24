// The real robot behind the shared robot code (MihawkRobot): `Base` is Body for live mode, Parts for programs.
#pragma once
#include <Arduino.h>
#include <MihawkRobot.h>
#include "HubMotors.h"
#include "HubNano.h"

namespace Mihawk {

// From the learner's test drive (D-028 point 5), in the hub's own memory.
void saveCmPerSecond(float v);
void loadCmPerSecond(MihawkRobot::Drive &drive);

template <class Base>
class HubParts : public Base {
  typedef MihawkPort::NanoKeeper Keeper;
  static bool good(MihawkPort::Answer a) { return a == MihawkPort::OK; }

 public:
  static bool nano() { return nanoKeeper.state() == Keeper::READY; }
  void motors(const MihawkRobot::Drive::Output &p) override { motorsWrite(p.left, p.right, p.brake); }
  void tone(int hz) override { buzzerTone(hz); }
  bool servo(uint8_t s, uint16_t us, uint16_t ms) override { return nano() && good(nanoLink.servoMove(s, us, ms)); }
  bool servoOff(uint8_t s) override { return nano() && good(nanoLink.servoOff(s)); }
  bool nanoStop() override { return nano() && good(nanoLink.stop()); }
  bool portSetup(uint8_t port, MihawkPort::Device device) override { return nano() && good(nanoLink.portSetup(port, device)); }
  bool distance(uint8_t port, uint16_t &mm, uint16_t &age, uint8_t &problem) override {
    MihawkPort::PortValue v;
    if (!nano() || !good(nanoLink.portRead(port, v))) return false;
    mm = v.value;
    age = v.age;
    problem = v.problem;
    return true;
  }
  bool pinMode(uint8_t pin, MihawkPort::Mode mode) override { return nano() && good(nanoLink.pinMode(pin, mode)); }
  bool pinWrite(uint8_t pin, bool high) override { return nano() && good(nanoLink.pinWrite(pin, high)); }
  bool pinPwm(uint8_t pin, uint8_t value) override { return nano() && good(nanoLink.pinPwm(pin, value)); }
  bool pins(uint16_t &bits, uint16_t analog[4]) override {
    MihawkPort::PinValues v;
    if (!nano() || !good(nanoLink.pinsRead(v))) return false;
    bits = v.pins;
    memcpy(analog, v.analog, sizeof(v.analog));
    return true;
  }
  uint8_t portProblems() override { return nano() ? nanoKeeper.lastStatus().problems : 0; }
  bool pulseMeasure(uint8_t pin, bool level, uint16_t waitMs) override { return nano() && good(nanoLink.pulseMeasure(pin, level, waitMs)); }
  bool pulseResult(bool &ready, uint32_t &us) override { return nano() && good(nanoLink.pulseResult(ready, us)); }
};

}  // namespace Mihawk
