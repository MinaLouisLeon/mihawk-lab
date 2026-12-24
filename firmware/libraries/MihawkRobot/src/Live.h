// Live mode: the messages from the app, and what the robot does with them
// (docs/protocol/app-to-hub.md, D-014 stack 6, D-028). Everything here runs in one task.
#pragma once
#include <stdarg.h>
#include <stddef.h>
#include "Actions.h"
#include "FileJobs.h"

namespace MihawkRobot {

// The ways an app can reach the hub.
enum class Link : uint8_t { USB, BLUETOOTH, WIFI };  // WIFI, WIFI + 1, ...: each phone or computer
static const int WIFI_LINKS = 4;
inline Link wifiLink(int i) { return static_cast<Link>(static_cast<int>(Link::WIFI) + i); }

// The robot's parts, and the ways to answer an app. The tests have a pretend robot.
class Body : public Parts {
 public:
  virtual void send(Link link, const char *text, size_t length) = 0;
  virtual void usbSpeed(uint32_t baud) = 0;
  virtual void saveCmPerSecond(float v) = 0;
  // Bluetooth
  virtual void hangUp() = 0;  // ends the link, after what was sent has arrived
  virtual void random(uint8_t *bytes, size_t count) = 0;
  virtual void saveKeys(const uint8_t *keys, int count) = 0;
  virtual const char *newWifiPassword() = 0;  // nullptr: not possible now
};

struct HubInfo {
  const char *name, *firmware, *nano;
  bool card;
  bool pictures;         // the card has the faces
  const char *password;  // Wi-Fi
  bool wifiOn;
};

class Live {
 public:
  explicit Live(Body &body) : act(body), body(body) {}
  HubInfo info = {"", "", "", false, false, "", false};

  static const int KEY = 16, KEYS = 8;  // bytes in a key; computers the hub remembers (D-028 point 35)

  void receive(Link link, char c, uint32_t ms);  // each byte
  void receiveAll(Link link, const char *text, size_t length, uint32_t ms);  // Wi-Fi: a whole message; text[length] is 0
  void wifiDown(Link link, uint32_t ms);                                      // that phone is gone
  void bluetoothUp(uint32_t ms);                 // a computer has made the Bluetooth link
  void bluetoothDown(uint32_t ms);               // and it is gone
  void loadKeys(const uint8_t *stored, int count);
  const char *asks() const { return asking ? asker : nullptr; }  // the computer that wants to connect
  void answer(bool yes, uint32_t ms);                            // OK or left on "Connect?"
  bool free() const { return !connectedTo() && !asking; }        // others may see the hub
  void loop(uint32_t ms);             // about every 10 ms
  void motionReading(float x, float y, float z, float turn, uint32_t ms);
  void motionFailed() { act.motion.failed(); }
  void setPower(const Power &p, uint32_t ms);
  void button(const char *name, bool pressed);  // "left", "ok" or "right"
  void disconnect(uint32_t ms);                 // someone held OK: also forgets the computer

  const char *connectedTo() const { return open && !silent ? app : nullptr; }
  const MihawkScreens::Scene &scene() const { return act.scene(); }  // NONE: nothing yet, or the blocks ended
  Actions act;

  // The files on the card. A card can be slow, so another task does the work: it takes jobs.first(),
  // answers with fileAnswer(), and then calls jobs.done().
  FileJobs jobs;
  void fileAnswer(const FileJob &job, const char *json);
  // A program from the card starts: the app is told and let go. `programFailed`: it was broken after all.
  void programStarts(const char *name, uint32_t ms);
  void programFailed() { starting = false; }

 private:
  static const int LONGEST = 2048, TOKENS = 512, WATCHED = 8;
  const char *handle(const Message &m, uint32_t ms);
  const char *source(const Message &m, int object, Source &s);
  const char *value(const Source &s, char *text, size_t size, uint32_t ms);
  void stopAll(End why, bool servosToo, uint32_t ms);
  void close(End why, uint32_t ms);  // the app is gone: also the ports are off
  void tellEnded();
  void ended(int32_t id, End why);
  void say(const char *format, ...);    // to the connected app
  void reply(const char *format, ...);  // to the one that sent the message
  void tell(Link link, const char *format, va_list values);
  void take(Link link, const char *name, uint32_t ms);
  bool useKey(const char *hex);

  Body &body;

  struct {
    char line[LONGEST + 1];
    int length = -1;  // -1 = waiting for the start byte
  } incoming[2];
  Link from = Link::USB;   // who sent the message that is being handled
  Link owner = Link::USB;  // who is connected, if `open`
  bool open = false, silent = false;
  bool starting = false;  // a program is being copied: no new apps
  char app[33] = "";
  uint32_t heard = 0;
  bool fastUsb = false;

  bool linked = false, greeted = false;  // Bluetooth: there is a link; it said a good hello
  uint32_t idleSince = 0;
  bool asking = false;
  uint32_t askedAt = 0;
  char asker[33] = "";
  uint8_t keys[KEYS][KEY] = {};  // the last used one first
  int keyCount = 0;

  uint8_t problemsTold = 0;
  const char *held = "none";
  Source watched[WATCHED];
  int watchCount = 0;
  uint32_t watchEvery = 0, watchLast = 0;
};

}  // namespace MihawkRobot
