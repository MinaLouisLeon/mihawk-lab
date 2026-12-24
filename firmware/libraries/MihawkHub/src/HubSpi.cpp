#include "HubSpi.h"
#include <Arduino.h>
#include <SPI.h>
#include "HubPins.h"

namespace Mihawk {

void spiBegin() {
  static bool started = false;
  if (started) return;
  started = true;
  // Nothing on these wires listens until it is chosen. The screen's own pin stays quiet until
  // a face is plugged in (D-022).
  for (uint8_t pin : {HubPins::CARD_CS, HubPins::WIDE_CS, HubPins::WIDE_CS2}) {
    digitalWrite(pin, HIGH);
    ::pinMode(pin, OUTPUT);
  }
  SPI.begin(HubPins::SPI_SCK, HubPins::SPI_MISO, HubPins::SPI_MOSI);
}

}  // namespace Mihawk
