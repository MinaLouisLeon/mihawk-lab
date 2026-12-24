// One JSON message (or a small JSON file), cut into tokens. Only for this library's own files.
#pragma once
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define JSMN_STATIC
#include <jsmn.h>  // comes with the ESP32 tools

namespace MihawkRobot {

struct Message {
  const char *text;
  jsmntok_t *tokens;
  int count;

  int next(int i) const {  // the token after this one and everything inside it
    const int end = tokens[i].end;
    do i++;
    while (i < count && tokens[i].start < end);
    return i;
  }
  bool is(int i, const char *words) const {
    const int n = tokens[i].end - tokens[i].start;
    return tokens[i].type == JSMN_STRING && static_cast<int>(strlen(words)) == n && !strncmp(text + tokens[i].start, words, n);
  }
  int find(const char *key, int object = 0) const {
    if (tokens[object].type != JSMN_OBJECT) return -1;
    int i = object + 1;
    for (int pair = 0; pair < tokens[object].size && i + 1 < count; pair++) {
      if (is(i, key)) return i + 1;
      i = next(i + 1);
    }
    return -1;
  }
  bool number(int i, float &v) const {
    if (i < 0 || tokens[i].type != JSMN_PRIMITIVE) return false;
    char *end;
    v = strtof(text + tokens[i].start, &end);
    return end == text + tokens[i].end && isfinite(v);
  }
  bool number(const char *key, float &v) const { return number(find(key), v); }
  // An optional whole number between two limits.
  bool whole(const char *key, int low, int high, int &v, int object = 0) const {
    const int i = find(key, object);
    float f;
    if (i < 0) return true;
    if (!number(i, f) || f < low || f > high) return false;
    v = static_cast<int>(lroundf(f));
    return true;
  }
  bool needed(const char *key, int low, int high, int &v, int object = 0) const {
    return find(key, object) >= 0 && whole(key, low, high, v, object);
  }
  // An optional yes or no; anything but true is no.
  bool yes(const char *key) const {
    const int i = find(key);
    return i >= 0 && tokens[i].type == JSMN_PRIMITIVE && text[tokens[i].start] == 't';
  }
  // Copies a string; letters that are written as \uXXXX become UTF-8.
  void words(int i, char *to, size_t size) const {
    size_t n = 0;
    if (i >= 0 && tokens[i].type == JSMN_STRING) {
      for (int at = tokens[i].start; at < tokens[i].end; at++) {
        char out[4] = {text[at]};
        size_t bytes = 1;
        if (text[at] == '\\') {
          const char c = text[++at];
          if (c == 'u') {
            char hex[5] = {};
            memcpy(hex, text + at + 1, 4);
            at += 4;
            const unsigned u = strtoul(hex, nullptr, 16);
            if (u < 0x20 || (u >= 0xD800 && u < 0xE000)) continue;  // no emoji on the hub
            if (u < 0x80) out[0] = u;
            else if (u < 0x800) out[0] = 0xC0 | u >> 6, out[1] = 0x80 | (u & 63), bytes = 2;
            else out[0] = 0xE0 | u >> 12, out[1] = 0x80 | (u >> 6 & 63), out[2] = 0x80 | (u & 63), bytes = 3;
          } else if (c == 'n' || c == 't' || c == 'r' || c == 'b' || c == 'f') out[0] = ' ';
          else out[0] = c;
        }
        // Never half a letter at the end.
        if (n + bytes >= size) break;
        if ((text[at] & 0xC0) == 0xC0 && bytes == 1) {
          const size_t whole = (text[at] & 0xE0) == 0xC0 ? 2 : (text[at] & 0xF0) == 0xE0 ? 3 : 4;
          if (n + whole >= size) break;
        }
        memcpy(to + n, out, bytes);
        n += bytes;
      }
    }
    to[n] = 0;
  }
};

}  // namespace MihawkRobot
