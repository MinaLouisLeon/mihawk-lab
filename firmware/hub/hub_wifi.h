// The hub's own Wi-Fi network and its web server (D-028 points 48-52). Messages on /ws go to
// MihawkRobot::Live, like the ones from USB and Bluetooth. Pages come from the card.
// Not "wifi.h": Windows would mix it up with the ESP32's own <WiFi.h>.
#pragma once
#include <stddef.h>
#include <stdint.h>

// From loop().
bool wifiBegin(const char *name, const char *password);  // takes a moment; Bluetooth must be off
void wifiEnd();     // not while holding a lock the robot's task needs
void wifiForget();  // after wifiEnd(), and while holding that lock: gives the memory back
void wifiPages();                                        // reads the card for the web server
uint8_t wifiJoined();                                    // phones and computers in the network
bool wifiOn();

// From the robot's task.
enum class WifiNews : uint8_t { NOTHING, MESSAGE, GONE };
WifiNews wifiRead(int &who, const char *&text, size_t &length);
void wifiSend(int who, const char *text, size_t length);
