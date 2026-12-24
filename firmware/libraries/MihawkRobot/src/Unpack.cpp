#include "Unpack.h"
#include <stdlib.h>
#ifdef ESP_PLATFORM
#include <miniz.h>
#else  // the tests on a computer: the same unpacker, as it comes with LovyanGFX
#define MINIZ_NO_STDIO
#define MINIZ_NO_TIME
#define MINIZ_NO_ARCHIVE_APIS
#include <lgfx/utility/lgfx_miniz.h>
#define tinfl_decompressor lgfx_tinfl_decompressor
#define tinfl_decompress lgfx_tinfl_decompress
#define tinfl_init lgfx_tinfl_init
#define tinfl_status lgfx_tinfl_status
#endif

namespace MihawkRobot {

bool Unpack::begin() {
  end();
  worker = malloc(sizeof(tinfl_decompressor));
  window = static_cast<uint8_t *>(malloc(TINFL_LZ_DICT_SIZE));
  if (!worker || !window) {
    end();
    return false;
  }
  tinfl_init(static_cast<tinfl_decompressor *>(worker));
  at = 0;
  complete = false;
  return true;
}

bool Unpack::add(const uint8_t *data, size_t length, bool (*put)(void *, const uint8_t *, size_t), void *me) {
  if (!worker) return false;
  tinfl_status s = TINFL_STATUS_NEEDS_MORE_INPUT;
  while (length || s == TINFL_STATUS_HAS_MORE_OUTPUT) {  // a full window: there can be more without new data
    if (complete) return false;  // more than the file
    size_t in = length, out = TINFL_LZ_DICT_SIZE - at;
    s = tinfl_decompress(static_cast<tinfl_decompressor *>(worker), data, &in, window, window + at, &out,
        TINFL_FLAG_PARSE_ZLIB_HEADER | TINFL_FLAG_HAS_MORE_INPUT);
    if (s < TINFL_STATUS_DONE || (out && !put(me, window + at, out))) return false;
    data += in;
    length -= in;
    at = (at + out) % TINFL_LZ_DICT_SIZE;
    complete = s == TINFL_STATUS_DONE;
  }
  return true;
}

void Unpack::end() {
  free(worker);
  free(window);
  worker = nullptr;
  window = nullptr;
}

}  // namespace MihawkRobot
