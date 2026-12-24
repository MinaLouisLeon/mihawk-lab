#include "card.h"
#include <HubPins.h>
#include <HubSpi.h>
#include <SD.h>
#include <algorithm>
#include <cJSON.h>

Card card;

static const uint32_t CHECK_MS = 2000;     // there is no wire that tells if a card is in
static const uint32_t SPEED = 20000000;    // start value, to test on the samples
static const size_t LARGEST_JSON = 8192;

// Reads a small JSON file. The caller deletes the result; nullptr if it is missing or broken.
static cJSON *readJson(const String &path) {
  File f = SD.open(path);
  if (!f || f.isDirectory() || f.size() > LARGEST_JSON) return nullptr;
  // Not readString(): it waits a whole second at the end of every file.
  std::vector<char> words(f.size() + 1);
  if (f.readBytes(words.data(), f.size()) != f.size()) return nullptr;
  return cJSON_Parse(words.data());
}

static String word(const cJSON *json, const char *key) {
  const cJSON *v = cJSON_GetObjectItemCaseSensitive(json, key);
  return cJSON_IsString(v) ? String(v->valuestring) : String();
}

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
    Slot slot = {folder, word(info, "name"), word(info, "icon")};
    cJSON_Delete(info);
    if (slot.name.isEmpty()) slot.name = folder;
    slots.push_back(slot);
  }
  std::sort(slots.begin(), slots.end(), [](const Slot &a, const Slot &b) { return a.folder < b.folder; });
}

void Card::readWords() {
  using namespace MihawkScreens;
  cJSON *settings = readJson("/system/settings.json");
  const String language = word(settings, "language");
  cJSON_Delete(settings);
  cJSON *words = language.isEmpty() ? nullptr : readJson("/system/lang/" + language + ".json");
  for (int i = 0; i < TEXT_COUNT; i++) {
    const Text id = static_cast<Text>(i);
    setText(id, word(words, textKey(id)).c_str());  // a missing word stays English
  }
  cJSON_Delete(words);
}

bool Card::loop(bool hubOn) {
  if (!hubOn) {  // on USB power only, the card is left alone (D-009)
    if (mounted) SD.end();
    const bool changed = mounted;
    mounted = false;
    last = 0;
    return changed;
  }
  if (last && millis() - last < CHECK_MS) return false;
  last = millis();
  if (mounted) {
    static uint8_t block[512];
    if (SD.readRAW(block, 0)) return false;
    SD.end();
    mounted = false;
    return true;
  }
  Mihawk::spiBegin();
  if (!SD.begin(HubPins::CARD_CS, SPI, SPEED)) return false;
  mounted = true;
  readSlots();
  readWords();
  return true;
}
