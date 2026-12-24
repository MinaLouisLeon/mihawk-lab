// The app's messages about slots, files and the card, waiting for their turn
// (docs/protocol/app-to-hub.md). Live puts them in; the task that owns the card takes them out.
#pragma once
#include <stdint.h>

namespace MihawkRobot {

struct Message;

enum class FileDo : uint8_t {
  SLOT_LIST, SLOT_RUN, FILE_LIST, FILE_READ, FILE_WRITE, FILE_FINISH, FILE_DELETE, FILE_RENAME, CARD_INFO, CARD_FORMAT, SETTINGS_GET, SETTINGS_SET,
  NOTHING
};

struct FileJob {
  static const int PATH = 121, PIECE = 1024;
  FileDo what;
  int id;
  char path[PATH], to[PATH];  // `to` is the language for SETTINGS_SET
  uint32_t from, size, check;
  bool hasSize, packed, restore, confirm;
  uint8_t slot;
  uint16_t length;
  uint8_t data[PIECE];
  uint32_t epoch;
};

class FileJobs {
 public:
  static FileDo which(const Message &m, int word);
  const char *add(FileDo what, const Message &m, int id);  // an error word, or nullptr
  const FileJob *first() const { return count ? &waiting[at] : nullptr; }
  void done();
  void forget() { epoch++; }  // the app is gone: nothing that waits counts any more
  bool current(const FileJob &job) const { return job.epoch == epoch; }
  uint32_t now() const { return epoch; }

 private:
  static const int MOST = 2;
  FileJob waiting[MOST];
  volatile int at = 0, count = 0;
  volatile uint32_t epoch = 0;
};

bool goodPath(const char *path);  // a whole path that is safe to use on the card

// Text made safe for inside JSON quotes; what doesn't fit is left out.
struct Written {
  explicit Written(const char *words);
  char text[200];
};

}  // namespace MihawkRobot
