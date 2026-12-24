#include "Pages.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "FileJobs.h"

namespace MihawkRobot {

bool pageFile(const char *address, char *path, size_t size) {
  if (strncmp(address, "/p/", 3)) return false;
  size_t n = static_cast<size_t>(snprintf(path, size, "/slots/"));
  bool inside = false;  // past the folder's name
  for (const char *c = address + 3; *c && *c != '?' && *c != '#'; c++) {
    char letter = *c;
    if (letter == '%') {
      if (!strchr("0123456789abcdefABCDEF", c[1]) || !c[1] || !strchr("0123456789abcdefABCDEF", c[2]) || !c[2]) return false;
      const char hex[3] = {c[1], c[2], 0};
      letter = static_cast<char>(strtoul(hex, nullptr, 16));
      if (!letter || letter == '/') return false;
      c += 2;
    }
    if (n + 6 >= size) return false;
    path[n++] = letter;
    if (letter == '/' && !inside) {
      inside = true;
      memcpy(path + n, "web/", 4);
      n += 4;
    }
  }
  if (!inside) return false;
  path[n] = 0;
  if (path[n - 1] == '/') {
    if (n + sizeof("index.html") > size) return false;
    strcpy(path + n, "index.html");
  }
  return goodPath(path);
}

const char *pageType(const char *path) {
  static const char *const TYPES[][2] = {
    {".html", "text/html; charset=utf-8"}, {".css", "text/css; charset=utf-8"}, {".js", "text/javascript; charset=utf-8"},
    {".json", "application/json"}, {".svg", "image/svg+xml"}, {".png", "image/png"}, {".jpg", "image/jpeg"},
    {".gif", "image/gif"}, {".webp", "image/webp"}, {".ico", "image/x-icon"}, {".woff2", "font/woff2"}, {".mp3", "audio/mpeg"},
  };
  const char *end = strrchr(path, '.');
  for (const auto &t : TYPES)
    if (end && !strcmp(end, t[0])) return t[1];
  return "application/octet-stream";
}

}  // namespace MihawkRobot
