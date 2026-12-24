// Messages from the hub. The Nano is an I2C device; it never starts a message itself.
#include <util/twi.h>
#include "nano.h"

uint8_t restartReason();
extern volatile bool sleepWanted;

static uint8_t rx[MAX_MESSAGE], tx[MAX_MESSAGE];
static uint8_t last[MAX_MESSAGE], lastAnswer[MAX_MESSAGE];  // the last good message and its answer
static uint8_t rxCount, txCount, txIndex, lastCount, lastAnswerCount;
static bool rxTooLong;
static volatile bool setupNeeded = true;
static volatile bool contact;
static volatile uint32_t lastContact;

// "New event" line (D8): pulled low, or let go. The level converter pulls it up.
void raiseEvent() { DDRB |= _BV(PB0); }
static void clearEvent() { DDRB &= ~_BV(PB0); }

static void put(uint8_t v) { tx[txCount++] = v; }
static void put16(uint16_t v) { put(v); put(v >> 8); }
static uint16_t get16(const uint8_t *p) { return p[0] | (uint16_t)p[1] << 8; }

static void stopAll() {
  servoOff(0);
  servoOff(1);
  portsOff();
}

static uint8_t valuesExpected(uint8_t command) {
  switch (command) {
    case HELLO: case STATUS: case BATTERY: case STOP: case SLEEP: case PINS_READ: case PULSE_RESULT: return 0;
    case PORT_READ: case SERVO_OFF: return 1;
    case PORT_SETUP: case PIN_MODE: case PIN_WRITE: case PIN_PWM: return 2;
    case PULSE_MEASURE: case PULSE_SEND: return 4;
    case SERVO_MOVE: return 5;
    default: return 0xFF;
  }
}

static Result run(uint8_t command, const uint8_t *v) {
  switch (command) {
    case HELLO:
      put(VERSION_MAIN);
      put(VERSION_SMALL);
      for (uint8_t i = 0; i < 3; i++) put(NANO_FIRMWARE[i]);
      put(restartReason());
      return DONE;
    case STATUS: {
      clearEvent();
      uint8_t flags = 0;
      if (setupNeeded) flags |= FLAG_SETUP_NEEDED;
      if (pulseReady()) flags |= FLAG_PULSE_READY;
      if (servoMoving(0)) flags |= FLAG_SERVO1_MOVING;
      if (servoMoving(1)) flags |= FLAG_SERVO2_MOVING;
      if (batteryReady()) flags |= FLAG_BATTERY_READY;
      setupNeeded = false;
      uint8_t values;
      ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
        values = newValues;
        newValues = 0;
      }
      put(flags);
      put16(pinsState());
      put(values);
      put(problemBits());
      return DONE;
    }
    case BATTERY:
      put16(batteryCell(0));
      put16(batteryCell(1));
      return DONE;
    case STOP:
      stopAll();
      return DONE;
    case SLEEP:
      sleepWanted = true;
      return DONE;
    case PORT_SETUP:
      if (v[0] < 1 || v[0] > PORTS) return WRONG_VALUE;
      return portSetup(v[0] - 1, v[1]);
    case PORT_READ: {
      if (v[0] < 1 || v[0] > PORTS) return WRONG_VALUE;
      uint8_t port = v[0] - 1;
      if (portDevice(port) != DEVICE_DISTANCE) return NOT_POSSIBLE;
      put(DEVICE_DISTANCE);
      put16(distanceValue(port));
      put16(distanceAge(port));
      put(portProblem[port]);
      return DONE;
    }
    case PIN_MODE:
      return pinSetMode(v[0], v[1]);
    case PIN_WRITE:
      return pinWrite(v[0], v[1]);
    case PIN_PWM:
      return pinPwm(v[0], v[1]);
    case PINS_READ:
      put16(pinsState());
      for (uint8_t port = 0; port < 4; port++) put16(analogValue(port));
      return DONE;
    case PULSE_MEASURE:
      return pulseMeasure(v[0], v[1], get16(v + 2));
    case PULSE_RESULT: {
      put(pulseReady());
      uint32_t length = pulseLength();
      put16(length);
      put16(length >> 16);
      return DONE;
    }
    case PULSE_SEND:
      return pulseSend(v[0], v[1], get16(v + 2));
    case SERVO_MOVE:
      return servoMove(v[0], get16(v + 1), get16(v + 3));
    case SERVO_OFF:
      return servoOff(v[0]);
  }
  return UNKNOWN_COMMAND;
}

// Runs one message and prepares the answer.
static void handleMessage() {
  bool good = !rxTooLong && rxCount >= 3 && checkByte(rx, rxCount - 1) == rx[rxCount - 1];
  if (good) {
    contact = true;
    lastContact = millis();
    // The hub repeats a message when it couldn't read the answer: answer again, don't run it again.
    if (rxCount == lastCount && memcmp(rx, last, rxCount) == 0 && rx[0] != HELLO) {
      memcpy(tx, lastAnswer, lastAnswerCount);
      txCount = lastAnswerCount;
      return;
    }
    memcpy(last, rx, rxCount);
    lastCount = rxCount;
  }
  Result result = DAMAGED;
  tx[0] = rxCount > 1 ? rx[1] : 0;
  txCount = 2;
  if (good) {
    uint8_t expected = valuesExpected(rx[0]);
    if (expected == 0xFF) result = UNKNOWN_COMMAND;
    else if (rxCount - 3 != expected) result = WRONG_VALUE;
    else result = run(rx[0], rx + 2);
  }
  tx[1] = result;
  tx[txCount] = checkByte(tx, txCount);
  txCount++;
  if (good) {
    memcpy(lastAnswer, tx, txCount);
    lastAnswerCount = txCount;
  }
}

static const uint8_t LISTEN = _BV(TWEN) | _BV(TWEA);

// Writing a 1 to TWINT would lose a waiting message, so these never write that bit.
uint8_t linkPause() {
  uint8_t before = TWCR & (LISTEN | _BV(TWIE));
  TWCR = before & ~_BV(TWIE);
  return before;
}
void linkResume(uint8_t before) { TWCR = before; }

ISR(TWI_vect) {
  switch (TWSR & 0xF8) {
    case TW_SR_SLA_ACK:
      rxCount = 0;
      rxTooLong = false;
      break;
    case TW_SR_DATA_ACK:
      if (rxCount < MAX_MESSAGE) rx[rxCount++] = TWDR;
      else rxTooLong = true;
      break;
    case TW_SR_STOP:
      // Listen again at once, but take no I2C interrupt while working. Other interrupts
      // (servo and pulse timing) go on. If the hub reads early, the chip holds the clock wire.
      TWCR = LISTEN | _BV(TWINT);
      sei();
      if (rxCount) handleMessage();
      cli();
      TWCR = LISTEN | _BV(TWIE);
      return;
    case TW_ST_SLA_ACK:
      txIndex = 0;
      // fall through
    case TW_ST_DATA_ACK:
      TWDR = txIndex < txCount ? tx[txIndex++] : 0xFF;
      break;
    case TW_BUS_ERROR:
      TWCR = LISTEN | _BV(TWIE) | _BV(TWINT) | _BV(TWSTO);
      return;
  }
  TWCR = LISTEN | _BV(TWIE) | _BV(TWINT);
}

void linkBegin() {
  PORTB &= ~_BV(PB0);
  TWAR = ADDRESS << 1;
  TWCR = LISTEN | _BV(TWIE);
  raiseEvent();  // tells the hub that the Nano has just started
}

void linkLoop() {
  bool lost = false;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    if (contact && millis() - lastContact > LOST_CONTACT_MS) {
      contact = false;
      lost = true;
    }
  }
  if (!lost) return;
  // Lost contact: everything that can move or shine goes off, and the I2C part starts fresh.
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    TWCR = 0;
    lastCount = 0;
  }
  servoOff(0);
  servoOff(1);
  outputsOff();
  setupNeeded = true;
  raiseEvent();
  TWCR = LISTEN | _BV(TWIE);
}
