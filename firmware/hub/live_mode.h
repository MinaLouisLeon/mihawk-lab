// Live mode on the real hub: the USB cable, Bluetooth, and the robot's parts (D-011, D-014 stack 6, D-028).
// The robot has its own task, so drawing on the screen never makes it drive crooked.
#pragma once
#include <BatteryGauge.h>
#include <FileJobs.h>
#include <Scene.h>
#include <stdint.h>

void usbBegin();
bool liveNewPassword();  // told once: the app made a new Wi-Fi password
void liveWifi(bool on);  // turns Wi-Fi on or off, and Bluetooth the other way round
void liveBegin();  // after identity() and nanoBegin()
// Call from loop(), after buttonPressed(). `cell1` and `cell2` in mV, 0 = not measured yet.
void liveLoop(bool hubOn, bool card, const Mihawk::BatteryGauge &battery, uint16_t cell1, uint16_t cell2);
const char *liveApp();  // the app that is connected, or nullptr
const char *liveAsks();   // the computer that wants to connect, or nullptr
void liveAnswer(bool yes);
// The app's messages about the card. `live` gives one, and gets its answer back.
const MihawkRobot::FileJob *liveFileJob();
void liveFileAnswer(const char *json);
bool liveFileWaits();         // false: the app that asked for it is gone
uint32_t liveFileApp();       // another number after the app has gone
void liveProgramStarts(const char *name);  // tells the app and lets it go
void liveProgramFailed();
MihawkScreens::Scene liveScene();  // what it shows on the screen
