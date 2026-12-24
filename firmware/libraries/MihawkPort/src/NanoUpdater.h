// Writes the Nano firmware over the update wires (ISP), with the Nano held in reset (D-006, D-014).
// Nothing here depends on the ESP32, so it is tested against a simulated chip (firmware/tests).
#pragma once
#include <stdint.h>

namespace MihawkPort {

class NanoProgrammer {
 public:
  virtual void hold(bool inReset) = 0;       // the reset wire
  virtual void transfer(uint8_t *four) = 0;  // sends 4 bytes and puts the 4 received bytes in their place
  virtual void waitMs(uint8_t ms) = 0;
  virtual uint8_t image(uint16_t address) = 0;
  virtual void progress(uint8_t percent) = 0;
};

enum UpdateResult : uint8_t {
  UPDATED = 0,
  NO_CHIP = 1,       // nothing answers on the update wires
  WRONG_CHIP = 2,    // it is not an ATmega328P
  TOO_BIG = 3,
  NOT_WRITTEN = 4,   // the chip never got ready, or reading back gave other bytes
};

// The fuses (the chip's own settings) are never changed: a wrong fuse could make the Nano unusable.
UpdateResult updateNano(NanoProgrammer &nano, uint16_t size);

}  // namespace MihawkPort
