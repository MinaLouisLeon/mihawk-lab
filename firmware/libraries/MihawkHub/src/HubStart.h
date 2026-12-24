// Which of the two parts of the flash runs: a program or the Launcher (D-014 stack 9, D-028).
//
// A program always gives way to the Launcher at the next start, whatever happens to it: a crash,
// switching off, or OK held down. The ESP32's own start-up code does this: a program is never
// marked as "good", so the next start goes back to the last good firmware, the Launcher.
#pragma once
#include <esp_partition.h>

namespace Mihawk {

const char *const START_NOTES = "launcher";  // in the hub's own memory: "last" (folder) and "running"

const esp_partition_t *programSpace();
const esp_partition_t *launcherSpace();  // nullptr on a board without the hub's flash layout
bool runningAsProgram();
void backToLauncher();  // restarts the hub

}  // namespace Mihawk
