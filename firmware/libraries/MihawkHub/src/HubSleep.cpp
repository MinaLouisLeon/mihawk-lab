#include "HubSleep.h"
#include <Arduino.h>
#include <esp_sleep.h>
#include "HubPins.h"

namespace Mihawk {

static const uint32_t BEEP_EVERY_S = 30;  // start value
static const uint32_t BEEP_HZ = 2000, BEEP_MS = 120;

bool wokeToBeep() { return esp_sleep_get_wakeup_cause() == ESP_SLEEP_WAKEUP_TIMER; }

void beepAndSleep() {
  ledcAttach(HubPins::BUZZER, BEEP_HZ, 10);
  for (int i = 0; i < 2; i++) {
    ledcWriteTone(HubPins::BUZZER, BEEP_HZ);
    delay(BEEP_MS);
    ledcWriteTone(HubPins::BUZZER, 0);
    delay(BEEP_MS);
  }
  ledcDetach(HubPins::BUZZER);
  ::pinMode(HubPins::BUZZER, INPUT);
  esp_deep_sleep(BEEP_EVERY_S * 1000000ULL);
}

}  // namespace Mihawk
