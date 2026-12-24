#include "HubCard.h"
#include <MihawkScreens.h>
#include <SD.h>
#include <diskio.h>
#include <sd_diskio.h>
#include <vector>
#include "HubPins.h"
#include "HubSpi.h"

namespace Mihawk {

static const uint32_t SPEED = 20000000;  // start value, to test on the samples
static const size_t LARGEST_JSON = 8192;

// Asked before mounting, because SD.begin() only says that it didn't work.
uint8_t cardThere() {
  spiBegin();
  const uint8_t drive = sdcard_init(HubPins::CARD_CS, &SPI, SPEED);
  if (drive != 0xFF && !(disk_initialize(drive) & STA_NOINIT)) return drive;
  if (drive != 0xFF) sdcard_uninit(drive);
  return 0xFF;
}

bool cardMount() { return SD.begin(HubPins::CARD_CS, SPI, SPEED); }

bool cardStillIn() {
  static uint8_t block[512];
  return SD.readRAW(block, 0);
}

cJSON *readJson(const String &path) {
  File f = SD.open(path);
  if (!f || f.isDirectory() || f.size() > LARGEST_JSON) return nullptr;
  // Not readString(): it waits a whole second at the end of every file.
  std::vector<char> words(f.size() + 1);
  if (f.readBytes(words.data(), f.size()) != f.size()) return nullptr;
  return cJSON_Parse(words.data());
}

String jsonWord(const cJSON *json, const char *key) {
  const cJSON *v = cJSON_GetObjectItemCaseSensitive(json, key);
  return cJSON_IsString(v) ? String(v->valuestring) : String();
}

void readWords() {
  using namespace MihawkScreens;
  cJSON *settings = readJson("/system/settings.json");
  const String language = jsonWord(settings, "language");
  cJSON_Delete(settings);
  cJSON *words = language.isEmpty() ? nullptr : readJson("/system/lang/" + language + ".json");
  for (int i = 0; i < TEXT_COUNT; i++) {
    const Text id = static_cast<Text>(i);
    setText(id, jsonWord(words, textKey(id)).c_str());  // a missing word stays English
  }
  cJSON_Delete(words);
}

}  // namespace Mihawk
