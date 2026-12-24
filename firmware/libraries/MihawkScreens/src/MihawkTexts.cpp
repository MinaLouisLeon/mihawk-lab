#include "MihawkTexts.h"
#include <stdlib.h>
#include <string.h>

namespace MihawkScreens {

static const struct {
  const char *key, *english;
} TEXTS[TEXT_COUNT] = {
  {"phone", "Phone"},
  {"ok", "OK"},
  {"connect", "Connect?"},
  {"connected", "Connected"},
  {"lowBattery", "Low battery"},
  {"chargeSoon", "Charge soon"},
  {"batteryEmpty", "Battery empty"},
  {"switchOff", "Switch me off"},
  {"switchOn", "Switch me on"},
  {"insertCard", "Insert card"},
  {"programStopped", "Program stopped"},
  {"sendAgain", "Send it again"},
  {"checkPort", "Check port {port}"},
  {"distanceSensor", "Distance sensor"},
  {"lineSensor", "Line sensor"},
  {"updating", "Updating"},
  {"dontSwitchOff", "Don't switch off"},
  {"nothingNear", "Nothing near"},
  {"line", "Line"},
  {"noLine", "No line"},
  {"right", "right"},
  {"left", "left"},
  {"cantReadCard", "Can't read card"},
  {"dontUnplug", "Don't unplug"},
  {"openPage", "Open page"},
  {"choosePage", "Choose a page"},
  {"noPages", "No pages yet"},
  {"motionSensor", "Motion sensor"},
  {"cantTurn", "Can't turn"},
};
static char *translated[TEXT_COUNT];

const char *text(Text id) { return translated[id] ? translated[id] : TEXTS[id].english; }
const char *textKey(Text id) { return TEXTS[id].key; }

void setText(Text id, const char *words) {
  char *copy = nullptr;
  if (words && *words) {
    copy = static_cast<char *>(malloc(strlen(words) + 1));
    if (copy) strcpy(copy, words);
  }
  free(translated[id]);
  translated[id] = copy;
}

}  // namespace MihawkScreens
