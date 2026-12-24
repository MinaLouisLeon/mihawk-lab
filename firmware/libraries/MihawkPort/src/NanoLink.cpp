#include "NanoLink.h"

namespace MihawkPort {

// Several tasks of the hub use the link. The remembered setup changes together with the message.
struct Guard {
  explicit Guard(NanoBus &b) : bus(b) { bus.lock(); }
  ~Guard() { bus.unlock(); }
  NanoBus &bus;
};

static uint16_t get16(const uint8_t *p) { return p[0] | (uint16_t)p[1] << 8; }

Answer NanoLink::exchange(const uint8_t *message, uint8_t length, uint8_t *answer, uint8_t answerCount) {
  uint8_t in[MAX_MESSAGE];
  const uint8_t total = answerCount + 3;
  // A repeat is exactly the same message, so the Nano never runs it twice.
  for (uint8_t attempt = 0; attempt < TRIES; attempt++) {
    if (!bus.write(message, length) || !bus.read(in, total)) continue;
    // An error answer has no values, so its check byte comes earlier.
    const bool error = in[1] != DONE;
    const uint8_t size = error ? 3 : total;
    if (in[0] != message[1] || checkByte(in, size - 1) != in[size - 1] || in[1] == DAMAGED) continue;
    if (error) return (Answer)in[1];
    for (uint8_t i = 0; i < answerCount; i++) answer[i] = in[2 + i];
    return OK;
  }
  return NO_ANSWER;
}

Answer NanoLink::send(uint8_t command, const uint8_t *v, uint8_t count, uint8_t *answer, uint8_t answerCount) {
  uint8_t message[MAX_MESSAGE];
  Guard guard(bus);
  message[0] = command;
  message[1] = ++sequence;
  for (uint8_t i = 0; i < count; i++) message[2 + i] = v[i];
  message[2 + count] = checkByte(message, 2 + count);
  return exchange(message, count + 3, answer, answerCount);
}

Answer NanoLink::hello(NanoInfo &info) {
  uint8_t in[6];
  Answer a = send(HELLO, nullptr, 0, in, sizeof(in));
  if (a == OK) info = {in[0], in[1], {in[2], in[3], in[4]}, in[5]};
  return a;
}

Answer NanoLink::status(PortStatus &status) {
  uint8_t in[5];
  Answer a = send(STATUS, nullptr, 0, in, sizeof(in));
  if (a == OK) status = {in[0], get16(in + 1), in[3], in[4]};
  return a;
}

Answer NanoLink::battery(uint16_t &cell1, uint16_t &cell2) {
  uint8_t in[4];
  Answer a = send(BATTERY, nullptr, 0, in, sizeof(in));
  if (a == OK) {
    cell1 = get16(in);
    cell2 = get16(in + 2);
  }
  return a;
}

void NanoLink::forget() {
  for (uint8_t i = 0; i < PORTS; i++) devices[i] = DEVICE_NONE;
  for (uint8_t i = 0; i < PINS; i++) modes[i] = values[i] = 0;
  for (uint8_t i = 0; i < SERVOS; i++) servos[i] = 0;
}

// Remembered as stopped even if the message is lost, so nothing starts again by itself.
Answer NanoLink::stop() {
  Guard guard(bus);
  forget();
  return send(STOP, nullptr, 0);
}

Answer NanoLink::sleep() {
  Guard guard(bus);
  forget();
  return send(SLEEP, nullptr, 0);
}

Answer NanoLink::portSetup(uint8_t port, Device device) {
  Guard guard(bus);
  const uint8_t v[] = {port, device};
  Answer a = send(PORT_SETUP, v, sizeof(v));
  if (a != OK) return a;
  devices[port - 1] = device;
  for (uint8_t pin = port * 2 - 2; pin < port * 2; pin++) modes[pin] = values[pin] = 0;
  return a;
}

Answer NanoLink::portRead(uint8_t port, PortValue &value) {
  uint8_t in[6];
  Answer a = send(PORT_READ, &port, 1, in, sizeof(in));
  if (a == OK) value = {in[0], get16(in + 1), get16(in + 3), in[5]};
  return a;
}

Answer NanoLink::pinMode(uint8_t pin, Mode mode) {
  Guard guard(bus);
  const uint8_t v[] = {pin, mode};
  Answer a = send(PIN_MODE, v, sizeof(v));
  if (a == OK) {
    modes[pin] = mode;
    values[pin] = 0;
  }
  return a;
}

Answer NanoLink::pinWrite(uint8_t pin, bool high) {
  Guard guard(bus);
  const uint8_t v[] = {pin, high};
  Answer a = send(PIN_WRITE, v, sizeof(v));
  if (a == OK) values[pin] = high;
  return a;
}

Answer NanoLink::pinPwm(uint8_t pin, uint8_t value) {
  Guard guard(bus);
  const uint8_t v[] = {pin, value};
  Answer a = send(PIN_PWM, v, sizeof(v));
  if (a == OK) values[pin] = value;
  return a;
}

Answer NanoLink::pinsRead(PinValues &out) {
  uint8_t in[10];
  Answer a = send(PINS_READ, nullptr, 0, in, sizeof(in));
  if (a == OK) {
    out.pins = get16(in);
    for (uint8_t i = 0; i < 4; i++) out.analog[i] = get16(in + 2 + i * 2);
  }
  return a;
}

Answer NanoLink::pulseMeasure(uint8_t pin, bool level, uint16_t waitMs) {
  const uint8_t v[] = {pin, level, (uint8_t)waitMs, (uint8_t)(waitMs >> 8)};
  return send(PULSE_MEASURE, v, sizeof(v));
}

Answer NanoLink::pulseResult(bool &ready, uint32_t &us) {
  uint8_t in[5];
  Answer a = send(PULSE_RESULT, nullptr, 0, in, sizeof(in));
  if (a == OK) {
    ready = in[0];
    us = get16(in + 1) | (uint32_t)get16(in + 3) << 16;
  }
  return a;
}

Answer NanoLink::pulseSend(uint8_t pin, bool level, uint16_t us) {
  Guard guard(bus);
  const uint8_t v[] = {pin, level, (uint8_t)us, (uint8_t)(us >> 8)};
  Answer a = send(PULSE_SEND, v, sizeof(v));
  if (a == OK) values[pin] = !level;
  return a;
}

Answer NanoLink::servoMove(uint8_t servo, uint16_t us, uint16_t ms) {
  Guard guard(bus);
  const uint8_t v[] = {servo, (uint8_t)us, (uint8_t)(us >> 8), (uint8_t)ms, (uint8_t)(ms >> 8)};
  Answer a = send(SERVO_MOVE, v, sizeof(v));
  if (a == OK) servos[servo] = us;
  return a;
}

Answer NanoLink::servoOff(uint8_t servo) {
  Guard guard(bus);
  if (servo < SERVOS) servos[servo] = 0;
  return send(SERVO_OFF, &servo, 1);
}

Answer NanoLink::setupAgain() {
  Guard guard(bus);
  for (uint8_t port = 1; port <= PORTS; port++) {
    const Device device = (Device)devices[port - 1];
    if (device == DEVICE_NONE) continue;
    const uint8_t first = port * 2 - 2;
    const uint8_t mode[2] = {modes[first], modes[first + 1]};
    const uint8_t value[2] = {values[first], values[first + 1]};
    Answer a = portSetup(port, device);
    for (uint8_t i = 0; i < 2 && a == OK && device == DEVICE_PINS; i++) {
      const uint8_t pin = first + i;
      if (mode[i] != MODE_OFF) a = pinMode(pin, (Mode)mode[i]);
      if (a == OK && mode[i] == MODE_OUTPUT && value[i]) a = pinWrite(pin, true);
      if (a == OK && mode[i] == MODE_PWM && value[i]) a = pinPwm(pin, value[i]);
    }
    if (a != OK) {
      // Keep what was wanted, so the next try still knows it.
      devices[port - 1] = device;
      for (uint8_t i = 0; i < 2; i++) {
        modes[first + i] = mode[i];
        values[first + i] = value[i];
      }
      return a;
    }
  }
  for (uint8_t servo = 0; servo < SERVOS; servo++) {
    if (!servos[servo]) continue;
    Answer a = servoMove(servo, servos[servo], 0);
    if (a != OK) return a;
  }
  return OK;
}

// ---- NanoKeeper ----

void NanoKeeper::restart() {
  bus.restartNano();
  since = last = bus.milliseconds();
  now = STARTING;
}

void NanoKeeper::startAgain() {
  restarts = 0;
  restart();
}

uint8_t NanoKeeper::takeNewValues() {
  uint8_t v = fresh;
  fresh = 0;
  return v;
}

bool NanoKeeper::readStatus() {
  PortStatus s;
  if (link.status(s) != OK) return false;
  last = bus.milliseconds();
  latest = s;
  fresh |= s.newValues;
  return !(s.flags & FLAG_SETUP_NEEDED) || link.setupAgain() == OK;
}

void NanoKeeper::loop(bool hubOn) {
  if (!hubOn) {
    if (now != HUB_OFF) bus.disconnect();
    now = HUB_OFF;
    return;
  }
  const uint32_t time = bus.milliseconds();
  switch (now) {
    case HUB_OFF:
      bus.connect();
      startAgain();
      break;
    case STARTING:
      if (time - since < FIRST_HELLO_MS || time - last < HELLO_EVERY_MS) break;
      last = time;
      if (link.hello(nano) == OK) {
        const bool same = nano.versionMain == VERSION_MAIN && nano.firmware[0] == NANO_FIRMWARE[0] &&
                          nano.firmware[1] == NANO_FIRMWARE[1] && nano.firmware[2] == NANO_FIRMWARE[2];
        if (!same) now = NEEDS_UPDATE;
        else if (readStatus()) now = READY;
      } else if (time - since > GIVE_UP_MS) {
        if (++restarts > RESTARTS) now = SILENT;
        else restart();
      }
      break;
    case READY:
      if (!bus.eventLine() && time - last < STATUS_EVERY_MS) break;
      if (readStatus()) restarts = 0;
      else if (++restarts > RESTARTS) now = SILENT;
      else restart();
      break;
    case NEEDS_UPDATE:
    case SILENT:
      break;
  }
}

}  // namespace MihawkPort
