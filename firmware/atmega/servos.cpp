// Two servos (D4 and D7) on timer 1. Each gets a pulse of 0.5 to 2.5 ms every 20 ms.
#include "nano.h"

static const uint16_t FRAME = 40000;  // 20 ms; one count = 0.5 us

struct Servo {
  volatile bool on;
  volatile uint16_t frames;   // frames left in a slow move
  volatile int32_t position;  // pulse length in counts, times 256
  volatile int32_t step;
  volatile uint16_t target;  // counts
  uint16_t next;  // when the next pulse starts
  bool high;
};
static Servo servos[SERVOS];
static bool wasMoving[SERVOS];

// Other work can make an interrupt start up to about 20 us late, and a pulse that is 10 us wrong
// already moves a servo by 1 degree. So the length is counted from the real start of the pulse,
// and the end interrupt comes a little early and waits for the exact moment.
static const uint16_t EARLY = 48;  // 24 us

static inline void tick(Servo &s, uint8_t mask, volatile uint16_t &alarm) {
  if (s.high) {
    uint16_t end = alarm + EARLY;
    while ((int16_t)(TCNT1 - end) < 0) {}
    PORTD &= ~mask;
    s.high = false;
    alarm = s.next;
    return;
  }
  s.next = alarm + FRAME;
  if (!s.on) {
    alarm = s.next;
    return;
  }
  if (s.frames) {
    s.frames--;
    s.position += s.step;
    if (!s.frames) s.position = (int32_t)s.target << 8;
  }
  uint16_t width = s.position >> 8;
  PORTD |= mask;
  alarm = TCNT1 + width - EARLY;
  s.high = true;
}
ISR(TIMER1_COMPA_vect) { tick(servos[0], _BV(PD4), OCR1A); }
ISR(TIMER1_COMPB_vect) { tick(servos[1], _BV(PD7), OCR1B); }

void servosBegin() {
  PORTD &= ~(_BV(PD4) | _BV(PD7));
  DDRD |= _BV(PD4) | _BV(PD7);
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    TCCR1A = 0;
    TCCR1B = _BV(CS11);
    TCNT1 = 0;
    OCR1A = 1000;
    OCR1B = 1000 + FRAME / 2;  // half a frame later, so the two never disturb each other
    TIFR1 = _BV(OCF1A) | _BV(OCF1B);
    TIMSK1 = _BV(OCIE1A) | _BV(OCIE1B);
  }
}

Result servoMove(uint8_t servo, uint16_t us, uint16_t ms) {
  if (servo >= SERVOS || us < SERVO_MIN_US || us > SERVO_MAX_US) return WRONG_VALUE;
  Servo &s = servos[servo];
  uint16_t target = us * 2;
  uint16_t frames = ms / 20;
  bool wasOn;
  int32_t from;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    wasOn = s.on;
    from = s.position;
  }
  // A servo that was off has no known position, so its first move is at once.
  if (!wasOn) frames = 0;
  int32_t step = frames ? (((int32_t)target << 8) - from) / frames : 0;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    s.target = target;
    s.step = step;
    s.frames = frames;
    if (!frames) s.position = (int32_t)target << 8;
    s.on = true;
  }
  return DONE;
}

Result servoOff(uint8_t servo) {
  if (servo >= SERVOS) return WRONG_VALUE;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    servos[servo].on = false;
    servos[servo].frames = 0;
  }
  return DONE;
}

bool servoMoving(uint8_t servo) {
  bool moving;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) moving = servos[servo].frames != 0;
  return moving;
}

void servosLoop() {
  for (uint8_t i = 0; i < SERVOS; i++) {
    bool moving = servoMoving(i);
    if (wasMoving[i] && !moving) raiseEvent();
    wasMoving[i] = moving;
  }
}
