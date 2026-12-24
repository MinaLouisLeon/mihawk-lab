#include "NanoUpdater.h"

namespace MihawkPort {

static const uint16_t FLASH = 32768;
static const uint8_t PAGE = 128;

static uint8_t command(NanoProgrammer &nano, uint8_t a, uint8_t b, uint8_t c, uint8_t d) {
  uint8_t four[4] = {a, b, c, d};
  nano.transfer(four);
  return four[3];
}

static bool enter(NanoProgrammer &nano) {
  for (uint8_t attempt = 0; attempt < 5; attempt++) {
    nano.hold(false);
    nano.waitMs(1);
    nano.hold(true);
    nano.waitMs(25);  // the chip needs at least 20 ms
    uint8_t four[4] = {0xAC, 0x53, 0, 0};
    nano.transfer(four);
    if (four[2] == 0x53) return true;
  }
  return false;
}

static bool ready(NanoProgrammer &nano) {
  for (uint8_t i = 0; i < 50; i++) {
    if (!(command(nano, 0xF0, 0, 0, 0) & 1)) return true;
    nano.waitMs(1);
  }
  return false;
}

static uint8_t readFlash(NanoProgrammer &nano, uint16_t address) {
  const uint16_t word = address / 2;
  return command(nano, address & 1 ? 0x28 : 0x20, word >> 8, word, 0);
}

static UpdateResult write(NanoProgrammer &nano, uint16_t size) {
  if (!enter(nano)) return NO_CHIP;
  const uint8_t signature[3] = {0x1E, 0x95, 0x0F};
  for (uint8_t i = 0; i < 3; i++)
    if (command(nano, 0x30, 0, i, 0) != signature[i]) return WRONG_CHIP;

  command(nano, 0xAC, 0x80, 0, 0);  // erase
  nano.waitMs(10);
  if (!ready(nano)) return NOT_WRITTEN;

  for (uint16_t page = 0; page < size; page += PAGE) {
    for (uint8_t i = 0; i < PAGE; i++) {
      const uint8_t value = page + i < size ? nano.image(page + i) : 0xFF;
      command(nano, i & 1 ? 0x48 : 0x40, 0, i / 2, value);
    }
    const uint16_t word = page / 2;
    command(nano, 0x4C, word >> 8, word, 0);
    nano.waitMs(5);
    if (!ready(nano)) return NOT_WRITTEN;
    nano.progress((uint32_t)page * 50 / size);
  }
  for (uint16_t address = 0; address < size; address++) {
    if (readFlash(nano, address) != nano.image(address)) return NOT_WRITTEN;
    if (address % PAGE == 0) nano.progress(50 + (uint32_t)address * 50 / size);
  }
  nano.progress(100);
  return UPDATED;
}

UpdateResult updateNano(NanoProgrammer &nano, uint16_t size) {
  if (size == 0 || size > FLASH) return TOO_BIG;
  UpdateResult result = write(nano, size);
  nano.hold(false);
  return result;
}

}  // namespace MihawkPort
