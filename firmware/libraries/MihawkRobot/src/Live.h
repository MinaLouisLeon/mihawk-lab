// Live mode: the messages from the app, and what the robot does with them
// (docs/protocol/app-to-hub.md, D-014 stack 6, D-028). Everything here runs in one task.
#pragma once
#include <MihawkPort.h>
#include <Scene.h>
#include <stddef.h>
#include "Drive.h"
#include "Motion.h"
#include "Sound.h"

namespace MihawkRobot {

struct Power {
  bool hubOn;
  bool low, empty;
  uint16_t cell1, cell2;  // mV, 0 = not measured yet
  uint8_t percent;
};

// The real parts. The hub's version is HubRobot.cpp; the tests have a pretend robot.
class Body {
 public:
  virtual void motors(const Drive::Output &power) = 0;
  virtual void tone(int hz) = 0;  // 0 = silence
  virtual void send(const char *text, size_t length) = 0;
  virtual void usbSpeed(uint32_t baud) = 0;
  virtual void saveCmPerSecond(float v) = 0;
  // The Nano. False: it didn't work.
  virtual bool servo(uint8_t servo, uint16_t us, uint16_t ms) = 0;
  virtual bool servoOff(uint8_t servo) = 0;
  virtual bool nanoStop() = 0;
  virtual bool portSetup(uint8_t port, MihawkPort::Device device) = 0;
  virtual bool distance(uint8_t port, uint16_t &mm, uint16_t &age, uint8_t &problem) = 0;
  virtual bool pinMode(uint8_t pin, MihawkPort::Mode mode) = 0;
  virtual bool pinWrite(uint8_t pin, bool high) = 0;
  virtual bool pinPwm(uint8_t pin, uint8_t value) = 0;
  virtual bool pins(uint16_t &pins, uint16_t analog[4]) = 0;
  virtual uint8_t portProblems() = 0;  // bit 0 = port 1
};

struct HubInfo {
  const char *name, *firmware, *nano;
  bool card;
};

class Live {
 public:
  explicit Live(Body &body) : body(body) {}
  HubInfo info = {"", "", "", false};

  void receive(char c, uint32_t ms);  // each byte from the USB cable
  void loop(uint32_t ms);             // about every 10 ms
  void motionReading(float x, float y, float z, float turn, uint32_t ms);
  void motionFailed() { motion.failed(); }
  void setPower(const Power &p, uint32_t ms);
  void button(const char *name, bool pressed);  // "left", "ok" or "right"
  void disconnect(uint32_t ms);                 // someone held OK

  const char *connectedTo() const { return open && !silent ? app : nullptr; }
  const MihawkScreens::Scene &scene() const { return shows; }  // NONE: nothing yet, or the blocks ended
  Drive drive;

 private:
  static const int LONGEST = 2048, TOKENS = 512, WATCHED = 8;
  struct Message;
  struct Source {
    uint8_t what, at;
  };
  const char *handle(const Message &m, uint32_t ms);
  const char *source(const Message &m, int object, Source &s);
  const char *value(const Source &s, char *text, size_t size, uint32_t ms);
  void stopAll(End why, bool servosToo, uint32_t ms);
  void stopRadar();
  void updateScene(uint32_t ms);
  void close(End why, uint32_t ms);  // the app is gone: also the ports are off
  void tellEnded();
  void ended(int32_t id, End why);
  void say(const char *format, ...);
  bool canAct(const char *&error) const;

  Body &body;
  Motion motion;
  Sound sound;
  Power power = {};

  char line[LONGEST + 1];
  int length = -1;  // -1 = waiting for the start byte
  bool open = false, silent = false;
  char app[33] = "";
  uint32_t heard = 0;
  bool fastUsb = false;

  struct {
    bool busy;
    int32_t id;
    uint32_t until;
    int angle;
  } servos[2] = {{false, 0, 0, -1}, {false, 0, 0, -1}};
  uint8_t devices[6] = {};  // by port number
  uint32_t setupAt[6] = {};
  uint8_t analogPins = 0, problemsTold = 0;
  const char *held = "none";
  MihawkScreens::Scene shows;
  uint32_t showsAt = 0;
  struct {
    bool on;
    uint8_t servo;
    uint32_t since;  // this half of the sweep; in the future while the servo goes to its start
  } radar = {false, 0, 0};
  Source watched[WATCHED];
  int watchCount = 0;
  uint32_t watchEvery = 0, watchLast = 0;
};

}  // namespace MihawkRobot
