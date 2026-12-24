#include "nano_update.h"
#include <Arduino.h>
#include <HubNano.h>
#include <HubPins.h>
#include <HubSpi.h>
#include <NanoUpdater.h>
#include <Preferences.h>
#include <SPI.h>
#include "nano_image.h"

using namespace MihawkPort;

// The update wires are the SPI wires of the screen and the card, plus the Nano's reset wire (D-006).
class Isp : public NanoProgrammer {
 public:
  void hold(bool inReset) override { digitalWrite(HubPins::NANO_RESET, inReset ? LOW : HIGH); }
  void transfer(uint8_t *four) override {
    SPI.beginTransaction(SPISettings(250000, MSBFIRST, SPI_MODE0));
    SPI.transfer(four, 4);
    SPI.endTransaction();
  }
  void waitMs(uint8_t ms) override { delay(ms); }
  uint8_t image(uint16_t address) override { return NANO_IMAGE[address]; }
  void progress(uint8_t percent) override {
    if (percent % 25 == 0 && percent != shown) Serial.printf("Nano update: %u%%\n", shown = percent);
  }

 private:
  uint8_t shown = 255;
};

static const uint8_t TRIES = 2;  // each time the hub is switched on
static uint8_t tries;

// The check number of the image last written. It is cleared before writing and stored only when the
// whole image was read back correctly, so a broken update is always done again.
static uint32_t written() {
  Preferences store;
  store.begin("nano", true);
  uint32_t v = store.getUInt("image", 0);
  store.end();
  return v;
}
static void setWritten(uint32_t check) {
  Preferences store;
  store.begin("nano", false);
  store.putUInt("image", check);
  store.end();
}

static NanoKeeper::State before = NanoKeeper::HUB_OFF;

bool nanoUpdateDue() {
  const NanoKeeper::State state = Mihawk::nanoKeeper.state();
  if (state == before) return false;
  before = state;
  if (state == NanoKeeper::HUB_OFF) tries = 0;
  const bool wrong = state == NanoKeeper::NEEDS_UPDATE || state == NanoKeeper::SILENT ||
                     (state == NanoKeeper::READY && written() != NANO_IMAGE_CHECK);
  if (wrong && tries >= TRIES) Serial.println("Nano: the update didn't work");
  return wrong && tries < TRIES;
}

void nanoUpdate() {
  tries++;
  if (before != NanoKeeper::SILENT) Mihawk::nanoLink.stop();
  setWritten(0);
  Mihawk::spiBegin();
  Isp isp;
  const UpdateResult result = updateNano(isp, NANO_IMAGE_SIZE);
  Serial.printf("Nano update: result %u\n", result);
  if (result == UPDATED) setWritten(NANO_IMAGE_CHECK);
  Mihawk::nanoKeeper.startAgain();
  before = NanoKeeper::STARTING;
}
