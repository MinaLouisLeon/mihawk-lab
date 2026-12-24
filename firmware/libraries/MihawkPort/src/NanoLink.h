// The hub's side of the port protocol (docs/protocol/hub-to-nano.md).
// Nothing here depends on the ESP32, so it is tested against a simulated Nano (firmware/tests).
#pragma once
#include <MihawkPort.h>

namespace MihawkPort {

// What the link needs from the hub. The ESP32 version is in the Mihawk library.
class NanoBus {
 public:
  virtual bool write(const uint8_t *data, uint8_t length) = 0;  // false: nobody answered
  virtual bool read(uint8_t *data, uint8_t length) = 0;
  virtual void connect() = 0;     // the hub is on: use the wires to the Nano
  virtual void disconnect() = 0;  // the hub is off: leave every wire to the Nano alone
  virtual void restartNano() = 0;
  virtual bool eventLine() = 0;  // true while the Nano pulls the "new event" line low
  virtual uint32_t milliseconds() = 0;
  virtual void lock() = 0;  // the same task may lock more than once
  virtual void unlock() = 0;
};

// What happened to a message: the Nano's own result, or no good answer after all tries.
enum Answer : uint8_t {
  OK = DONE,
  ANSWER_UNKNOWN = UNKNOWN_COMMAND,
  ANSWER_WRONG_VALUE = WRONG_VALUE,
  ANSWER_NOT_POSSIBLE = NOT_POSSIBLE,
  NO_ANSWER = 0xFF,
};

struct NanoInfo {
  uint8_t versionMain, versionSmall;
  uint8_t firmware[3];
  uint8_t restart;
};
struct PortStatus {
  uint8_t flags;
  uint16_t pins;       // bit 0 = PORT1_A
  uint8_t newValues;   // bit 0 = port 1
  uint8_t problems;    // bit 0 = port 1
};
struct PortValue {
  uint8_t device;
  uint16_t value;  // distance in mm, or NOTHING_IN_RANGE
  uint16_t age;    // ms
  uint8_t problem;
};
struct PinValues {
  uint16_t pins;
  uint16_t analog[4];
};

class NanoLink {
 public:
  explicit NanoLink(NanoBus &bus) : bus(bus) {}

  Answer hello(NanoInfo &info);
  Answer status(PortStatus &status);
  Answer battery(uint16_t &cell1, uint16_t &cell2);  // mV
  Answer stop();
  Answer sleep();

  // Ports 1-5; pins and servos as in MihawkPort.h.
  Answer portSetup(uint8_t port, Device device);
  Answer portRead(uint8_t port, PortValue &value);
  Answer pinMode(uint8_t pin, Mode mode);
  Answer pinWrite(uint8_t pin, bool high);
  Answer pinPwm(uint8_t pin, uint8_t value);
  Answer pinsRead(PinValues &values);
  Answer pulseMeasure(uint8_t pin, bool level, uint16_t waitMs);
  Answer pulseResult(bool &ready, uint32_t &us);
  Answer pulseSend(uint8_t pin, bool level, uint16_t us);
  Answer servoMove(uint8_t servo, uint16_t us, uint16_t ms);
  Answer servoOff(uint8_t servo);

  // The Nano forgets everything when it restarts. This sets up ports, pins and servos as they were.
  Answer setupAgain();

 private:
  static const uint8_t TRIES = 4;  // the first try and up to 3 repeats
  Answer send(uint8_t command, const uint8_t *values, uint8_t count, uint8_t *answer = nullptr, uint8_t answerCount = 0);
  Answer exchange(const uint8_t *message, uint8_t length, uint8_t *answer, uint8_t answerCount);
  void forget();

  NanoBus &bus;
  uint8_t sequence = 0;
  uint8_t devices[PORTS] = {};
  uint8_t modes[PINS] = {};
  uint8_t values[PINS] = {};
  uint16_t servos[SERVOS] = {};  // 0 = off
};

// Looks after the Nano: starts it, watches it, and brings it back when it restarts.
class NanoKeeper {
 public:
  enum State : uint8_t {
    HUB_OFF,       // nothing is sent
    STARTING,      // waiting for the first answer
    READY,
    NEEDS_UPDATE,  // it answers, but its firmware is not the one in the hub
    SILENT,        // it doesn't answer, even after restarts
  };

  NanoKeeper(NanoLink &link, NanoBus &bus) : link(link), bus(bus) {}

  void loop(bool hubOn);  // call every few ms
  void startAgain();      // after an update
  State state() const { return now; }
  const NanoInfo &info() const { return nano; }
  const PortStatus &lastStatus() const { return latest; }
  uint8_t takeNewValues();  // ports with a new value since the last call

 private:
  static const uint16_t FIRST_HELLO_MS = 30;
  static const uint16_t HELLO_EVERY_MS = 20;
  static const uint16_t GIVE_UP_MS = 300;
  static const uint8_t RESTARTS = 3;
  static const uint16_t STATUS_EVERY_MS = 250;  // the protocol asks for at least every 500 ms
  void restart();
  bool readStatus();

  NanoLink &link;
  NanoBus &bus;
  State now = HUB_OFF;
  NanoInfo nano = {};
  PortStatus latest = {};
  uint8_t fresh = 0;
  uint8_t restarts = 0;
  uint32_t since = 0, last = 0;
};

}  // namespace MihawkPort
