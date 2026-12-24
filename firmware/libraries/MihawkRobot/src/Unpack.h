// Unpacks a file that the app has packed (zlib), piece by piece. It uses the unpacker that is built
// into the ESP32 chip, so it costs no flash; the memory (43 KB) is only taken while it works.
#pragma once
#include <stddef.h>
#include <stdint.h>

namespace MihawkRobot {

class Unpack {
 public:
  ~Unpack() { end(); }
  bool begin();  // false: no memory
  // `put` gets the unpacked bytes. False: the data is broken, or `put` said false.
  bool add(const uint8_t *data, size_t length, bool (*put)(void *me, const uint8_t *data, size_t length), void *me);
  bool finished() const { return complete; }
  void end();

 private:
  void *worker = nullptr;
  uint8_t *window = nullptr;
  size_t at = 0;
  bool complete = false;
};

}  // namespace MihawkRobot
