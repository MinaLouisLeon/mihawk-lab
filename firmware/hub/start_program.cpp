#include "start_program.h"
#include <HubStart.h>
#include <Preferences.h>
#include <SD.h>
#include <esp_ota_ops.h>
#include <vector>

using namespace Mihawk;

String lastProgram() {
  Preferences notes;
  if (!notes.begin(START_NOTES, true)) return String();
  const String folder = notes.getString("last", "");
  notes.end();
  return folder;
}

bool lastProgramCrashed() {
  Preferences notes;
  notes.begin(START_NOTES);
  const bool ran = notes.getBool("running");
  if (ran) notes.putBool("running", false);
  notes.end();
  if (!ran) return false;
  switch (esp_reset_reason()) {
    case ESP_RST_PANIC:
    case ESP_RST_INT_WDT:
    case ESP_RST_TASK_WDT:
    case ESP_RST_WDT:
    case ESP_RST_BROWNOUT: return true;
    default: return false;  // switched off, or left with OK
  }
}

// Every program file ends with its own check number (SHA-256). If the flash holds the same one,
// nothing needs copying, also after an upload from the Arduino IDE.
static bool alreadyLoaded(File &file, const esp_partition_t *space) {
  uint8_t inFile[32], inFlash[32];
  if (file.size() <= sizeof(inFile) || !file.seek(file.size() - sizeof(inFile))) return false;
  const bool read = file.read(inFile, sizeof(inFile)) == sizeof(inFile);
  file.seek(0);
  return read && esp_partition_get_sha256(space, inFlash) == ESP_OK && !memcmp(inFile, inFlash, sizeof(inFile));
}

static bool copy(File &file, const esp_partition_t *space, void (*progress)(int)) {
  const size_t size = file.size();
  if (size == 0 || size > space->size) return false;
  esp_ota_handle_t writer;
  // Clears the flash piece by piece while writing, so the ring moves from the start.
  if (esp_ota_begin(space, OTA_WITH_SEQUENTIAL_WRITES, &writer) != ESP_OK) return false;
  std::vector<uint8_t> piece(4096);
  size_t done = 0;
  int shown = -1;
  while (done < size) {
    const size_t n = file.read(piece.data(), min(piece.size(), size - done));
    if (n == 0 || n > piece.size() || esp_ota_write(writer, piece.data(), n) != ESP_OK) {
      esp_ota_abort(writer);
      return false;
    }
    done += n;
    const int percent = done * 100ULL / size;
    if (percent != shown) progress(shown = percent);
  }
  return esp_ota_end(writer) == ESP_OK;  // also checks the whole program
}

void startProgram(const String &folder, void (*progress)(int percent)) {
  const esp_partition_t *space = programSpace();
  File file = SD.open("/slots/" + folder + "/program.bin");
  if (!space || !file) return;
  const uint32_t from = millis();
  if (alreadyLoaded(file, space)) progress(100);
  else if (!copy(file, space, progress)) return;
  file.close();
  if (esp_ota_set_boot_partition(space) != ESP_OK) return;
  Preferences notes;
  notes.begin(START_NOTES);
  notes.putString("last", folder);
  notes.putBool("running", true);
  notes.end();
  Serial.printf("Program ready in %lu ms\n", static_cast<unsigned long>(millis() - from));
  Serial.flush();
  esp_restart();
}
