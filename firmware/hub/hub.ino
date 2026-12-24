// Mihawk hub firmware: the Launcher and system services (D-025).
// So far: choosing and starting programs, the hub power check, the battery, the link to the Nano,
// the Nano's updates, live mode over USB, Bluetooth and Wi-Fi, and saving programs to the card.
#include <BatteryGauge.h>
#include <HubButtons.h>
#include <HubNano.h>
#include <HubPins.h>
#include <HubScreen.h>
#include <HubSleep.h>
#include <Mihawk.h>
#include <lvgl.h>
#include "card.h"
#include "card_files.h"
#include "identity.h"
#include "launcher.h"
#include "live_mode.h"
#include "nano_update.h"
#include "start_program.h"
#include "hub_wifi.h"

using namespace Mihawk;

static const uint32_t BATTERY_EVERY_MS = 1000;
static const uint32_t EMPTY_SHOWN_MS = 10000;  // then the hub sleeps and beeps (start value)

static Launcher launcher(card, showPhoneScreen);
static BatteryGauge battery;
static uint16_t cell1, cell2;  // mV, 0 = not measured yet

static void showProgress(int percent) {
  MihawkScreens::progress(percent);
  screenDrawNow();
}

static void run(int i) {
  liveProgramStarts(card.item(i).name);
  MihawkScreens::starting(card.item(i).name, card.item(i).icon);
  showProgress(0);
  startProgram(card.folder(i), showProgress);
  liveProgramFailed();
  launcher.programBroken();  // startProgram() only comes back when the file is broken
  launcher.drawAgain();
}

static void readBattery(bool hubOn) {
  static uint32_t last = 0;
  if (!hubOn) {
    battery.hubSwitchedOff();
    cell1 = cell2 = 0;
  }
  if (nanoKeeper.state() != MihawkPort::NanoKeeper::READY || millis() - last < BATTERY_EVERY_MS) return;
  last = millis();
  if (nanoLink.battery(cell1, cell2) == MihawkPort::OK) battery.add(cell1, cell2);
}

static void sleepWhenEmpty() {
  static uint32_t since = 0;
  if (battery.state() != BATTERY_EMPTY) {
    since = 0;
    return;
  }
  if (!since) {
    since = millis();
    nanoLink.stop();
  }
  if (millis() - since < EMPTY_SHOWN_MS) return;
  nanoLink.sleep();
  screenDark();
  beepAndSleep();
}

static void reportNano() {
  static uint8_t shown = 255;
  const uint8_t state = nanoKeeper.state();
  if (state == shown) return;
  const char *names[] = {"hub switched off", "starting", "ready", "needs an update", "no answer"};
  Serial.printf("Nano: %s\n", names[shown = state]);
}

void setup() {
  // The motors stay still, also when a program left them running.
  for (uint8_t pin : {HubPins::MOTOR_A1, HubPins::MOTOR_A2, HubPins::MOTOR_B1, HubPins::MOTOR_B2}) {
    digitalWrite(pin, LOW);
    pinMode(pin, OUTPUT);
  }
  if (wokeToBeep() && hubSwitchedOn()) beepAndSleep();
  usbBegin();
  Serial.printf("Mihawk hub %s\n", version());
  identity();
  screenBegin();
  MihawkScreens::begin();
  nanoBegin();
  liveBegin();
  if (lastProgramCrashed()) launcher.programStopped();
}

void loop() {
  const bool hubOn = hubSwitchedOn();
  nanoLoop();
  reportNano();
  readBattery(hubOn);
  sleepWhenEmpty();
  if (battery.state() == BATTERY_EMPTY) filesCancel();
  if (card.loop(hubOn)) {
    if (card.in()) launcher.programsChanged(card.find(lastProgram()));
    launcher.drawAgain();  // with or without pictures
  }
  const FilesDid did = filesLoop();
  if (did.changed && card.in()) {
    const String at = launcher.selected() < card.count() ? card.folder(launcher.selected()) : String();
    card.readAgain();
    launcher.programsChanged(card.find(did.saved ? String(did.saved) : at));
    if (did.saved) launcher.programSaved();
  }
  if (did.start && card.find(did.start) >= 0) run(card.find(did.start));

  const Button pressed = buttonPressed();
  liveLoop(hubOn, card.in(), battery, cell1, cell2);
  Facts facts = {hubOn, card.in(), nanoUpdateDue(), battery.state(), battery.percent(), liveAsks(), liveApp(), liveScene(),
                 card.bad(), filesSaving(), filesIcon(), filesPercent(),
                 wifiOn(), wifiJoined()};
  const Do todo = launcher.loop(facts, pressed, millis());
  if (facts.updatingNano) {
    screenDrawNow();
    nanoUpdate();
  }
  if (todo == Do::START_PROGRAM) run(launcher.selected());
  if (todo == Do::ALLOW || todo == Do::REFUSE) liveAnswer(todo == Do::ALLOW);
  if (todo == Do::WIFI_ON) liveWifi(true);
  if (wifiOn() && (todo == Do::WIFI_OFF || !hubOn || battery.state() == BATTERY_EMPTY)) liveWifi(false);
  if (liveNewPassword()) {
    if (wifiOn()) {  // everyone joins again, with the new one
      liveWifi(false);
      liveWifi(true);
    }
    launcher.drawAgain();
  }
  wifiPages();
  screenLoop();
  delay(2);
}
