// A program from the card: what its commands do, and the rules for all of them (D-028 points 59-66).
// Nothing here depends on the ESP32, so it is tested on a computer.
#pragma once
#include <Actions.h>
#include <atomic>
#include <functional>
#include "Mihawk.h"

namespace Mihawk {

// What a program needs from the hub, or from the computer that tests it.
class Host {
 public:
  virtual void lock() = 0;  // the same task may lock more than once
  virtual void unlock() = 0;
  virtual uint32_t now() = 0;       // ms
  virtual void wait(uint32_t ms) = 0;  // the others go on
  virtual bool start(Function run, std::atomic<bool> &busy) = 0;  // next to this one; `busy` becomes false at its end
};

class Program {
 public:
  Program(MihawkRobot::Parts &parts, Host &host) : actions(parts), host(host) {}

  // ---- The hub calls these, with the lock ----
  void loop(bool nanoReady, uint32_t ms);  // about every 10 ms
  void setPower(const MihawkRobot::Power &p, uint32_t ms);
  void motionReading(float x, float y, float z, float turn, uint32_t ms);
  void motionFailed() { actions.motion.failed(); }
  void pressed(ButtonName button);
  void holding(uint8_t button) { down = button; }  // a ButtonName, or 0
  bool switchedOff() const { return off; }  // it was on: the program is over, as without a USB cable

  // What the round screen shows now. The most important thing wins.
  enum View : uint8_t { SCENE, HUB_OFF, BATTERY_EMPTY, CHECK_PORT, BATTERY_LOW, CANT_TURN };
  View view(uint32_t ms) const;
  uint8_t missingPort() const { return missing; }  // 0 = none
  bool missingLine() const { return missing && wanted[missing] == MihawkRobot::PORT_LINE; }

  // ---- The commands ----
  typedef std::function<const char *(MihawkRobot::Actions &robot, int32_t id, uint32_t ms)> Action;
  bool act(const Action &action);        // waits until the robot can do it, and then until it is done
  void turn(float degrees, int speed);
  float read(uint8_t port, uint8_t kind);  // a distance or a line sensor
  static const int NO_RADAR = -1;
  void show(int port, uint8_t kind, int radarServo = NO_RADAR);  // on the screen
  float turned();
  void together(const Function *all, int count);
  void whenPressed(ButtonName button, Function run);
  void whenMoved(MihawkRobot::Moved how, Function run);
  bool held(ButtonName button);
  template <class F> auto locked(F f) {
    Lock lock(host);
    return f(actions, host.now());
  }
  // The Arduino commands. Pins: 0 = PORT1_A ... 9 = PORT5_B.
  void pinMode(uint8_t pin, MihawkPort::Mode mode);
  void pinWrite(uint8_t pin, bool high);
  void pinPwm(uint8_t pin, uint8_t value);
  int pinRead(uint8_t pin, bool analog);  // 0 or 1, or 0-1023
  uint32_t pulse(uint8_t pin, bool level, uint32_t waitUs);  // us, 0 = none
  void motor(uint8_t which, int percent);  // 0 = left, 1 = right
  void waitUntilReady();

  static const int MOST_TOGETHER = 4;

 private:
  struct Lock {
    explicit Lock(Host &h) : host(h) { host.lock(); }
    ~Lock() { host.unlock(); }
    Host &host;
  };
  bool canStart() const { return ready && !missing && !actions.powered().empty && actions.powered().hubOn; }
  void checkSensors(uint32_t ms);
  bool usePin(uint8_t pin, MihawkPort::Mode mode);
  void want(uint8_t port, uint8_t kind, uint32_t ms);
  void cantTurn();

  MihawkRobot::Actions actions;
  Host &host;
  int32_t lastId = 0;
  bool ready = false, wasOn = false, off = false;
  uint32_t onSince = 0;
  uint8_t wanted[6] = {};  // the sensors the program uses, by port number
  uint32_t goodAt[6] = {}, checkedAt = 0;
  uint8_t missing = 0;
  uint8_t modes[MihawkPort::PINS] = {};
  int motors[2] = {0, 0};
  std::atomic<bool> pulsing{false};  // the Nano times one pulse at a time
  bool low = false, noTurn = false;
  uint32_t lowAt = 0, noTurnAt = 0;
  struct Part {
    Function run = nullptr;
    std::atomic<bool> busy{false};
  };
  void startPart(Part &part);
  Part buttons[4], moves[4];  // by ButtonName, and by Moved
  uint8_t down = 0;
};

Program &program();  // the one that is running: the hub or the test has it

}  // namespace Mihawk
