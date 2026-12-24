// Analog port pins and the battery cells, read one after the other in the background.
#include "nano.h"

// Analog input of ports 1-4 (A pins), then the battery: A7 = between the cells, A6 = both cells.
static const uint8_t channels[6] = {1, 3, 2, 0, 7, 6};
static const uint8_t MIDDLE = 4, TOTAL = 5;
static const uint8_t SAMPLES = 32;

static volatile uint16_t values[4];
static volatile uint16_t cells[2];
static volatile bool haveBattery;
static uint16_t sums[2];
static uint8_t samples;
static uint8_t now;
static bool settled;

static void start(uint8_t input) {
  now = input;
  settled = false;
  ADMUX = _BV(REFS0) | channels[input];
  ADCSRA |= _BV(ADSC);
}

void analogBegin() {
  ADCSRA = _BV(ADEN) | _BV(ADPS2) | _BV(ADPS1) | _BV(ADPS0);
  start(MIDDLE);
}

uint16_t analogValue(uint8_t port) {
  uint16_t v;
  if (pinModeOf(port * 2) != MODE_ANALOG) return 0;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) v = values[port];
  return v;
}

bool batteryReady() { return haveBattery; }
uint16_t batteryCell(uint8_t cell) {
  uint16_t v;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) v = cells[cell];
  return v;
}

// Two equal 100k resistors halve each battery voltage, and 1024 steps are 5 V.
static uint16_t toMillivolts(uint16_t sum) { return (uint32_t)sum * 10000 / (1024UL * SAMPLES); }

void analogLoop() {
  if (ADCSRA & _BV(ADSC)) return;
  uint16_t value = ADC;
  // The first reading after changing the input isn't exact yet: read again.
  if (!settled) {
    settled = true;
    ADCSRA |= _BV(ADSC);
    return;
  }
  if (now < 4) {
    ATOMIC_BLOCK(ATOMIC_RESTORESTATE) values[now] = value;
  } else {
    sums[now - MIDDLE] += value;
    if (now == TOTAL && ++samples == SAMPLES) {
      uint16_t middle = toMillivolts(sums[0]), total = toMillivolts(sums[1]);
      ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
        cells[0] = middle;
        cells[1] = total > middle ? total - middle : 0;
        haveBattery = true;
      }
      sums[0] = sums[1] = 0;
      samples = 0;
    }
  }
  uint8_t next = now;
  do next = next < TOTAL ? next + 1 : 0;
  while (next < 4 && pinModeOf(next * 2) != MODE_ANALOG);
  start(next);
}
