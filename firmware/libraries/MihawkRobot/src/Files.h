// What the app may do with the card: slots, files, and safe saving
// (docs/protocol/app-to-hub.md, D-014 stack 9, D-028 points 40-47).
//
// A new file is written to one fixed place, /system/save.part. Only when it is complete and right
// does it take the place of the old file. /system/save.to holds the path during that last step, so
// recover() can finish the step, or clean up, after the power was lost at any moment.
#pragma once
#include <stddef.h>
#include <stdint.h>
#include "FileJobs.h"
#include "Unpack.h"

namespace MihawkRobot {

// The card. The hub's version is card_files.cpp; the tests use a folder on the computer.
class Disk {
 public:
  struct Entry {
    char name[FileJob::PATH];
    uint32_t size;
    bool folder;
  };
  enum State : uint8_t { NO_CARD, BAD_CARD, READY };
  virtual State state() = 0;
  virtual bool find(const char *path, Entry &e) = 0;  // `name` isn't needed
  virtual bool open(const char *folder) = 0;          // to list what is in it, one folder at a time
  virtual bool next(Entry &e) = 0;
  virtual void close() = 0;
  virtual int read(const char *path, uint32_t from, uint8_t *data, int length) = 0;  // -1: it didn't work
  virtual bool create(const char *path) = 0;  // the one file that is being written
  virtual bool write(const uint8_t *data, size_t length) = 0;
  virtual bool finish() = 0;  // everything is on the card now
  virtual bool makeFolder(const char *path) = 0;
  virtual bool remove(const char *path) = 0;  // a file or an empty folder
  virtual bool rename(const char *from, const char *to) = 0;
  virtual void space(uint32_t &sizeKB, uint32_t &freeKB) = 0;
  virtual bool format() = 0;
};

class Files {
 public:
  explicit Files(Disk &disk) : disk(disk) {}
  const char *run(const FileJob &job);  // the answer, as JSON; valid until the next call
  const char *pages(uint32_t from);     // like slot.list, but only the programs with a web page
  void cancel(bool byLearner = false);  // drops an unfinished file; the old one stays
  void recover();                       // when a card was put in, before it is read

  // For the screen. nullptr: nothing is being saved, or something too small to show.
  const char *saving() const { return active && total >= SHOWN_FROM ? name : nullptr; }
  const char *savingIcon() const { return icon; }
  int percent() const { return total ? static_cast<int>(done * 100ULL / total) : 0; }

  // What the hub does next; each one is told once.
  bool changed() { return take(cardChanged); }        // read the card again
  const char *saved() { return take(newProgram) ? folder : nullptr; }  // the slot folder with a new program
  const char *start() { return take(mustStart) ? folder : nullptr; }   // the app asks to start it

 private:
  static const uint32_t SHOWN_FROM = 4096;
  static bool take(bool &flag) {
    const bool was = flag;
    flag = false;
    return was;
  }
  const char *doIt(const FileJob &j);
  const char *write(const FileJob &j);
  const char *finish(const FileJob &j);
  const char *listSlots(uint32_t from, bool onlyPages = false);
  const char *listFiles(const FileJob &j);
  const char *read(const FileJob &j);
  void tellSettings();
  const char *setLanguage(const char *language);
  bool findSlot(int slot);
  void readInfo(const char *slotFolder, char *project, size_t size);
  bool makeFolders(const char *path);
  bool removeAll(char *path);
  bool replace(const char *to);
  bool put(const uint8_t *data, size_t length);
  void add(const char *format, ...);

  Disk &disk;
  Unpack unpack;
  char answer[1900];
  size_t length = 0;

  bool active = false, packed = false, cancelled = false;
  char target[FileJob::PATH] = "";
  uint32_t received = 0, done = 0, total = 0, crc = 0;
  char name[100] = "", icon[16] = "";
  char folder[FileJob::PATH] = "";
  bool cardChanged = false, newProgram = false, mustStart = false;
};

}  // namespace MihawkRobot
