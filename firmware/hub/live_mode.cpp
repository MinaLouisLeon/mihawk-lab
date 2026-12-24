#include "live_mode.h"
#include <Arduino.h>
#include <HubButtons.h>
#include <HubMotion.h>
#include <HubMotors.h>
#include <HubNano.h>
#include <Mihawk.h>
#include <MihawkRobot.h>
#include <MihawkScreens.h>
#include <Preferences.h>
#include <esp_random.h>
#include "bluetooth.h"
#include "card_files.h"
#include "identity.h"
#include "hub_wifi.h"

using namespace Mihawk;
using namespace MihawkPort;
using namespace MihawkRobot;

static const uint32_t EVERY_MS = 10;
static volatile bool passwordChanged = false;
static const uint32_t HOLD_OK_MS = 1500;  // as long as for leaving a program

class HubBody : public Body {
  static bool nano() { return nanoKeeper.state() == NanoKeeper::READY; }

 public:
  void motors(const Drive::Output &p) override { motorsWrite(p.left, p.right, p.brake); }
  void tone(int hz) override { buzzerTone(hz); }
  void send(Link link, const char *text, size_t length) override {
    if (link == Link::USB) Serial.write(text, length);
    else if (link == Link::BLUETOOTH) bluetoothSend(text, length);
    else wifiSend(static_cast<int>(link) - static_cast<int>(Link::WIFI), text + 1, length - 2);  // no start byte and new line
  }
  const char *newWifiPassword() override {
    const char *password = ::newWifiPassword();
    if (password) passwordChanged = true;
    return password;
  }
  void hangUp() override { bluetoothHangUp(); }
  void random(uint8_t *bytes, size_t count) override { esp_fill_random(bytes, count); }  // real chance: the radio is on
  void saveKeys(const uint8_t *keys, int count) override {
    Preferences store;
    store.begin("bluetooth");
    if (count) store.putBytes("keys", keys, count * Live::KEY);
    else store.remove("keys");
    store.end();
  }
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

static bool hubIsOn;  // Bluetooth is off while the hub is switched off

static void wifi(uint32_t now) {
  static bool was = false;
  if (was && !wifiOn())
    for (int i = 0; i < WIFI_LINKS; i++) live.wifiDown(wifiLink(i), now);
  was = wifiOn();
  int who;
  const char *text;
  size_t length;
  for (WifiNews news; (news = wifiRead(who, text, length)) != WifiNews::NOTHING;) {
    if (news == WifiNews::GONE) live.wifiDown(wifiLink(who), now);
    else live.receiveAll(wifiLink(who), text, length, now);
  }
}

static void bluetooth(uint32_t now) {
  static bool linked = false;
  if (!bluetoothOn()) {
    if (linked) live.bluetoothDown(now);
    linked = false;
    return;
  }
  static uint16_t ended = 0;
  const uint16_t count = bluetoothEnded();
  if (linked && count != ended) {
    linked = false;
    live.bluetoothDown(now);
  }
  ended = count;
  if (!linked && bluetoothLinked()) {
    linked = true;
    live.bluetoothUp(now);
  }
  for (int c; (c = bluetoothRead()) >= 0;)
    if (linked) live.receive(Link::BLUETOOTH, static_cast<char>(c), now);
  static bool was = false;
  if (was && !hubIsOn) bluetoothHangUp();
  was = hubIsOn;
  bluetoothLoop(hubIsOn && live.free());
}

static void robot(void *) {
  TickType_t wake = xTaskGetTickCount();
  for (;;) {
    {
      Turn turn;
      const uint32_t now = millis();
      MotionReading r;
      if (motionRead(r)) live.motionReading(r.x, r.y, r.z, r.turn, now);
      else live.motionFailed();
      while (Serial.available()) live.receive(Link::USB, static_cast<char>(Serial.read()), now);
      bluetooth(now);
      wifi(now);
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
  if (store.begin("bluetooth", true)) {
    uint8_t keys[Live::KEYS * Live::KEY];
    const size_t size = store.getBytes("keys", keys, sizeof(keys));
    live.loadKeys(keys, size / Live::KEY);
    store.end();
  }
  live.info.name = identity().name.c_str();
  live.info.firmware = version();
  live.info.password = identity().password;
  xTaskCreatePinnedToCore(robot, "robot", 6144, nullptr, 3, nullptr, 1);
}

static bool bluetoothTried = false;  // once is enough, if it doesn't work

bool liveNewPassword() {
  const bool was = passwordChanged;
  passwordChanged = false;
  return was;
}

void liveWifi(bool on) {
  if (on) {
    {
      Turn turn;  // the robot's task doesn't use Bluetooth now
      bluetoothEnd();
    }
    if (wifiBegin(identity().name.c_str(), identity().password)) return;
  } else {
    wifiEnd();
  }
  {
    Turn turn;
    wifiForget();
  }
  bluetoothTried = false;  // liveLoop() turns Bluetooth on again
}

void liveLoop(bool hubOn, bool card, const BatteryGauge &battery, uint16_t cell1, uint16_t cell2) {
  static const char *const NAMES[] = {"none", "left", "ok", "right"};
  static Button before = NO_BUTTON;
  static char nano[12] = "";
  static bool pressedHere = false;  // the OK that answers "Connect?" doesn't disconnect again
  const Button now = buttonHeld();
  if (hubOn && !bluetoothOn() && !wifiOn() && !bluetoothTried) {
    bluetoothTried = true;
    bluetoothBegin(identity().name.c_str());
  }
  Turn turn;
  hubIsOn = hubOn;
  const NanoInfo &n = nanoKeeper.info();
  if (nanoKeeper.state() == NanoKeeper::READY) snprintf(nano, sizeof(nano), "%u.%u.%u", n.firmware[0], n.firmware[1], n.firmware[2]);
  else nano[0] = 0;
  live.info.nano = nano;
  live.info.card = card;
  live.info.pictures = MihawkScreens::havePictures();
  live.info.wifiOn = wifiOn();
  live.setPower({hubOn, battery.state() != BATTERY_OK, battery.state() == BATTERY_EMPTY, cell1, cell2, battery.percent()}, millis());
  if (now != before) {
    if (before != NO_BUTTON) live.button(NAMES[before], false);
    if (now != NO_BUTTON) live.button(NAMES[now], true);
    pressedHere = now == OK_BUTTON && live.connectedTo();
    before = now;
  }
  if (pressedHere && live.connectedTo() && okHeldFor() >= HOLD_OK_MS) {
    // Holding OK cancels a save; the next time it disconnects (D-028 points 19 and 44).
    if (filesSaving()) filesCancel(true);
    else live.disconnect(millis());
    pressedHere = false;
  }
}

const char *liveApp() {
  static char name[33];
  Turn turn;
  const char *app = live.connectedTo();
  return app ? strlcpy(name, app, sizeof(name)), name : nullptr;
}

const char *liveAsks() {
  static char name[33];
  Turn turn;
  const char *who = live.asks();
  return who ? strlcpy(name, who, sizeof(name)), name : nullptr;
}

void liveAnswer(bool yes) {
  Turn turn;
  live.answer(yes, millis());
}

const FileJob *liveFileJob() {
  Turn turn;
  return live.jobs.first();
}

bool liveFileWaits() {
  Turn turn;
  const FileJob *job = live.jobs.first();
  return job && live.jobs.current(*job);
}

void liveFileAnswer(const char *json) {
  Turn turn;
  const FileJob *job = live.jobs.first();
  if (!job) return;
  if (json) live.fileAnswer(*job, json);
  live.jobs.done();
}

uint32_t liveFileApp() {
  Turn turn;
  return live.jobs.now();
}

void liveProgramStarts(const char *name) {
  Turn turn;
  live.programStarts(name, millis());
}

void liveProgramFailed() {
  Turn turn;
  live.programFailed();
}

MihawkScreens::Scene liveScene() {
  Turn turn;
  return live.scene();
}
