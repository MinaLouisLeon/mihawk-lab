#include "live_mode.h"
#include <Arduino.h>
#include <HubButtons.h>
#include <HubMotion.h>
#include <HubMotors.h>
#include <HubNano.h>
#include <Mihawk.h>
#include <MihawkRobot.h>
#include <Preferences.h>
#include "identity.h"

using namespace Mihawk;
using namespace MihawkPort;
using namespace MihawkRobot;

static const uint32_t EVERY_MS = 10;
static const uint32_t HOLD_OK_MS = 1500;  // as long as for leaving a program

class HubBody : public Body {
  static bool nano() { return nanoKeeper.state() == NanoKeeper::READY; }

 public:
  void motors(const Drive::Output &p) override { motorsWrite(p.left, p.right, p.brake); }
  void tone(int hz) override { buzzerTone(hz); }
  void send(const char *text, size_t length) override { Serial.write(text, length); }
  void usbSpeed(uint32_t baud) override {
    Serial.flush();  // the answer still goes out at the old speed
    Serial.updateBaudRate(baud);
  }
  void saveCmPerSecond(float v) override {
    Preferences store;
    store.begin("robot");
    store.putFloat("cmPerSecond", v);
    store.end();
  }
  bool servo(uint8_t s, uint16_t us, uint16_t ms) override { return nano() && nanoLink.servoMove(s, us, ms) == OK; }
  bool servoOff(uint8_t s) override { return nano() && nanoLink.servoOff(s) == OK; }
  bool nanoStop() override { return nano() && nanoLink.stop() == OK; }
  bool portSetup(uint8_t port, Device device) override { return nano() && nanoLink.portSetup(port, device) == OK; }
  bool distance(uint8_t port, uint16_t &mm, uint16_t &age, uint8_t &problem) override {
    PortValue v;
    if (!nano() || nanoLink.portRead(port, v) != OK) return false;
    mm = v.value;
    age = v.age;
    problem = v.problem;
    return true;
  }
  bool pinMode(uint8_t pin, Mode mode) override { return nano() && nanoLink.pinMode(pin, mode) == OK; }
  bool pinWrite(uint8_t pin, bool high) override { return nano() && nanoLink.pinWrite(pin, high) == OK; }
  bool pinPwm(uint8_t pin, uint8_t value) override { return nano() && nanoLink.pinPwm(pin, value) == OK; }
  bool pins(uint16_t &bits, uint16_t analog[4]) override {
    PinValues v;
    if (!nano() || nanoLink.pinsRead(v) != OK) return false;
    bits = v.pins;
    memcpy(analog, v.analog, sizeof(v.analog));
    return true;
  }
  uint8_t portProblems() override { return nano() ? nanoKeeper.lastStatus().problems : 0; }
};

static HubBody body;
static Live live(body);
static SemaphoreHandle_t lock;  // `live` is used by the robot's task and by loop()

struct Turn {
  Turn() { xSemaphoreTake(lock, portMAX_DELAY); }
  ~Turn() { xSemaphoreGive(lock); }
};

static void robot(void *) {
  TickType_t wake = xTaskGetTickCount();
  for (;;) {
    {
      Turn turn;
      const uint32_t now = millis();
      MotionReading r;
      if (motionRead(r)) live.motionReading(r.x, r.y, r.z, r.turn, now);
      else live.motionFailed();
      while (Serial.available()) live.receive(static_cast<char>(Serial.read()), now);
      live.loop(now);
    }
    if (xTaskDelayUntil(&wake, pdMS_TO_TICKS(EVERY_MS)) == pdFALSE) {  // it took too long: let the others work
      vTaskDelay(1);
      wake = xTaskGetTickCount();
    }
  }
}

void usbBegin() {
  Serial.setRxBufferSize(4096);
  Serial.setTxBufferSize(2048);
  Serial.begin(115200);
}

void liveBegin() {
  lock = xSemaphoreCreateMutex();
  Preferences store;
  if (store.begin("robot", true)) {
    live.drive.setCmPerSecond(store.getFloat("cmPerSecond", live.drive.getCmPerSecond()));
    store.end();
  }
  live.info.name = identity().name.c_str();
  live.info.firmware = version();
  xTaskCreatePinnedToCore(robot, "robot", 6144, nullptr, 3, nullptr, 1);
}

void liveLoop(bool hubOn, bool card, const BatteryGauge &battery, uint16_t cell1, uint16_t cell2) {
  static const char *const NAMES[] = {"none", "left", "ok", "right"};
  static Button before = NO_BUTTON;
  static char nano[12] = "";
  const Button now = buttonHeld();
  Turn turn;
  const NanoInfo &n = nanoKeeper.info();
  if (nanoKeeper.state() == NanoKeeper::READY) snprintf(nano, sizeof(nano), "%u.%u.%u", n.firmware[0], n.firmware[1], n.firmware[2]);
  else nano[0] = 0;
  live.info.nano = nano;
  live.info.card = card;
  live.setPower({hubOn, battery.state() != BATTERY_OK, battery.state() == BATTERY_EMPTY, cell1, cell2, battery.percent()}, millis());
  if (now != before) {
    if (before != NO_BUTTON) live.button(NAMES[before], false);
    if (now != NO_BUTTON) live.button(NAMES[now], true);
    before = now;
  }
  if (live.connectedTo() && okHeldFor() >= HOLD_OK_MS) live.disconnect(millis());
}

const char *liveApp() {
  static char name[33];
  Turn turn;
  const char *app = live.connectedTo();
  return app ? strlcpy(name, app, sizeof(name)), name : nullptr;
}

MihawkScreens::Scene liveScene() {
  Turn turn;
  return live.scene();
}
