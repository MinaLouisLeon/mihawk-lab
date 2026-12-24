// The words on the hub's screens. English is built in; a language file on the card
// (/system/lang/xx.json) replaces them, so a new language needs no new firmware (D-014 stack 10).
#pragma once

namespace MihawkScreens {

enum Text {
  TEXT_PHONE,
  TEXT_OK,
  TEXT_CONNECT,
  TEXT_CONNECTED,
  TEXT_LOW_BATTERY,
  TEXT_CHARGE_SOON,
  TEXT_BATTERY_EMPTY,
  TEXT_SWITCH_OFF,
  TEXT_SWITCH_ON,
  TEXT_INSERT_CARD,
  TEXT_PROGRAM_STOPPED,
  TEXT_SEND_AGAIN,
  TEXT_CHECK_PORT,  // {port} becomes the number
  TEXT_DISTANCE_SENSOR,
  TEXT_LINE_SENSOR,
  TEXT_UPDATING,
  TEXT_DONT_SWITCH_OFF,
  TEXT_NOTHING_NEAR,
  TEXT_LINE,
  TEXT_NO_LINE,
  TEXT_RIGHT,
  TEXT_LEFT,
  TEXT_CANT_READ_CARD,
  TEXT_DONT_UNPLUG,
  TEXT_OPEN_PAGE,
  TEXT_CHOOSE_PAGE,  // these two are on the phone
  TEXT_NO_PAGES,
  TEXT_MOTION_SENSOR,
  TEXT_CANT_TURN,
  TEXT_COUNT
};

const char *text(Text id);
const char *textKey(Text id);                 // its name in the language file
void setText(Text id, const char *words);     // copies the words; nullptr = English again

}  // namespace MihawkScreens
