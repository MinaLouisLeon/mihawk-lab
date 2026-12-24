// HC-SR04 distance sensors: one measurement at a time, port after port, so they don't hear each other.
#include "nano.h"

static const uint32_t ANSWER_US = 10000;    // the echo must start within this time
static const uint32_t LONGEST_US = 40000;   // no echo comes later than this
static const uint32_t FARTHEST_US = 23300;  // 4 m, the sensor's limit
static const uint8_t MISSES = 3;            // misses in a row before a problem is reported

static volatile uint16_t values[PORTS];
static volatile uint32_t times[PORTS];
static uint8_t misses[PORTS];
static uint8_t port;
static bool waiting;
static uint32_t pingTime, lastPing;

void distanceReset(uint8_t p) {
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    values[p] = NOTHING_IN_RANGE;
    times[p] = millis();
  }
  misses[p] = 0;
}

uint16_t distanceValue(uint8_t p) {
  uint16_t v;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) v = values[p];
  return v;
}

uint16_t distanceAge(uint8_t p) {
  uint32_t age;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) age = millis() - times[p];
  return age > 0xFFFF ? 0xFFFF : age;
}

static void miss() {
  if (misses[port] < MISSES && ++misses[port] == MISSES) {
    portProblem[port] = PROBLEM_NO_ANSWER;
    raiseEvent();
  }
}

static void finish(uint16_t mm) {
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    if (portDevice(port) == DEVICE_DISTANCE) {
      values[port] = mm;
      times[port] = millis();
      misses[port] = 0;
      portProblem[port] = PROBLEM_NONE;
      newValues |= _BV(port);
      raiseEvent();
    }
  }
}

void distanceLoop() {
  uint8_t trigger = port * 2, echo = trigger + 1;
  if (waiting) {
    if (portDevice(port) != DEVICE_DISTANCE) {
      waiting = false;
      return;
    }
    uint32_t length, passed = micros() - pingTime;
    if (pulseTake(echo, true, pingTime, length)) {
      finish(length > FARTHEST_US ? NOTHING_IN_RANGE : length * 343 / 2000);
      waiting = false;
    } else if (passed > ANSWER_US && !pinIsHigh(echo)) {
      // Look once more: the echo may have ended between the two checks.
      if (pulseTake(echo, true, pingTime, length)) finish(length > FARTHEST_US ? NOTHING_IN_RANGE : length * 343 / 2000);
      else miss();
      waiting = false;
    } else if (passed > LONGEST_US) {
      finish(NOTHING_IN_RANGE);
      waiting = false;
    }
    return;
  }

  if (millis() - lastPing < DISTANCE_EVERY_MS) return;
  for (uint8_t i = 0; i < PORTS; i++) {
    port = port + 1 < PORTS ? port + 1 : 0;
    if (portDevice(port) == DEVICE_DISTANCE) break;
  }
  if (portDevice(port) != DEVICE_DISTANCE) return;
  lastPing = millis();
  trigger = port * 2;
  echo = trigger + 1;
  // Always on: no sensor there (only our pull-up), or it is still busy with the last echo.
  if (pinIsHigh(echo)) {
    miss();
    return;
  }
  pulseForget(echo);
  pinDrive(trigger, true);
  delayMicroseconds(12);
  pinDrive(trigger, false);
  pingTime = micros();
  waiting = true;
}
