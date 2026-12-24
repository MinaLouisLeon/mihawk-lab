// Copies a program from the card into the hub's flash and starts it (D-014 stack 9, D-028).
#pragma once
#include <Arduino.h>

// The folder of the last started program, and whether it stopped by a crash.
String lastProgram();
bool lastProgramCrashed();  // ask once, at the start

// Restarts into the program. Returns only if its file is broken; the Launcher then stays as it was.
void startProgram(const String &folder, void (*progress)(int percent));
