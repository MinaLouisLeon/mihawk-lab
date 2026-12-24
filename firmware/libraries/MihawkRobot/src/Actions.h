// What the robot can do, and what it measures: driving, servos, sounds, the screen and the ports.
// Live mode and the programs on the card both use it (D-028).
#pragma once
#include <MihawkPort.h>
#include <Scene.h>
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

// The real parts. The hub's version is HubParts.h; the tests have a pretend robot.
class Parts {
 public:
  virtual void motors(const Drive::Output &power) = 0;
  virtual void tone(int hz) = 0;  // 0 = silence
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
  virtual bool pulseMeasure(uint8_t pin, bool level, uint16_t waitMs) = 0;
  virtual bool pulseResult(bool &ready, uint32_t &us) = 0;  // 0 us = no pulse
};

enum : uint8_t { PORT_NONE, PORT_DISTANCE, PORT_LINE, PORT_PINS };
enum : uint8_t { READ_DISTANCE, READ_LINE, READ_MOTION, READ_BATTERY, READ_BUTTON, READ_PIN };
struct Source {
  uint8_t what, at;  // `at`: the port, or the pin
};

// The actions answer an error word of docs/protocol/app-to-hub.md, or nullptr. `id` comes back in ended().
class Actions {
 public:
  explicit Actions(Parts &parts) : parts(parts) {}

  Drive drive;
  Motion motion;
  Sound sound;

  bool canAct(const char *&error) const;
  const char *forward(int32_t id, float cm, int speed, uint32_t ms);
  const char *turn(int32_t id, float degrees, int speed, uint32_t ms);
  const char *run(int left, int right);
  const char *testDrive(int32_t id, uint32_t ms);
  const char *servoMove(int32_t id, uint8_t servo, int angle, int time, uint32_t ms);  // servo 0 or 1
  const char *servoOff(uint8_t servo);
  const char *play(int32_t id, const Sound::Note *notes, int count, uint32_t ms);
  const char *showFace(int face);
  const char *showValue(const Source &s, uint32_t ms);
  const char *showRadar(uint8_t servo, uint8_t port, uint32_t ms);
  const char *portSetup(uint8_t port, uint8_t kind, uint32_t ms);
  const char *pinMode(uint8_t pin, MihawkPort::Mode mode);
  const char *pinWrite(uint8_t pin, bool high);
  const char *pinPwm(uint8_t pin, uint8_t value);
  bool pulseMeasure(uint8_t pin, bool level, uint16_t waitMs) { return parts.pulseMeasure(pin, level, waitMs); }
  bool pulseResult(bool &ready, uint32_t &us) { return parts.pulseResult(ready, us); }
  const char *read(const Source &s, float &value, uint32_t ms);  // the line is 1 or 0

  void stopAll(End why, bool servosToo, uint32_t ms);
  void close(End why, uint32_t ms);  // also the ports are off
  void blocksEnded(uint32_t ms);  // in a program: the servos hold; the screen and the radar stay (D-028 points 63, 68)
  void setPower(const Power &p, uint32_t ms);
  void loop(uint32_t ms);         // motors, sounds and servos, about every 10 ms
  void updateScene(uint32_t ms);  // the radar, and the value on the screen
  bool running(int32_t id) const;
  bool ended(int32_t &id, End &why);  // an action that just ended, or false

  const Power &powered() const { return power; }
  const MihawkScreens::Scene &scene() const { return shows; }
  uint8_t device(uint8_t port) const { return devices[port]; }

 private:
  void stopRadar();
  void servoEnds(uint8_t servo, End why);

  Parts &parts;
  Power power = {};
  struct {
    bool busy;
    int32_t id;
    uint32_t until;
    int angle;
  } servos[2] = {{false, 0, 0, -1}, {false, 0, 0, -1}};
  uint8_t devices[6] = {};  // by port number
  uint32_t setupAt[6] = {};
  uint8_t analogPins = 0;
  MihawkScreens::Scene shows;
  uint32_t showsAt = 0;
  struct {
    bool on;
    uint8_t servo;
    uint32_t since;  // this half of the sweep; in the future while the servo goes to its start
  } radar = {false, 0, 0};
  struct Ended {
    int32_t id;
    End why;
  } done[4];
  uint8_t doneCount = 0;
};

}  // namespace MihawkRobot
