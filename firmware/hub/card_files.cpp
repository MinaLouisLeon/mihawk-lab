#include "card_files.h"
#include <Arduino.h>
#include <MihawkRobot.h>
#include <SD.h>
#include "card.h"
#include "live_mode.h"

using namespace MihawkRobot;

class SdDisk : public Disk {
  File folder, reading, writing;
  String readingPath;

  static void fill(File &f, Entry &e) {
    strlcpy(e.name, f.name(), sizeof(e.name));
    e.size = f.size();
    e.folder = f.isDirectory();
  }

 public:
  void letGo() {  // before the card changes under it
    reading.close();
    readingPath = String();
    folder.close();
    writing.close();
  }
  State state() override { return card.in() ? READY : card.bad() ? BAD_CARD : NO_CARD; }
  bool find(const char *path, Entry &e) override {
    if (!SD.exists(path)) return false;
    File f = SD.open(path);
    if (!f) return false;
    fill(f, e);
    return true;
  }
  bool open(const char *path) override {
    if (!SD.exists(path)) return false;
    folder = SD.open(path);
    return folder && folder.isDirectory();
  }
  bool next(Entry &e) override {
    File f = folder.openNextFile();
    if (!f) return false;
    fill(f, e);
    return true;
  }
  void close() override { folder.close(); }
  int read(const char *path, uint32_t from, uint8_t *data, int length) override {
    if (readingPath != path) {  // the app reads a file in many pieces: keep it open
      reading = SD.exists(path) ? SD.open(path) : File();
      readingPath = path;
    }
    if (!reading || reading.isDirectory()) return -1;
    if (reading.position() != from && !reading.seek(from)) return -1;
    return static_cast<int>(reading.read(data, length));
  }
  bool create(const char *path) override {
    letGo();
    writing = SD.open(path, FILE_WRITE);
    return static_cast<bool>(writing);
  }
  bool write(const uint8_t *data, size_t length) override { return writing.write(data, length) == length; }
  bool finish() override {
    writing.flush();
    const bool good = writing && !writing.getWriteError();
    writing.close();
    return good;
  }
  bool makeFolder(const char *path) override { return SD.mkdir(path); }
  bool remove(const char *path) override {
    reading.close();
    readingPath = String();
    File f = SD.open(path);
    const bool isFolder = f && f.isDirectory();
    f.close();
    return isFolder ? SD.rmdir(path) : SD.remove(path);
  }
  bool rename(const char *from, const char *to) override {
    reading.close();
    readingPath = String();
    return SD.rename(from, to);
  }
  void space(uint32_t &sizeKB, uint32_t &freeKB) override {
    const uint64_t all = SD.totalBytes(), used = SD.usedBytes();
    sizeKB = all / 1024;
    freeKB = all > used ? (all - used) / 1024 : 0;
  }
  bool format() override {
    letGo();
    return card.format();
  }
};

static SdDisk disk;
static Files files(disk);

FilesDid filesLoop() {
  static uint32_t app = 0;
  if (const uint32_t now = liveFileApp(); now != app) {  // the app has gone
    app = now;
    files.cancel();
  }
  if (const FileJob *job = liveFileJob()) liveFileAnswer(liveFileWaits() ? files.run(*job) : nullptr);
  FilesDid did;
  did.changed = files.changed();
  did.saved = files.saved();
  did.start = files.start();
  return did;
}

void filesCardIn() { files.recover(); }
void filesCardOut() {
  files.cancel();
  disk.letGo();
}
void filesCancel(bool byLearner) { files.cancel(byLearner); }
const char *filesSaving() { return files.saving(); }
const char *filesIcon() { return files.savingIcon(); }
int filesPercent() { return files.percent(); }

const char *filesPages(uint32_t from) { return files.pages(from); }
int filesRead(const char *path, uint32_t from, char *data, int length, uint32_t &size) {
  Disk::Entry e;
  if (!card.in() || !disk.find(path, e) || e.folder) return -1;
  size = e.size;
  return from < size ? disk.read(path, from, reinterpret_cast<uint8_t *>(data), length) : 0;
}
