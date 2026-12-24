// Live mode on the real hub: the USB cable, Bluetooth, and the robot's parts (D-011, D-014 stack 6, D-028).
// The robot has its own task, so drawing on the screen never makes it drive crooked.
#pragma once
#include <BatteryGauge.h>
#include <Scene.h>
#include <stdint.h>

void usbBegin();
void liveBegin();  // after identity() and nanoBegin()
// Call from loop(), after buttonPressed(). `cell1` and `cell2` in mV, 0 = not measured yet.
void liveLoop(bool hubOn, bool card, const Mihawk::BatteryGauge &battery, uint16_t cell1, uint16_t cell2);
const char *liveApp();  // the app that is connected, or nullptr
const char *liveAsks();   // the computer that wants to connect, or nullptr
void liveAnswer(bool yes);
MihawkScreens::Scene liveScene();  // what it shows on the screen
