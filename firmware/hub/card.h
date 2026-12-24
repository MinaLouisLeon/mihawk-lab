// The microSD card: the programs on it, and the hub's words in the chosen language (D-014 stack 9 and 10).
//
//   /slots/NN-name/program.bin     the program
//   /slots/NN-name/info.json       {"name": "Line follower", "icon": "line"}
//   /system/settings.json          {"language": "en"}
//   /system/lang/en.json           {"insertCard": "Insert card", ...}; the names are in MihawkTexts.cpp
#pragma once
#include <Arduino.h>
#include <MihawkScreens.h>
#include <vector>

class Card : public MihawkScreens::Items {
 public:
  // Call every few ms while the hub is on. Answers true when the card was put in or taken out.
  bool loop(bool hubOn);
  bool in() const { return mounted; }
  bool bad() const { return unreadable; }  // there is a card, but not one we can read
  void readAgain();                        // its programs or words have changed
  bool format();                           // erases everything

  int count() override { return static_cast<int>(slots.size()); }
  MihawkScreens::Item item(int i) override { return {slots[i].name.c_str(), slots[i].icon.c_str()}; }
  const String &folder(int i) const { return slots[i].folder; }  // for example "03-line-follower"
  int find(const String &folder) const;                          // -1 if it isn't there

 private:
  struct Slot {
    String folder, name, icon;
  };
  void readSlots();
  void readWords();
  bool mounted = false, unreadable = false;
  uint8_t failed = 0;
  uint32_t last = 0;
  std::vector<Slot> slots;
};

extern Card card;
