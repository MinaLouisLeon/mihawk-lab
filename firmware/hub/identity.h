// The hub's own Wi-Fi name and password (D-021, D-028). Made at the first start and kept in the
// hub's own memory, not on the card.
#pragma once
#include <Arduino.h>

struct Identity {
  String name;      // for example "Mihawk-4F2A"
  String password;
};
const Identity &identity();  // the first call must come before anything uses the analog pins
void showPhoneScreen();      // the name, the password and the QR code
