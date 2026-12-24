// Port pins and software PWM.
#include "nano.h"

// Where each port pin is on the chip, from hardware/carrier/single-layer-v2/pin-map.md.
struct Place {
  uint8_t group;  // 0 = B, 1 = C, 2 = D
  uint8_t mask;
};
static const Place places[PINS] = {
    {1, _BV(1)}, {2, _BV(2)},  // port 1: A1, D2
    {1, _BV(3)}, {2, _BV(3)},  // port 2: A3, D3
    {1, _BV(2)}, {2, _BV(5)},  // port 3: A2, D5
    {1, _BV(0)}, {2, _BV(6)},  // port 4: A0, D6
    {0, _BV(1)}, {0, _BV(2)},  // port 5: D9, D10
};
static volatile uint8_t *const inputs[3] = {&PINB, &PINC, &PIND};
static volatile uint8_t *const directions[3] = {&DDRB, &DDRC, &DDRD};
static volatile uint8_t *const outputs[3] = {&PORTB, &PORTC, &PORTD};

volatile uint8_t newValues;
volatile uint8_t portProblem[PORTS];
static volatile uint8_t devices[PORTS];
static volatile uint8_t modes[PINS];
static uint8_t pwmValues[PINS];

uint8_t problemBits() {
  uint8_t bits = 0;
  for (uint8_t i = 0; i < PORTS; i++)
    if (portProblem[i]) bits |= _BV(i);
  return bits;
}

// ---- Software PWM ----
// One round is 8 steps, each twice as long as the one before (32 us to 4.1 ms), about 122 rounds
// a second. Each step switches on the pins whose value has that bit. This needs only 8 interrupts
// a round, so it doesn't disturb the servos.
static uint8_t steps[8][3], nextSteps[8][3];
static uint8_t pwmPins[3], nextPwmPins[3];
static volatile bool stepsChanged;
static uint8_t stepNow;

ISR(TIMER2_COMPA_vect) {
  stepNow = (stepNow + 1) & 7;
  uint8_t top = (2 << stepNow) - 1;
  OCR2A = top;
  if (TCNT2 >= top) TCNT2 = top - 1;  // came late: don't miss the next step
  if (stepNow == 0 && stepsChanged) {
    memcpy(steps, nextSteps, sizeof(steps));
    memcpy(pwmPins, nextPwmPins, sizeof(pwmPins));
    stepsChanged = false;
  }
  const uint8_t *s = steps[stepNow];
  PORTB = (PORTB & ~pwmPins[0]) | s[0];
  PORTC = (PORTC & ~pwmPins[1]) | s[1];
  PORTD = (PORTD & ~pwmPins[2]) | s[2];
}

// Prepares the steps for the current values. A pin leaves PWM at once, so it can't be switched on again.
static void pwmUpdate() {
  stepsChanged = false;
  memset(nextSteps, 0, sizeof(nextSteps));
  memset(nextPwmPins, 0, sizeof(nextPwmPins));
  bool any = false;
  for (uint8_t pin = 0; pin < PINS; pin++) {
    if (modes[pin] != MODE_PWM) continue;
    any = true;
    const Place &p = places[pin];
    nextPwmPins[p.group] |= p.mask;
    for (uint8_t bit = 0; bit < 8; bit++)
      if (pwmValues[pin] & _BV(bit)) nextSteps[bit][p.group] |= p.mask;
  }
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    for (uint8_t g = 0; g < 3; g++) {
      pwmPins[g] &= nextPwmPins[g];
      for (uint8_t bit = 0; bit < 8; bit++) steps[bit][g] &= nextPwmPins[g];
    }
    stepsChanged = true;
    if (any && !TIMSK2) {
      stepNow = 7;
      TCNT2 = 0;
      OCR2A = 1;
      TIFR2 = _BV(OCF2A);
      TIMSK2 = _BV(OCIE2A);
    } else if (!any) {
      TIMSK2 = 0;
    }
  }
}

// ---- Pins ----
void pinsBegin() {
  TCCR2A = _BV(WGM21);             // count up to OCR2A
  TCCR2B = _BV(CS22) | _BV(CS21);  // one count = 16 us
  TIMSK2 = 0;
  for (uint8_t pin = 0; pin < PINS; pin++) {
    const Place &p = places[pin];
    *directions[p.group] &= ~p.mask;
    *outputs[p.group] &= ~p.mask;
  }
}

uint8_t portDevice(uint8_t port) { return devices[port]; }
uint8_t pinModeOf(uint8_t pin) { return modes[pin]; }

bool pinIsHigh(uint8_t pin) {
  const Place &p = places[pin];
  return *inputs[p.group] & p.mask;
}

uint16_t pinsState() {
  uint16_t bits = 0;
  for (uint8_t pin = 0; pin < PINS; pin++)
    if (modes[pin] != MODE_OFF && modes[pin] != MODE_ANALOG && pinIsHigh(pin)) bits |= 1u << pin;
  return bits;
}

void pinDrive(uint8_t pin, bool high) {
  const Place &p = places[pin];
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    if (high) *outputs[p.group] |= p.mask;
    else *outputs[p.group] &= ~p.mask;
  }
}

static void applyMode(uint8_t pin, uint8_t mode) {
  bool wasPwm = modes[pin] == MODE_PWM;
  bool output = mode == MODE_OUTPUT || mode == MODE_PWM;
  const Place &p = places[pin];
  pulseWatch(pin, false);
  modes[pin] = mode;
  pwmValues[pin] = 0;
  if (wasPwm || mode == MODE_PWM) pwmUpdate();
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    if (mode == MODE_INPUT_PULLUP) *outputs[p.group] |= p.mask;
    else *outputs[p.group] &= ~p.mask;
    if (output) *directions[p.group] |= p.mask;
    else *directions[p.group] &= ~p.mask;
    // Analog pins: the on/off reader is switched off, which saves power and noise.
    if (p.group == 1) {
      if (mode == MODE_ANALOG) DIDR0 |= p.mask;
      else DIDR0 &= ~p.mask;
    }
  }
  if (mode == MODE_INPUT || mode == MODE_INPUT_PULLUP) pulseWatch(pin, true);
}

Result portSetup(uint8_t port, uint8_t device) {
  if (device > DEVICE_DISTANCE) return WRONG_VALUE;
  uint8_t a = port * 2, b = a + 1;
  devices[port] = DEVICE_NONE;
  applyMode(a, MODE_OFF);
  applyMode(b, MODE_OFF);
  portProblem[port] = PROBLEM_NONE;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) newValues &= ~_BV(port);
  if (device == DEVICE_DISTANCE) {
    // Trigger on signal 1 (A), echo on signal 2 (B). The echo pull-up makes a missing sensor
    // look "always on", so it is noticed.
    applyMode(a, MODE_OUTPUT);
    applyMode(b, MODE_INPUT_PULLUP);
    distanceReset(port);
  }
  devices[port] = device;
  return DONE;
}

Result pinSetMode(uint8_t pin, uint8_t mode) {
  if (pin >= PINS || mode > MODE_ANALOG) return WRONG_VALUE;
  if (devices[pin / 2] != DEVICE_PINS) return NOT_POSSIBLE;
  if (mode == MODE_ANALOG && (pin % 2 || pin / 2 == 4)) return NOT_POSSIBLE;
  portProblem[pin / 2] = PROBLEM_NONE;
  applyMode(pin, mode);
  return DONE;
}

Result pinWrite(uint8_t pin, uint8_t value) {
  if (pin >= PINS || value > 1) return WRONG_VALUE;
  if (devices[pin / 2] != DEVICE_PINS || modes[pin] != MODE_OUTPUT) return NOT_POSSIBLE;
  pulseNoteWrite(pin);
  pinDrive(pin, value);
  return DONE;
}

Result pinPwm(uint8_t pin, uint8_t value) {
  if (pin >= PINS) return WRONG_VALUE;
  if (devices[pin / 2] != DEVICE_PINS || modes[pin] != MODE_PWM) return NOT_POSSIBLE;
  pwmValues[pin] = value;
  pwmUpdate();
  return DONE;
}

void outputsOff() {
  for (uint8_t pin = 0; pin < PINS; pin++) {
    if (devices[pin / 2] != DEVICE_PINS) continue;
    ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
      if (modes[pin] == MODE_OUTPUT || modes[pin] == MODE_PWM) applyMode(pin, MODE_OFF);
    }
  }
}

void portsOff() {
  for (uint8_t port = 0; port < PORTS; port++) portSetup(port, DEVICE_NONE);
  pulsesReset();
}
