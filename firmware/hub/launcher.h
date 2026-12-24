// What the Launcher shows and does (D-014 stack 9, D-028). It draws with MihawkScreens and knows
// nothing about the ESP32, so it is tested on a computer (firmware/tests).
#pragma once
#include <BatteryGauge.h>
#include <ButtonReader.h>
#include <MihawkScreens.h>

// What is true right now.
struct Facts {
  bool hubOn;
  bool card;
  bool updatingNano;
  Mihawk::BatteryState battery;
  uint8_t batteryPercent;
  const char *asksToConnect;  // the computer that wants to connect, or nullptr
  const char *connected;      // the app that is connected, or nullptr
  MihawkScreens::Scene scene;  // what the app shows, if anything
  bool badCard;                // there is a card, but the hub can't read it
  const char *saving;          // the name of the program that is being saved, or nullptr
  const char *savingIcon;
  int savingPercent;
  bool wifiOn;
  uint8_t joined;  // phones and computers in the hub's network
};

enum class Do : uint8_t { NOTHING, START_PROGRAM, ALLOW, REFUSE, WIFI_ON, WIFI_OFF };

class Launcher {
 public:
  // Draws a QR code with MihawkScreens::phone(): to join the network, or to open the page.
  typedef void (*ShowPhone)(bool page);
  Launcher(MihawkScreens::Items &programs, ShowPhone showPhone) : programs(programs), showPhone(showPhone) {}

  void programsChanged(int select);  // the card was read again; select = the last used program, or 0
  void programSaved() { fresh = true; }      // shows it, also while the app is connected (D-028 point 43)
  void programStopped() { stopped = true; }  // it crashed
  void programBroken() { broken = true; }    // its file is broken
  Do loop(const Facts &facts, Mihawk::Button pressed, uint32_t ms);
  void drawAgain() { shown = NONE; }

  int selected() const { return at; }

 private:
  enum View : uint8_t {
    NONE, HUB_OFF, UPDATING, EMPTY, ASK, STOPPED, BROKEN, LOW_WARNING, SAVING, SCENE, CONNECTED, PHONE, PAGE, NO_CARD, BAD_CARD, CHOOSE
  };
  static const uint32_t LOW_WARNING_MS = 4000;
  static const uint32_t WIFI_EMPTY_MS = 600000;  // nobody joined: Wi-Fi off (D-028 point 48, start value)
  View choose(const Facts &facts, uint32_t ms) const;
  void draw(View view, const Facts &facts);

  MihawkScreens::Items &programs;
  ShowPhone showPhone;
  int at = 0;
  View shown = NONE;
  bool fresh = false;
  int savingShown = 0;
  bool stopped = false, broken = false, phoneOpen = false, page = false, warning = false;
  uint32_t warnedAt = 0, emptySince = 0;
  uint8_t joinedBefore = 0;
  Mihawk::BatteryState before = Mihawk::BATTERY_OK;
  uint8_t percentShown = 0;
  bool lowShown = false;
};
