// The hub's own screens, as approved in docs/design/launcher/ (D-028).
// Call these only from the task that runs LVGL. Each call replaces the whole screen.
#pragma once
#include <stddef.h>
#include <stdint.h>
#include "MihawkTexts.h"
#include "Scene.h"

namespace MihawkScreens {

const int SIZE = 240;

struct Battery {
  uint8_t percent;
  bool low;
};

// One item of the choosing screen. The last item is always the phone.
struct Item {
  const char *name;
  const char *icon;  // from the program's info.json; an unknown name shows the car
};
class Items {
 public:
  virtual int count() = 0;  // programs, without the phone
  virtual Item item(int index) = 0;
};

void begin();  // after LVGL has its display

// All pictures are in one file on the card, /system/pictures.bin (D-028 point 56). Without it, the
// screens show words only.
class PictureFile {
 public:
  virtual bool read(uint32_t from, void *to, size_t length) = 0;  // all of it, or false
};
bool setPictures(PictureFile *file);  // false: not a file this firmware can use. nullptr: the card is out
bool havePictures();

// Choosing a program. The neighbours peek in from the sides.
void choose(Items &items, int selected, Battery battery);
void chooseMove(int selected);      // slides to an item next to the last one; the ends don't join
void chooseBattery(Battery battery);

void starting(const char *name, const char *icon);
void updating();
void saving(const char *name, const char *icon);  // the app sends a program or a file
void progress(int percent);  // the ring of the three screens above

// The Wi-Fi QR code. `dark` says if a square is black; it is asked only during this call.
const int QR_MAX = 41;
void phone(int size, bool (*dark)(void *data, int x, int y), void *data, const char *name, const char *password);

void connect(const char *who);
void connected(const char *who);
void batteryLow();
void batteryEmpty();
void switchOn();
void insertCard();
void badCard();  // the hub can't read it: the app can format it
void programStopped();
void programBroken();  // its file is broken: send it again from the app
void checkPort(int port, const char *device);
void cantTurn();  // the motion sensor doesn't work (D-028 point 64)
void blank();

// A face, a sensor value or the radar. Call it as often as you like: it draws only what changed.
void show(const Scene &scene);

}  // namespace MihawkScreens
