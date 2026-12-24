// Runs next to every program: the robot, the sensors, the battery, the screen and its warnings
// (D-014 stack 6). Wi-Fi and Bluetooth come later (D-028 point 66).
#include <HubBattery.h>
#include <HubButtons.h>
#include <HubCard.h>
#include <HubMotion.h>
#include <HubParts.h>
#include <HubPins.h>
#include <HubScreen.h>
#include <HubStart.h>
#include <MihawkScreens.h>
#include <SD.h>
#include <sd_diskio.h>
#include "Program.h"

using namespace MihawkRobot;

namespace Mihawk {

static const uint32_t EVERY_MS = 10;
static const uint32_t CARD_CHECK_MS = 2000;
static const uint32_t PART_STACK = 4096;  // for together() and whenPressed()

static SemaphoreHandle_t programLock;

class HubHost : public Host {
  struct Part {
    Function run;
    std::atomic<bool> &busy;
  };

 public:
  void lock() override { xSemaphoreTakeRecursive(programLock, portMAX_DELAY); }
  void unlock() override { xSemaphoreGiveRecursive(programLock); }
  uint32_t now() override { return millis(); }
  void wait(uint32_t ms) override { delay(ms); }
  bool start(Function run, std::atomic<bool> &busy) override {
    Part *part = new Part{run, busy};
    const auto task = [](void *data) {
      const Part p = *static_cast<Part *>(data);
      delete static_cast<Part *>(data);
      p.run();
      p.busy = false;
      vTaskDelete(nullptr);
    };
    if (xTaskCreatePinnedToCore(task, "part", PART_STACK, part, 1, nullptr, 1) == pdPASS) return true;
    delete part;
    return false;
  }
};

static HubHost host;
static HubParts<Parts> parts;
static Program running(parts, host);
Program &program() { return running; }

struct Turn {
  Turn() { host.lock(); }
  ~Turn() { host.unlock(); }
};

static void robotTask(void *) {
  TickType_t wake = xTaskGetTickCount();
  for (;;) {
    {
      Turn turn;
      MotionReading r;
      const uint32_t now = millis();
      if (motionRead(r)) running.motionReading(r.x, r.y, r.z, r.turn, now);
      else running.motionFailed();
      running.loop(parts.nano(), now);
    }
    if (xTaskDelayUntil(&wake, pdMS_TO_TICKS(EVERY_MS)) == pdFALSE) {  // it took too long: let the others work
      vTaskDelay(1);
      wake = xTaskGetTickCount();
    }
  }
}

// ---- The card: only the pictures and the words. A program doesn't change while it runs. ----

static class : public MihawkScreens::PictureFile {
 public:
  File file;
  bool read(uint32_t from, void *to, size_t length) override {
    return file && (file.position() == from || file.seek(from)) && file.read(static_cast<uint8_t *>(to), length) == length;
  }
} pictures;

// Answers true when the card was put in or taken out.
static bool cardLoop(bool hubOn) {
  static bool in = false;
  static uint32_t last = 0;
  if (!hubOn || (last && millis() - last < CARD_CHECK_MS)) return false;
  last = millis();
  if (in) {
    if (cardStillIn()) return false;
    MihawkScreens::setPictures(nullptr);
    pictures.file.close();
    SD.end();
    in = false;
    return true;
  }
  const uint8_t drive = cardThere();
  if (drive == 0xFF) return false;
  sdcard_uninit(drive);
  if (!cardMount()) return false;
  in = true;
  pictures.file = SD.open("/system/pictures.bin");
  MihawkScreens::setPictures(&pictures);
  readWords();
  return true;
}

static void draw(Program::View view, uint8_t port, bool line, const MihawkScreens::Scene &scene) {
  using namespace MihawkScreens;
  switch (view) {
    case Program::HUB_OFF: switchOn(); break;
    case Program::BATTERY_EMPTY: batteryEmpty(); break;
    case Program::BATTERY_LOW: batteryLow(); break;
    case Program::CHECK_PORT: checkPort(port, text(line ? TEXT_LINE_SENSOR : TEXT_DISTANCE_SENSOR)); break;
    case Program::CANT_TURN: cantTurn(); break;
    case Program::SCENE:
      if (scene.kind == Scene::NONE) blank();
      else show(scene);
      break;
  }
}

static void hubTask(void *) {
  HubBattery battery;
  Program::View shown = Program::SCENE;
  uint8_t shownPort = 0;
  Button before = NO_BUTTON;
  screenBegin();
  MihawkScreens::begin();
  for (;;) {
    const bool hubOn = hubSwitchedOn();
    nanoLoop();
    battery.loop(hubOn);
    bool again = cardLoop(hubOn);
    const Button button = buttonHeld();
    Program::View view;
    uint8_t port;
    bool line, over;
    MihawkScreens::Scene scene;
    {
      Turn turn;
      const uint32_t now = millis();
      running.setPower({hubOn, battery.gauge.state() != Mihawk::BATTERY_OK, battery.gauge.state() == Mihawk::BATTERY_EMPTY,
                        battery.cell1, battery.cell2, battery.gauge.percent()}, now);
      running.holding(button);
      if (button != before && button != NO_BUTTON) running.pressed(static_cast<ButtonName>(button));
      view = running.view(now);
      port = running.missingPort();
      line = running.missingLine();
      over = running.switchedOff();
      scene = running.locked([](Actions &a, uint32_t) { return a.scene(); });
    }
    before = button;
    if (over) {  // as without a USB cable: the Launcher is next
      motorsWrite(0, 0, false);
      backToLauncher();
    }
    if (again || view != shown || port != shownPort) {
      draw(view, port, line, scene);
      shown = view;
      shownPort = port;
    } else if (view == Program::SCENE && scene.kind != MihawkScreens::Scene::NONE) {
      MihawkScreens::show(scene);  // draws only what changed
    }
    screenLoop();
    delay(2);
  }
}

void startServices() {
  for (uint8_t pin : {HubPins::MOTOR_A1, HubPins::MOTOR_A2, HubPins::MOTOR_B1, HubPins::MOTOR_B2}) {
    digitalWrite(pin, LOW);
    pinMode(pin, OUTPUT);
  }
  programLock = xSemaphoreCreateRecursiveMutex();
  nanoBegin();
  running.locked([](Actions &a, uint32_t) { loadCmPerSecond(a.drive); });
  // The learner's code runs on core 1, so drawing never slows it down.
  xTaskCreatePinnedToCore(robotTask, "robot", 6144, nullptr, 3, nullptr, 1);
  xTaskCreatePinnedToCore(hubTask, "hub", 8192, nullptr, 1, nullptr, 0);
}

}  // namespace Mihawk
