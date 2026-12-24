#include "HubStart.h"
#include <Arduino.h>
#include <Preferences.h>
#include <esp_ota_ops.h>
#include "HubButtons.h"

namespace Mihawk {

static const uint32_t HOLD_OK_MS = 1500;  // start value

const esp_partition_t *programSpace() {
  return esp_partition_find_first(ESP_PARTITION_TYPE_APP, ESP_PARTITION_SUBTYPE_APP_OTA_0, "program");
}
const esp_partition_t *launcherSpace() {
  return esp_partition_find_first(ESP_PARTITION_TYPE_APP, ESP_PARTITION_SUBTYPE_APP_OTA_1, "launcher");
}
bool runningAsProgram() { return launcherSpace() && esp_ota_get_running_partition() == programSpace(); }

void backToLauncher() { esp_restart(); }

static void watchOk(void *) {
  for (;;) {
    buttonPressed();
    if (okHeldFor() >= HOLD_OK_MS) backToLauncher();
    vTaskDelay(pdMS_TO_TICKS(10));
  }
}

}  // namespace Mihawk

// The ESP32 tools ask this at every start. Yes: leave a program unmarked, so the next start is the Launcher.
extern "C" bool verifyRollbackLater() { return Mihawk::runningAsProgram(); }

static void keepProgram() {
  if (!Mihawk::runningAsProgram()) return;
  // An upload from the Arduino IDE has no such mark, so the next start is chosen here.
  esp_ota_img_states_t state;
  if (esp_ota_get_state_partition(Mihawk::programSpace(), &state) != ESP_OK || state != ESP_OTA_IMG_PENDING_VERIFY)
    esp_ota_set_boot_partition(Mihawk::launcherSpace());
  Preferences notes;
  if (notes.begin(Mihawk::START_NOTES)) {
    if (!notes.getBool("running")) notes.putBool("running", true);
    notes.end();
  }
  xTaskCreate(Mihawk::watchOk, "ok", 3072, nullptr, 1, nullptr);
}

// The Mihawk library has this one: the screen, the battery and the robot, in every program. The
// Launcher doesn't use that library.
namespace Mihawk {
void startServices() __attribute__((weak));
}

// Runs before setup().
extern "C" void initVariant() {
  keepProgram();
  if (Mihawk::startServices) Mihawk::startServices();
}
