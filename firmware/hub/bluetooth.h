// The hub's Bluetooth radio (D-028 points 31-39). It only carries bytes: who may connect, and what
// the messages mean, is decided in MihawkRobot::Live.
#pragma once
#include <stddef.h>
#include <stdint.h>

void bluetoothBegin(const char *name);  // from loop(); takes a moment
void bluetoothEnd();                    // from loop(), while the robot's task leaves it alone; gives its memory back
bool bluetoothOn();

// The others only from the robot's task.
void bluetoothLoop(bool visible);  // visible: other computers may find the hub
bool bluetoothLinked();            // a computer has made a link
uint16_t bluetoothEnded();         // counts the links that ended, so a quick new one isn't missed
int bluetoothRead();               // the next byte, or -1
void bluetoothSend(const char *text, size_t length);
void bluetoothHangUp();            // after everything has been sent
