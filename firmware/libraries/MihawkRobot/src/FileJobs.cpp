#include "FileJobs.h"
#include "Message.h"

namespace MihawkRobot {

static const char *const NAMES[] = {"slot.list", "slot.run", "file.list", "file.read", "file.write", "file.finish", "file.delete", "file.rename", "card.info", "card.format", "settings.get", "settings.set"};

FileDo FileJobs::which(const Message &m, int word) {
  int i = 0;
  while (i < static_cast<int>(FileDo::NOTHING) && !m.is(word, NAMES[i])) i++;
  return static_cast<FileDo>(i);
}

static bool wholeNumber(const Message &m, const char *key, uint32_t &v, bool *there = nullptr) {
  const int i = m.find(key);
  if (there) *there = i >= 0;
  if (i < 0) return true;
  // Not as a float: that is exact only up to 16 million.
  const char *c = m.text + m.tokens[i].start, *end = m.text + m.tokens[i].end;
  if (m.tokens[i].type != JSMN_PRIMITIVE || end - c > 9) return false;
  for (v = 0; c < end; c++) {
    if (*c < '0' || *c > '9') return false;
    v = v * 10 + (*c - '0');
  }
  return true;
}

bool goodPath(const char *to) {
  if (*to != '/') return false;
  if (!to[1]) return true;  // the whole card
  for (const char *c = to; *c; c++) {
    if (static_cast<uint8_t>(*c) < 0x20 || strchr("\\:*?\"<>|~", *c)) return false;  // "~" is in the card's own short names
    if ((*c == '/' || *c == '.' || *c == ' ') && (c[1] == '/' || !c[1])) return false;  // empty names, "..", and ends the card would drop
  }
  return true;
}

static bool path(const Message &m, const char *key, char *to) {
  const int i = m.find(key);
  if (i < 0 || m.tokens[i].type != JSMN_STRING || m.tokens[i].end - m.tokens[i].start >= FileJob::PATH) return false;
  m.words(i, to, FileJob::PATH);
  return goodPath(to);
}

// "en" or "pt-br": it becomes the name of a file.
static bool language(const Message &m, char *to) {
  const int i = m.find("language");
  if (i < 0 || m.tokens[i].type != JSMN_STRING || m.tokens[i].end - m.tokens[i].start > 8) return false;
  m.words(i, to, FileJob::PATH);
  for (const char *c = to; *c; c++)
    if ((*c < 'a' || *c > 'z') && (*c != '-' || c == to || !c[1])) return false;
  return strlen(to) >= 2;
}

static int unpack64(const char *c, const char *end, uint8_t *to) {
  if ((end - c) % 4) return -1;
  int n = 0;
  for (; c < end; c += 4) {
    uint32_t bits = 0;
    int empty = 0;
    for (int i = 0; i < 4; i++) {
      const char l = c[i];
      int v = l >= 'A' && l <= 'Z' ? l - 'A' : l >= 'a' && l <= 'z' ? l - 'a' + 26 : l >= '0' && l <= '9' ? l - '0' + 52 : l == '+' ? 62 : l == '/' ? 63 : -1;
      if (l == '=' && i >= 2 && c + 4 == end) empty++, v = 0;
      else if (v < 0 || empty) return -1;
      bits = bits << 6 | v;
    }
    if (n + 3 - empty > FileJob::PIECE) return -1;
    for (int i = 0; i < 3 - empty; i++) to[n++] = static_cast<uint8_t>(bits >> (16 - i * 8));
  }
  return n;
}

const char *FileJobs::add(FileDo what, const Message &m, int id) {
  if (count == MOST) return "busy";
  FileJob &j = waiting[(at + count) % MOST];
  j.what = what;
  j.id = id;
  j.epoch = epoch;
  j.from = j.size = j.check = 0;
  j.length = 0;
  j.path[0] = j.to[0] = 0;
  j.packed = m.yes("packed");
  j.restore = m.yes("restore");
  j.confirm = m.yes("confirm");
  if (!wholeNumber(m, "from", j.from) || !wholeNumber(m, "size", j.size, &j.hasSize)) return "bad-value";
  if (what >= FileDo::FILE_LIST && what <= FileDo::FILE_RENAME && !path(m, "path", j.path)) return "bad-value";
  if (what == FileDo::FILE_RENAME && !path(m, "to", j.to)) return "bad-value";
  if (what == FileDo::SETTINGS_SET && !language(m, j.to)) return "bad-value";
  if (what == FileDo::SLOT_RUN) {
    int slot = 0;
    if (!m.needed("slot", 1, 99, slot)) return "bad-value";
    j.slot = static_cast<uint8_t>(slot);
  }
  if (what == FileDo::FILE_WRITE) {
    const int i = m.find("data");
    const int n = i < 0 || m.tokens[i].type != JSMN_STRING ? -1 : unpack64(m.text + m.tokens[i].start, m.text + m.tokens[i].end, j.data);
    if (n < 0 || (!j.from && !j.hasSize)) return "bad-value";
    j.length = static_cast<uint16_t>(n);
  }
  if (what == FileDo::FILE_FINISH) {
    char hex[10], *end;
    m.words(m.find("check"), hex, sizeof(hex));
    j.check = strtoul(hex, &end, 16);
    if (strlen(hex) != 8 || *end || !j.hasSize) return "bad-value";
  }
  count = count + 1;
  return nullptr;
}

void FileJobs::done() {
  at = (at + 1) % MOST;
  count = count - 1;
}

Written::Written(const char *words) {
  size_t n = 0;
  for (; *words && n < sizeof(text) - 7; words++) {
    const uint8_t c = static_cast<uint8_t>(*words);
    if (c < 0x20) continue;
    if (c == '"' || c == '\\') text[n++] = '\\';
    text[n++] = static_cast<char>(c);
  }
  if (*words)  // cut off: never half a letter
    while (n && (text[n - 1] & 0xC0) == 0x80) n--;
  if (*words && n && (text[n - 1] & 0x80)) n--;
  text[n] = 0;
}

}  // namespace MihawkRobot
