// What the Launcher and the programs both need from the microSD card. Use it from one task only: the
// card and the screen share their wires.
#pragma once
#include <Arduino.h>
#include <cJSON.h>

namespace Mihawk {

uint8_t cardThere();  // the drive number for sdcard_uninit(), or 0xFF: there is no card
bool cardMount();
bool cardStillIn();
cJSON *readJson(const String &path);  // a small file; the caller deletes the result, nullptr = missing or broken
String jsonWord(const cJSON *json, const char *key);
void readWords();  // the hub's words in the chosen language (D-014 stack 10)

}  // namespace Mihawk
