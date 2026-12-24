#include "card.h"
#include <HubCard.h>
#include <SD.h>
#include <algorithm>
#include <cJSON.h>
#include <ff.h>
#include <sd_diskio.h>
#include "card_files.h"

using namespace Mihawk;

Card card;

static const uint32_t CHECK_MS = 2000;     // there is no wire that tells if a card is in

int Card::find(const String &folder) const {
  for (size_t i = 0; i < slots.size(); i++)
    if (slots[i].folder == folder) return static_cast<int>(i);
  return -1;
}

void Card::readSlots() {
  slots.clear();
  File all = SD.open("/slots");
  if (!all) return;
  for (File f = all.openNextFile(); f; f = all.openNextFile()) {
    if (!f.isDirectory()) continue;
    const String folder = f.name();
    const String path = String("/slots/") + folder;
    if (!SD.exists(path + "/program.bin")) continue;
    cJSON *info = readJson(path + "/info.json");
    Slot slot = {folder, jsonWord(info, "name"), jsonWord(info, "icon")};
    cJSON_Delete(info);
    if (slot.name.isEmpty()) slot.name = folder;
    slots.push_back(slot);
  }
  std::sort(slots.begin(), slots.end(), [](const Slot &a, const Slot &b) { return a.folder < b.folder; });
}

static class : public MihawkScreens::PictureFile {
  bool read(uint32_t from, void *to, size_t length) override {
    uint32_t size;
    return filesRead("/system/pictures.bin", from, static_cast<char *>(to), length, size) == static_cast<int>(length);
  }
} pictures;

static void unmount() {
  MihawkScreens::setPictures(nullptr);
  filesCardOut();
  SD.end();
}

void Card::readAgain() {
  MihawkScreens::setPictures(&pictures);
  readSlots();
  readWords();
}

bool Card::format() {
  if (mounted) unmount();
  mounted = false;
  last = 0;  // loop() looks at the new card right away
  const uint8_t drive = cardThere();
  if (drive == 0xFF) return false;
  std::vector<uint8_t> work(4096);  // only while formatting
  const char name[] = {static_cast<char>('0' + drive), ':', 0};
  const MKFS_PARM how = {FM_FAT32, 0, 0, 0, 0};
  const bool done = f_mkfs(name, &how, work.data(), work.size()) == FR_OK;
  sdcard_uninit(drive);
  if (!done || !cardMount()) return false;
  mounted = true;
  unreadable = false;
  failed = 0;
  return true;
}

bool Card::loop(bool hubOn) {
  if (!hubOn) {  // on USB power only, the card is left alone (D-009)
    if (mounted) unmount();
    const bool changed = mounted;
    mounted = unreadable = false;
    failed = 0;
    last = 0;
    return changed;
  }
  if (last && millis() - last < CHECK_MS) return false;
  last = millis();
  if (mounted) {
    if (cardStillIn()) return false;
    unmount();
    mounted = false;
    return true;
  }
  const uint8_t drive = cardThere();
  if (drive == 0xFF) {
    unreadable = false;
    failed = 0;
    return false;
  }
  sdcard_uninit(drive);
  if (!cardMount()) {
    if (failed < 2) failed++;
    unreadable = failed == 2;  // once can happen while the card is still sliding in
    return false;
  }
  mounted = true;
  unreadable = false;
  failed = 0;
  filesCardIn();
  readAgain();
  return true;
}
