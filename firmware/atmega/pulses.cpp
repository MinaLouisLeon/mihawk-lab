// Exact timing on the port pins. Every change on an input pin is timed by an interrupt, so a
// pulse is measured even if the hub asks for it a little late (docs/protocol/hub-to-nano.md, rule 6).
#include "nano.h"

struct Pulse {
  uint32_t change;     // time of the last change
  uint32_t end[2];     // when the last low [0] and high [1] pulse ended
  uint32_t length[2];  // how long it was
  bool fresh[2];       // not used or forgotten yet
};
static volatile Pulse pulses[PINS];

// Port pin behind each chip pin of groups B, C and D; 0xFF = not a port pin.
static const uint8_t NOT = 0xFF;
static const uint8_t portPins[3][8] = {
    {NOT, 8, 9, NOT, NOT, NOT, NOT, NOT},
    {6, 0, 4, 2, NOT, NOT, NOT, NOT},
    {NOT, NOT, 1, 3, NOT, 5, 7, NOT},
};
static volatile uint8_t *const masks[3] = {&PCMSK0, &PCMSK1, &PCMSK2};
static volatile uint8_t *const readers[3] = {&PINB, &PINC, &PIND};
static uint8_t before[3];

// A broken or wrongly wired part can change a pin so fast that the Nano has no time left.
// More than 100 changes in 8 ms switches the timing of that pin off and reports a problem.
static const uint8_t TOO_MANY = 100;
static uint8_t changeCount, changeWindow;
extern volatile unsigned long timer0_millis;

// Switches off the timing of the pins that change too fast.
static void stopFastPins(uint8_t group, uint8_t changed) {
  // Very fast changes can be over before "changed" is worked out, so look at the pins directly.
  uint8_t first = *readers[group], moved = changed;
  for (uint8_t i = 0; i < 100; i++) moved |= *readers[group] ^ first;
  moved &= *masks[group];
  if (!moved) return;
  *masks[group] &= ~moved;
  for (uint8_t bit = 0; bit < 8; bit++) {
    uint8_t pin = portPins[group][bit];
    if ((moved >> bit & 1) && pin != NOT) portProblem[pin / 2] = PROBLEM_TOO_FAST;
  }
  changeCount = 0;
  raiseEvent();
}

// Notes the time and the pins first. The rest is slower, so the servo and PWM timers may interrupt
// it; new pin changes and hub messages wait until it is done.
static void onChange(uint8_t group) {
  uint8_t now = *readers[group];
  uint32_t time = micros();
  uint8_t changed = (now ^ before[group]) & *masks[group];
  before[group] = now;
  uint8_t link = linkPause();
  PCICR = 0;
  sei();
  uint8_t window = (uint8_t)timer0_millis >> 3;
  if (window != changeWindow) {
    changeWindow = window;
    changeCount = 0;
  }
  if (++changeCount > TOO_MANY) stopFastPins(group, changed);
  for (uint8_t bit = 0; changed; bit++, changed >>= 1) {
    if (!(changed & 1)) continue;
    uint8_t pin = portPins[group][bit];
    if (pin == NOT) continue;
    volatile Pulse &p = pulses[pin];
    uint8_t ended = (now >> bit & 1) ? 0 : 1;
    p.end[ended] = time;
    p.length[ended] = time - p.change;
    p.fresh[ended] = true;
    p.change = time;
    if (portDevice(pin / 2) == DEVICE_PINS) {
      newValues |= _BV(pin / 2);
      raiseEvent();
    }
  }
  cli();
  PCICR = 7;
  linkResume(link);
}
ISR(PCINT0_vect) { onChange(0); }
ISR(PCINT1_vect) { onChange(1); }
ISR(PCINT2_vect) { onChange(2); }

void pulseWatch(uint8_t pin, bool on) {
  for (uint8_t group = 0; group < 3; group++)
    for (uint8_t bit = 0; bit < 8; bit++) {
      if (portPins[group][bit] != pin) continue;
      ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
        if (on) {
          bool high = pinIsHigh(pin);
          before[group] = (before[group] & ~_BV(bit)) | (high ? _BV(bit) : 0);
          pulses[pin].change = micros();
          pulses[pin].fresh[0] = pulses[pin].fresh[1] = false;
          *masks[group] |= _BV(bit);
          PCICR = 7;
        } else {
          *masks[group] &= ~_BV(bit);
        }
      }
    }
}

void pulseForget(uint8_t pin) {
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) pulses[pin].fresh[0] = pulses[pin].fresh[1] = false;
}

// Gives the last pulse of this level, if it started at or after notBefore.
bool pulseTake(uint8_t pin, bool level, uint32_t notBefore, uint32_t &length) {
  bool found = false;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    volatile Pulse &p = pulses[pin];
    if (p.fresh[level]) {
      length = p.length[level];
      found = (int32_t)(p.end[level] - length - notBefore) >= 0;
      if (found) p.fresh[level] = false;
    }
  }
  return found;
}

// ---- pulseIn and exact pulses for raw code ----
static volatile uint32_t writeTime[PORTS];
static volatile bool writeRecent[PORTS];
static const uint16_t WRITE_COUNTS_MS = 50;

static volatile bool measuring, ready;
static volatile uint8_t measurePin, measureLevel;
static volatile uint16_t measureWait;
static volatile uint32_t measureFrom, measureStart, result;

static volatile bool sending;
static volatile uint8_t sendPin, sendLevel;
static volatile uint16_t sendUs;

void pulseNoteWrite(uint8_t pin) {
  uint8_t other = pin ^ 1;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    writeTime[pin / 2] = micros();
    writeRecent[pin / 2] = true;
    pulses[other].fresh[0] = pulses[other].fresh[1] = false;
  }
}

Result pulseMeasure(uint8_t pin, uint8_t level, uint16_t waitMs) {
  if (pin >= PINS || level > 1) return WRONG_VALUE;
  uint8_t mode = pinModeOf(pin), port = pin / 2;
  if (portDevice(port) != DEVICE_PINS || (mode != MODE_INPUT && mode != MODE_INPUT_PULLUP)) return NOT_POSSIBLE;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    uint32_t now = micros();
    if (writeRecent[port] && now - writeTime[port] < WRITE_COUNTS_MS * 1000UL) {
      measureFrom = writeTime[port];
    } else {
      measureFrom = now;
      pulses[pin].fresh[0] = pulses[pin].fresh[1] = false;
    }
    writeRecent[port] = false;
    measurePin = pin;
    measureLevel = level;
    measureWait = waitMs;
    measureStart = millis();
    ready = false;
    result = 0;
    measuring = true;
  }
  return DONE;
}

Result pulseSend(uint8_t pin, uint8_t level, uint16_t us) {
  if (pin >= PINS || level > 1 || us == 0) return WRONG_VALUE;
  if (portDevice(pin / 2) != DEVICE_PINS || pinModeOf(pin) != MODE_OUTPUT || sending) return NOT_POSSIBLE;
  pulseNoteWrite(pin);
  sendPin = pin;
  sendLevel = level;
  sendUs = us;
  sending = true;
  return DONE;
}

bool pulseReady() { return ready; }
uint32_t pulseLength() {
  uint32_t v;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) v = result;
  return v;
}

void pulsesReset() {
  measuring = sending = ready = false;
}

void pulsesLoop() {
  if (sending) {
    uint8_t pin = sendPin;
    bool level = sendLevel;
    const uint16_t us = sendUs;
    if (us < 24) {
      // Short enough to hold everything else back, so it is exact.
      ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
        pinDrive(pin, level);
        delayMicroseconds(us);
        pinDrive(pin, !level);
      }
    } else {
      // Counted from the clock, so work in between doesn't make the pulse longer.
      pinDrive(pin, level);
      const uint32_t start = micros();
      while (micros() - start < us) {}
    }
    // The port may have been switched off meanwhile; then the pin must stay off.
    if (pinModeOf(pin) == MODE_OUTPUT) pinDrive(pin, !level);
    else if (pinModeOf(pin) != MODE_INPUT_PULLUP) pinDrive(pin, false);
    sending = false;
  }
  if (measuring) {
    uint32_t length = 0;
    bool found = pulseTake(measurePin, measureLevel, measureFrom, length);
    ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
      if (measuring && (found || millis() - measureStart >= measureWait)) {
        result = length;
        if (!found) result = 0;
        measuring = false;
        ready = true;
        raiseEvent();
      }
    }
  }
}
