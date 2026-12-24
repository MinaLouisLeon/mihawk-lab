#include "HubNano.h"
#include <Arduino.h>
#include <Wire.h>
#include "HubPins.h"

namespace Mihawk {

static SemaphoreHandle_t linkLock;
static bool wires;

class HubBus : public MihawkPort::NanoBus {
 public:
  bool write(const uint8_t *data, uint8_t length) override {
    Wire.beginTransmission(MihawkPort::ADDRESS);
    Wire.write(data, length);
    return Wire.endTransmission() == 0;
  }
  bool read(uint8_t *data, uint8_t length) override {
    if (Wire.requestFrom(MihawkPort::ADDRESS, length) != length) return false;
    return Wire.readBytes(data, length) == length;
  }
  void connect() override {
    I2cTurn turn;
    Wire.begin(HubPins::I2C_SDA, HubPins::I2C_SCL, 100000);
    Wire.setTimeOut(20);
    digitalWrite(HubPins::NANO_RESET, HIGH);
    ::pinMode(HubPins::NANO_RESET, OUTPUT_OPEN_DRAIN);  // the level converter pulls it up
    wires = true;
  }
  void disconnect() override {
    I2cTurn turn;
    wires = false;
    Wire.end();
    for (uint8_t pin : {HubPins::I2C_SDA, HubPins::I2C_SCL, HubPins::NANO_RESET}) ::pinMode(pin, INPUT);
  }
  void restartNano() override {
    digitalWrite(HubPins::NANO_RESET, LOW);
    delay(1);
    digitalWrite(HubPins::NANO_RESET, HIGH);
  }
  bool eventLine() override { return digitalRead(HubPins::NANO_EVENT) == LOW; }
  uint32_t milliseconds() override { return millis(); }
  void lock() override { xSemaphoreTakeRecursive(linkLock, portMAX_DELAY); }
  void unlock() override { xSemaphoreGiveRecursive(linkLock); }
};

static HubBus bus;
MihawkPort::NanoLink nanoLink(bus);
MihawkPort::NanoKeeper nanoKeeper(nanoLink, bus);

I2cTurn::I2cTurn() { bus.lock(); }
I2cTurn::~I2cTurn() { bus.unlock(); }
bool I2cTurn::wiresOn() const { return wires; }

// The hub's 5 V reads as about 2.5 V on this pin. Start values: the real ones come from the
// bench test (D-009). Two limits, so it doesn't flicker between on and off.
static const uint32_t ON_ABOVE_MV = 1800, OFF_BELOW_MV = 1200;

bool hubSwitchedOn() {
  static bool on = false;
  const uint32_t mv = analogReadMilliVolts(HubPins::HUB_POWER);
  if (mv > ON_ABOVE_MV) on = true;
  if (mv < OFF_BELOW_MV) on = false;
  return on;
}

void nanoBegin() {
  linkLock = xSemaphoreCreateRecursiveMutex();
  ::pinMode(HubPins::NANO_EVENT, INPUT);
}

void nanoLoop() { nanoKeeper.loop(hubSwitchedOn()); }

}  // namespace Mihawk
