// The hub's own Wi-Fi name and password (D-021, D-028). Made at the first start and kept in the
// hub's own memory, not on the card.
#pragma once
#include <Arduino.h>

struct Identity {
  String name;      // for example "Mihawk-4F2A"
  char password[9];
};
const Identity &identity();  // the first call must come before anything uses the analog pins
void showPhoneScreen(bool page);  // the QR code to join the network, or the one that opens the page
const char *newWifiPassword();    // nullptr: not now. Only with a radio on, because that makes the numbers random
