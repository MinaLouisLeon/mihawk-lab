// Runs the hub's Nano code (firmware/libraries/MihawkPort) on a simulated chip, so it can be tested
// against the simulated Nano. The wires and the clock are played by firmware/tests/hub-sim.mjs:
// it answers each time this program writes to an unused address of the chip.
#include <NanoLink.h>
#include <NanoUpdater.h>

using namespace MihawkPort;

struct Exchange {
  uint8_t length;
  uint8_t ok;
  uint32_t value;
  uint8_t data[32];
};
static volatile Exchange exchange;
static volatile uint8_t &call = *(volatile uint8_t *)0xD0;
static volatile uint16_t &where = *(volatile uint16_t *)0xD2;

enum Call : uint8_t { WRITE = 1, READ, TIME, CONNECT, DISCONNECT, RESTART, EVENT, HOLD, TRANSFER, WAIT, IMAGE, PROGRESS, NEXT, RESULT };

static uint32_t ask(Call what, uint32_t value = 0) {
  exchange.value = value;
  call = what;
  return exchange.value;
}

class Bus : public NanoBus {
 public:
  bool write(const uint8_t *data, uint8_t length) override {
    for (uint8_t i = 0; i < length; i++) exchange.data[i] = data[i];
    exchange.length = length;
    call = WRITE;
    return exchange.ok;
  }
  bool read(uint8_t *data, uint8_t length) override {
    exchange.length = length;
    call = READ;
    for (uint8_t i = 0; i < length; i++) data[i] = exchange.data[i];
    return exchange.ok;
  }
  void connect() override { ask(CONNECT); }
  void disconnect() override { ask(DISCONNECT); }
  void restartNano() override { ask(RESTART); }
  bool eventLine() override { return ask(EVENT); }
  uint32_t milliseconds() override { return ask(TIME); }
  void lock() override { locks++; }
  void unlock() override { locks--; }
  int8_t locks = 0;
} bus;

class Programmer : public NanoProgrammer {
 public:
  void hold(bool inReset) override { ask(HOLD, inReset); }
  void transfer(uint8_t *four) override {
    for (uint8_t i = 0; i < 4; i++) exchange.data[i] = four[i];
    call = TRANSFER;
    for (uint8_t i = 0; i < 4; i++) four[i] = exchange.data[i];
  }
  void waitMs(uint8_t ms) override { ask(WAIT, ms); }
  uint8_t image(uint16_t address) override { return ask(IMAGE, address); }
  void progress(uint8_t percent) override { ask(PROGRESS, percent); }
} programmer;

NanoLink nanoLink(bus);
NanoKeeper keeper(nanoLink, bus);

void setup() { where = (uint16_t)&exchange; }

// Each round runs one order from the test: data[0] is the order, the rest are its values.
void loop() {
  call = NEXT;
  uint8_t v[8];
  for (uint8_t i = 0; i < 8; i++) v[i] = exchange.data[i];
  uint32_t out = 0;
  uint8_t answer = 0;
  switch (v[0]) {
    case 1: keeper.loop(v[1]); out = keeper.state(); break;
    case 2: answer = nanoLink.portSetup(v[1], (Device)v[2]); break;
    case 3: answer = nanoLink.pinMode(v[1], (Mode)v[2]); break;
    case 4: answer = nanoLink.pinWrite(v[1], v[2]); break;
    case 5: answer = nanoLink.pinPwm(v[1], v[2]); break;
    case 6: answer = nanoLink.servoMove(v[1], v[2] | v[3] << 8, v[4] | v[5] << 8); break;
    case 7: {
      PortValue p = {};
      answer = nanoLink.portRead(v[1], p);
      out = p.value | (uint32_t)p.problem << 16;
      break;
    }
    case 8: {
      uint16_t a = 0, b = 0;
      answer = nanoLink.battery(a, b);
      out = a | (uint32_t)b << 16;
      break;
    }
    case 9: answer = updateNano(programmer, v[1] | v[2] << 8); break;
    case 10: keeper.startAgain(); break;
    case 11: answer = nanoLink.stop(); break;
    case 12: answer = nanoLink.pulseSend(v[1], v[2], v[3] | v[4] << 8); break;
    case 13: answer = nanoLink.pulseMeasure(v[1], v[2], v[3]); break;
    case 14: {
      bool ready = false;
      answer = nanoLink.pulseResult(ready, out);
      if (!ready) out = 0xFFFFFFFF;
      break;
    }
    case 15: {
      PinValues p = {};
      answer = nanoLink.pinsRead(p);
      out = p.pins | (uint32_t)p.analog[v[1]] << 16;
      break;
    }
    case 16: out = keeper.takeNewValues(); break;
  }
  exchange.ok = answer;
  exchange.length = bus.locks;
  ask(RESULT, out);
}
