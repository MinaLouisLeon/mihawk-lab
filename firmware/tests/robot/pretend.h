// A pretend robot for the tests: it moves like a real one, and tells what the hub's parts are asked to do.
#pragma once
#include <MihawkRobot.h>
#include <math.h>
#include <stdio.h>
#include <string.h>

static uint32_t now = 1000;

// Two wheels, a battery and a motion sensor with a drift. The left wheel is a little stronger,
// as real TT motors are never the same.
template <class Base>
struct PretendRobot : Base {
  MihawkRobot::Drive::Output power = {0, 0, false};
  double left = 0, right = 0;  // wheel speed, cm/s
  double cm = 0, degrees = 0;  // positive = right
  double stronger = 1.08, drift = 1.5, volts = 8.0;
  bool stuck = false, nano = true;
  int hz = 0;
  uint16_t mm = 123, bits = 0, analog[4] = {};
  uint8_t problem = 0, problems = 0;
  uint32_t measured = 0;

  void step(double s) {
    const auto speed = [&](int p) {
      const double v = fabs(p / 1000.0 * volts);
      return v < 1.2 ? 0 : (v - 1.2) / 4.8 * 70 * (p < 0 ? -1 : 1);
    };
    const double wantLeft = stuck ? 0 : speed(power.left) * stronger, wantRight = stuck ? 0 : speed(power.right);
    left += (wantLeft - left) * s / 0.08;
    right += (wantRight - right) * s / 0.08;
    cm += (left + right) / 2 * s;
    degrees += (left - right) / 13 * s * 57.2958;  // wheels 13 cm apart
  }
  double turning() const { return (left - right) / 13 * 57.2958; }

  void motors(const MihawkRobot::Drive::Output &p) override { power = p; }
  void tone(int f) override {
    if (f != hz) printf("tone %d\n", f);
    hz = f;
  }
  bool did(const char *what, int a, int b = -1, int c = -1) {
    printf("nano %s %d", what, a);
    if (b >= 0) printf(" %d", b);
    if (c >= 0) printf(" %d", c);
    printf("\n");
    return nano;
  }
  bool servo(uint8_t s, uint16_t us, uint16_t ms) override { return did("servo", s, us, ms); }
  bool servoOff(uint8_t s) override { return did("servoOff", s); }
  bool nanoStop() override { return did("stop", 0); }
  bool portSetup(uint8_t port, MihawkPort::Device d) override {
    measured = now;
    return did("port", port, d);
  }
  bool distance(uint8_t, uint16_t &v, uint16_t &age, uint8_t &p) override {
    v = mm;
    age = static_cast<uint16_t>(now - measured > 70 ? 30 : now - measured);
    p = problem;
    return nano;
  }
  bool pinMode(uint8_t pin, MihawkPort::Mode m) override { return did("mode", pin, m); }
  bool pinWrite(uint8_t pin, bool high) override { return did("write", pin, high); }
  bool pinPwm(uint8_t pin, uint8_t v) override { return did("pwm", pin, v); }
  bool pins(uint16_t &b, uint16_t a[4]) override {
    b = bits;
    memcpy(a, analog, sizeof(analog));
    return nano;
  }
  uint8_t portProblems() override { return problems; }
  uint32_t pulseUs = 0, pulseAt = 0;  // the Nano is ready 20 ms after it was asked
  bool pulseMeasure(uint8_t pin, bool level, uint16_t waitMs) override {
    pulseAt = now + (pulseUs ? 20 : waitMs);
    return did("pulse", pin, level, waitMs);
  }
  bool pulseResult(bool &ready, uint32_t &us) override {
    ready = now >= pulseAt;
    us = pulseUs;
    return nano;
  }
};
