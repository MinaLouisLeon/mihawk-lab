#include "Files.h"
#include <stdarg.h>
#include <stdio.h>
#include "Message.h"

namespace MihawkRobot {

static const char PART[] = "/system/save.part", TO[] = "/system/save.to", SETTINGS[] = "/system/settings.json";
static const size_t LIST_UNTIL = 1300;  // then the app asks for the rest; room for one more long name

static bool same(const char *a, const char *b, size_t n) {  // the card doesn't tell big and small letters apart
  for (size_t i = 0; i < n; i++) {
    const char x = a[i] >= 'A' && a[i] <= 'Z' ? a[i] + 32 : a[i];
    if (x != b[i]) return false;
  }
  return true;
}

static bool isSystem(const char *path) { return same(path, "/system", 7) && (path[7] == '/' || !path[7]); }
static bool isRoot(const char *path) { return !path[1] || (same(path, "/slots", 6) && !path[6]); }

// "/slots/03-line-follower/program.bin" -> the length of the folder's name, or 0
static int slotFolder(const char *path) {
  if (!same(path, "/slots/", 7)) return 0;
  const char *end = strchr(path + 7, '/');
  return end ? static_cast<int>(end - path - 7) : 0;
}
static bool isProgram(const char *path) {
  const int n = slotFolder(path);
  return n && same(path + 7 + n, "/program.bin", 13);
}
static int slotNumber(const char *folder) {
  return folder[0] >= '0' && folder[0] <= '9' && folder[1] >= '0' && folder[1] <= '9' && folder[2] == '-' ? (folder[0] - '0') * 10 + folder[1] - '0' : 0;
}

static uint32_t crc32(uint32_t crc, const uint8_t *data, size_t length) {
  static const uint32_t HALF[16] = {0x00000000, 0x1DB71064, 0x3B6E20C8, 0x26D930AC, 0x76DC4190, 0x6B6B51F4, 0x4DB26158, 0x5005713C,
                                    0xEDB88320, 0xF00F9344, 0xD6D6A3E8, 0xCB61B38C, 0x9B64C2B0, 0x86D3D2D4, 0xA00AE278, 0xBDBDF21C};
  while (length--) {
    crc ^= *data++;
    crc = crc >> 4 ^ HALF[crc & 15];
    crc = crc >> 4 ^ HALF[crc & 15];
  }
  return crc;
}

void Files::add(const char *format, ...) {
  va_list values;
  va_start(values, format);
  const int n = vsnprintf(answer + length, sizeof(answer) - length, format, values);
  va_end(values);
  if (n > 0) length += n;
  if (length >= sizeof(answer)) length = sizeof(answer) - 1;
}

const char *Files::run(const FileJob &j) {
  length = 0;
  add("{\"id\":%d,\"ok\":true", j.id);
  const char *error = doIt(j);
  if (error) {
    length = 0;
    add("{\"id\":%d,\"ok\":false,\"error\":\"%s\"", j.id, error);
  }
  add("}");
  return answer;
}

const char *Files::doIt(const FileJob &j) {
  const Disk::State card = disk.state();
  if (j.what == FileDo::CARD_FORMAT) {
    if (!j.confirm) return "bad-value";
    if (card == Disk::NO_CARD) return "no-card";
    cancel();
    cardChanged = true;
    if (!disk.format()) return "failed";
    return disk.makeFolder("/system") && disk.makeFolder("/slots") ? nullptr : "failed";
  }
  if (card != Disk::READY) {
    cancel();
    return card == Disk::NO_CARD ? "no-card" : "bad-card";
  }

  Disk::Entry e;
  switch (j.what) {
    case FileDo::CARD_INFO: {
      uint32_t size, left;
      disk.space(size, left);
      add(",\"sizeKB\":%lu,\"freeKB\":%lu", static_cast<unsigned long>(size), static_cast<unsigned long>(left));
      return nullptr;
    }
    case FileDo::SETTINGS_GET: return tellSettings(), nullptr;
    case FileDo::SLOT_LIST: return listSlots(j.from);
    case FileDo::FILE_LIST: return listFiles(j);
    case FileDo::FILE_READ: return read(j);
    case FileDo::FILE_WRITE: return write(j);
    case FileDo::FILE_FINISH: return finish(j);
    default: break;
  }
  if (active) return "busy";  // the rest would get in the way of the file that is coming in
  if (j.what == FileDo::SETTINGS_SET) return setLanguage(j.to);
  if (j.what == FileDo::SLOT_RUN) {
    if (!findSlot(j.slot)) return "not-found";
    mustStart = true;
    return nullptr;
  }
  if (isSystem(j.path) || isRoot(j.path)) return "protected";
  if (!disk.find(j.path, e)) return "not-found";
  if (j.what == FileDo::FILE_DELETE) {
    cardChanged = true;
    char path[FileJob::PATH];
    strcpy(path, j.path);
    return removeAll(path) ? nullptr : "failed";
  }
  // FILE_RENAME
  if (isSystem(j.to) || isRoot(j.to)) return "protected";
  const size_t n = strlen(j.path);
  if (e.folder && !strncmp(j.path, j.to, n) && j.to[n] == '/') return "bad-value";  // a folder into itself
  if (disk.find(j.to, e)) return "bad-value";
  cardChanged = true;
  return makeFolders(j.to) && disk.rename(j.path, j.to) ? nullptr : "failed";
}

// ---- Looking ----

const char *Files::listFiles(const FileJob &j) {
  if (!disk.open(j.path)) return "not-found";
  add(",\"files\":[");
  Disk::Entry e;
  bool comma = false;
  for (uint32_t i = 0; disk.next(e); i++) {
    if (i < j.from) continue;
    if (length > LIST_UNTIL) {
      add("],\"next\":%lu", static_cast<unsigned long>(i));
      disk.close();
      return nullptr;
    }
    add(comma ? ",{\"name\":\"%s\"" : "{\"name\":\"%s\"", Written(e.name).text);
    if (e.folder) add(",\"folder\":true}");
    else add(",\"size\":%lu}", static_cast<unsigned long>(e.size));
    comma = true;
  }
  disk.close();
  add("]");
  return nullptr;
}

const char *Files::pages(uint32_t from) {
  length = 0;
  add("{\"ok\":true");
  if (disk.state() != Disk::READY) add(",\"slots\":[]");
  else listSlots(from, true);
  add("}");
  return answer;
}

const char *Files::listSlots(uint32_t from, bool onlyPages) {
  add(",\"slots\":[");
  if (!disk.open("/slots")) return add("]"), nullptr;  // a new card
  Disk::Entry e;
  bool comma = false;
  for (uint32_t i = 0; disk.next(e); i++) {
    if (i < from || !e.folder || !slotNumber(e.name)) continue;
    if (length > LIST_UNTIL) {
      add("],\"next\":%lu", static_cast<unsigned long>(i));
      disk.close();
      return nullptr;
    }
    if (onlyPages) {
      char page[FileJob::PATH + 24];
      Disk::Entry file;
      snprintf(page, sizeof(page), "/slots/%s/web/index.html", e.name);
      if (!disk.find(page, file) && !disk.find(strcat(page, ".gz"), file)) continue;
    }
    char project[65];
    char title[sizeof(name)], picture[sizeof(icon)];
    strcpy(title, name), strcpy(picture, icon);  // these two may be on the screen right now
    readInfo(e.name, project, sizeof(project));
    add(comma ? ",{\"slot\":%d,\"folder\":\"%s\"" : "{\"slot\":%d,\"folder\":\"%s\"", slotNumber(e.name), Written(e.name).text);
    add(",\"name\":\"%s\"", Written(name).text);
    add(",\"icon\":\"%s\"", Written(icon).text);
    add(",\"project\":\"%s\"}", Written(project).text);
    strcpy(name, title), strcpy(icon, picture);
    comma = true;
  }
  disk.close();
  add("]");
  return nullptr;
}

// Reads /slots/<folder>/info.json into `name` and `icon`. Without it, the name is the folder's.
void Files::readInfo(const char *slot, char *project, size_t size) {
  char path[FileJob::PATH + 24];
  static char text[1025];
  jsmntok_t tokens[48];
  snprintf(name, sizeof(name), "%s", slot);
  icon[0] = 0;
  if (project) project[0] = 0;
  snprintf(path, sizeof(path), "/slots/%s/info.json", slot);
  const int n = disk.read(path, 0, reinterpret_cast<uint8_t *>(text), sizeof(text) - 1);
  if (n < 1) return;
  text[n] = 0;
  jsmn_parser parser;
  jsmn_init(&parser);
  const int count = jsmn_parse(&parser, text, n, tokens, 48);
  if (count < 1 || tokens[0].type != JSMN_OBJECT) return;
  const Message m = {text, tokens, count};
  char words[sizeof(name)];
  m.words(m.find("name"), words, sizeof(words));
  if (*words) strcpy(name, words);
  m.words(m.find("icon"), icon, sizeof(icon));
  if (project) m.words(m.find("project"), project, size);
}

bool Files::findSlot(int slot) {
  if (!disk.open("/slots")) return false;
  Disk::Entry e, program;
  bool found = false;
  while (!found && disk.next(e)) found = e.folder && slotNumber(e.name) == slot;
  disk.close();
  if (!found) return false;
  char path[FileJob::PATH + 24];
  snprintf(path, sizeof(path), "/slots/%s/program.bin", e.name);
  if (!disk.find(path, program) || program.folder) return false;
  strcpy(folder, e.name);
  return true;
}

const char *Files::read(const FileJob &j) {
  static const char LETTERS[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  Disk::Entry e;
  if (!disk.find(j.path, e) || e.folder) return "not-found";
  static uint8_t piece[FileJob::PIECE];
  const int n = j.from < e.size ? disk.read(j.path, j.from, piece, sizeof(piece)) : 0;
  if (n < 0) return "failed";
  add(",\"size\":%lu,\"data\":\"", static_cast<unsigned long>(e.size));
  for (int i = 0; i < n; i += 3) {
    const uint32_t bits = piece[i] << 16 | (i + 1 < n ? piece[i + 1] : 0) << 8 | (i + 2 < n ? piece[i + 2] : 0);
    answer[length++] = LETTERS[bits >> 18];
    answer[length++] = LETTERS[bits >> 12 & 63];
    answer[length++] = i + 1 < n ? LETTERS[bits >> 6 & 63] : '=';
    answer[length++] = i + 2 < n ? LETTERS[bits & 63] : '=';
  }
  add("\"");
  return nullptr;
}

// The same file as Mihawk::readWords() reads. Without it, the hub speaks English.
void Files::tellSettings() {
  char text[257], language[12] = "";
  jsmntok_t tokens[16];
  const int n = disk.read(SETTINGS, 0, reinterpret_cast<uint8_t *>(text), sizeof(text) - 1);
  if (n > 0) {
    text[n] = 0;
    jsmn_parser parser;
    jsmn_init(&parser);
    const int count = jsmn_parse(&parser, text, n, tokens, 16);
    if (count > 0 && tokens[0].type == JSMN_OBJECT) {
      const Message m = {text, tokens, count};
      m.words(m.find("language"), language, sizeof(language));
    }
  }
  add(",\"language\":\"%s\"", *language ? Written(language).text : "en");
}

// ---- Saving ----

const char *Files::setLanguage(const char *language) {
  char text[40];
  Disk::Entry e;
  snprintf(text, sizeof(text), "/system/lang/%s.json", language);
  if (strcmp(language, "en") && (!disk.find(text, e) || e.folder)) return "not-found";  // English is built in
  const int n = snprintf(text, sizeof(text), "{\"language\":\"%s\"}", language);
  if (!makeFolders(PART) || !disk.create(PART)) return "failed";
  const bool good = disk.write(reinterpret_cast<uint8_t *>(text), n);
  if (!disk.finish() || !good) {
    disk.remove(PART);
    return "failed";
  }
  if (!replace(SETTINGS)) return "failed";
  cardChanged = true;  // the hub reads its words again
  return nullptr;
}

bool Files::makeFolders(const char *path) {
  char part[FileJob::PATH];
  Disk::Entry e;
  for (const char *c = strchr(path + 1, '/'); c; c = strchr(c + 1, '/')) {
    snprintf(part, sizeof(part), "%.*s", static_cast<int>(c - path), path);
    if (disk.find(part, e) ? !e.folder : !disk.makeFolder(part)) return false;
  }
  return true;
}

bool Files::put(const uint8_t *data, size_t n) {
  if (n > total - done || !disk.write(data, n)) return false;
  crc = crc32(crc, data, n);
  done += static_cast<uint32_t>(n);
  return true;
}

const char *Files::write(const FileJob &j) {
  if (!j.from) {
    cancel();
    cancelled = false;
    if ((isSystem(j.path) && !j.restore) || !j.path[1]) return "protected";
    if (same(j.path, PART, sizeof(PART)) || same(j.path, TO, sizeof(TO))) return "protected";
    Disk::Entry e;
    if (disk.find(j.path, e) && e.folder) return "bad-value";
    uint32_t size, left;
    disk.space(size, left);
    if (j.size / 1024 + 1 > left) return "card-full";
    if (!makeFolders(PART) || !makeFolders(j.path)) return "failed";
    if (j.packed && !unpack.begin()) return "failed";
    if (!disk.create(PART)) {
      unpack.end();
      return "failed";
    }
    strcpy(target, j.path);
    const int n = slotFolder(target);
    char slot[FileJob::PATH];
    snprintf(slot, sizeof(slot), "%.*s", n, target + 7);
    if (isProgram(target)) readInfo(slot, nullptr, 0);
    else {
      snprintf(name, sizeof(name), "%s", strrchr(target, '/') + 1);
      icon[0] = 0;
    }
    active = true;
    packed = j.packed;
    received = done = 0;
    total = j.size;
    crc = 0xFFFFFFFF;
  } else {
    if (!active && cancelled) return "cancelled";
    if (!active || j.from != received || strcmp(j.path, target)) return "bad-value";
  }
  const auto sink = [](void *me, const uint8_t *data, size_t n) { return static_cast<Files *>(me)->put(data, n); };
  if (packed ? !unpack.add(j.data, j.length, sink, this) : !put(j.data, j.length)) {
    uint32_t size, left;
    cancel();
    if (disk.state() != Disk::READY) return "no-card";
    disk.space(size, left);
    return left < 64 ? "card-full" : "failed";
  }
  received += j.length;
  return nullptr;
}

const char *Files::finish(const FileJob &j) {
  if (!active && cancelled) return "cancelled";
  if (!active || strcmp(j.path, target)) return "bad-value";
  const bool right = done == total && j.size == total && j.check == (crc ^ 0xFFFFFFFF) && (!packed || unpack.finished());
  if (!right || !disk.finish()) {
    cancel();
    return "failed";
  }
  unpack.end();
  active = false;
  if (!replace(target)) return "failed";
  cardChanged = true;
  if (isProgram(target)) {
    snprintf(folder, sizeof(folder), "%.*s", slotFolder(target), target + 7);
    newProgram = true;
  }
  return nullptr;
}

// PART is complete. From here on the new file wins, also when the power goes.
bool Files::replace(const char *to) {
  Disk::Entry e;
  char line[FileJob::PATH + 1];
  const int n = snprintf(line, sizeof(line), "%s\n", to);
  bool good = disk.create(TO) && disk.write(reinterpret_cast<uint8_t *>(line), n);
  good = disk.finish() && good;  // always: an open file can't be removed
  if (!good) {
    disk.remove(TO);
    disk.remove(PART);
    return false;
  }
  if (disk.find(to, e) && !disk.remove(to)) {
    disk.remove(TO);
    disk.remove(PART);
    return false;
  }
  if (!disk.rename(PART, to)) return false;  // recover() tries again
  disk.remove(TO);
  return true;
}

void Files::recover() {
  Disk::Entry e;
  char line[FileJob::PATH + 1];
  if (disk.find(TO, e)) {
    const int n = disk.read(TO, 0, reinterpret_cast<uint8_t *>(line), sizeof(line) - 1);
    if (n > 1 && line[n - 1] == '\n' && disk.find(PART, e)) {
      line[n - 1] = 0;
      if (disk.find(line, e)) disk.remove(line);
      if (!disk.rename(PART, line)) return;
    }
    disk.remove(TO);
  }
  if (disk.find(PART, e)) disk.remove(PART);
}

void Files::cancel(bool byLearner) {
  if (!active) return;
  active = false;
  cancelled = byLearner;
  unpack.end();
  disk.finish();
  disk.remove(PART);
}

// Uses `path` as its own work space.
bool Files::removeAll(char *path) {
  Disk::Entry e;
  if (!disk.find(path, e)) return false;
  const size_t n = strlen(path);
  while (e.folder) {
    if (!disk.open(path)) return false;
    const bool more = disk.next(e);
    disk.close();
    if (!more) break;
    if (n + 1 + strlen(e.name) >= FileJob::PATH) return false;
    path[n] = '/';
    strcpy(path + n + 1, e.name);
    const bool gone = removeAll(path);
    path[n] = 0;
    if (!gone) return false;
    e.folder = true;
  }
  return disk.remove(path);
}

}  // namespace MihawkRobot
