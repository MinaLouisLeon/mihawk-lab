// The app's files on the real card (D-028 points 40-47). Everything here runs in loop(), like the
// screen and the Launcher, because they share the wires to the card.
#pragma once
#include <stdint.h>

struct FilesDid {
  bool changed;       // read the card again
  const char *saved;  // the folder of a new program, or nullptr
  const char *start;  // the folder of the program that the app wants to start, or nullptr
};
FilesDid filesLoop();
void filesCardIn();                       // a card was put in: finish or clean up an interrupted save
void filesCardOut();                      // before it is let go
void filesCancel(bool byLearner = false);
const char *filesSaving();                // the name for the screen, or nullptr
const char *filesIcon();
int filesPercent();

// For the web server.
const char *filesPages(uint32_t from);  // JSON: the programs with a web page
int filesRead(const char *path, uint32_t from, char *data, int length, uint32_t &size);  // -1: not there
