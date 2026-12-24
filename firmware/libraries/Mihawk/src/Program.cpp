#include "Program.h"
#include <string.h>

using namespace MihawkPort;
using namespace MihawkRobot;

namespace Mihawk {

// Start values
static const uint32_t START_MS = 2000;      // longest wait for the Nano and the motion sensor
static const uint32_t CHECK_EVERY_MS = 100;
static const uint32_t MISSING_MS = 800;     // no good value for this long: "Check port"
static const uint32_t WARNING_MS = 4000;    // as long as in the Launcher
static const uint32_t STEP_MS = 5;
static const uint32_t FIRST_READ_MS = 10;  // the Nano measures a pin that has just changed its job
static const uint32_t PULSE_STEP_MS = 2, PULSE_EXTRA_MS = 100;

// ---- The rules ----

void Program::setPower(const Power &p, uint32_t ms) {
  if (p.hubOn && !wasOn) onSince = ms;
  if (!p.hubOn && wasOn) off = true;
  wasOn = p.hubOn;
  if (p.low && !low) lowAt = ms;
  low = p.low;
  actions.setPower(p, ms);
}

void Program::motionReading(float x, float y, float z, float turn, uint32_t ms) {
  startPart(moves[static_cast<uint8_t>(actions.motion.add(x, y, z, turn, actions.drive.moving(), ms))]);
}

// Looks after the sensors, also while the robot drives and nobody asks for their value.
void Program::checkSensors(uint32_t ms) {
  if (ms - checkedAt < CHECK_EVERY_MS) return;
  checkedAt = ms;
  uint8_t bad = 0;
  for (uint8_t port = 1; port <= 5; port++) {
    const uint8_t kind = wanted[port];
    if (kind != PORT_DISTANCE && kind != PORT_LINE) continue;
    float value;
    const char *error = actions.portSetup(port, kind, ms);
    if (!error) error = actions.read({kind == PORT_LINE ? READ_LINE : READ_DISTANCE, port}, value, ms);
    if (!error || !strcmp(error, "busy")) goodAt[port] = ms;
    // A sensor that was missing must answer again before it counts as good.
    else if (!bad && (ms - goodAt[port] >= MISSING_MS || missing == port)) bad = port;
  }
  if (bad && !missing) {  // the robot could drive into a wall (D-028 point 64)
    actions.drive.stop(End::STOPPED, ms);
    actions.sound.stop(End::STOPPED);
  }
  missing = bad;
}

void Program::loop(bool nanoReady, uint32_t ms) {
  const bool canUse = actions.powered().hubOn && !actions.powered().empty;
  if (!ready && canUse) ready = (nanoReady && actions.motion.steady()) || ms - onSince >= START_MS;
  if (ready && canUse) checkSensors(ms);
  actions.loop(ms);
  if (canUse) actions.updateScene(ms);
  int32_t id;
  End why;
  while (actions.ended(id, why)) {}  // a program only waits for the end; nobody is told
}

Program::View Program::view(uint32_t ms) const {
  if (!actions.powered().hubOn) return HUB_OFF;
  if (actions.powered().empty) return BATTERY_EMPTY;
  if (missing) return CHECK_PORT;
  if (low && ms - lowAt < WARNING_MS) return BATTERY_LOW;
  if (noTurn && ms - noTurnAt < WARNING_MS) return CANT_TURN;
  return SCENE;
}

// ---- The commands ----

void Program::waitUntilReady() {
  for (;;) {
    {
      Lock lock(host);
      if (canStart()) return;
    }
    host.wait(STEP_MS);
  }
}

bool Program::act(const Action &action) {
  int32_t id;
  for (;;) {
    waitUntilReady();
    Lock lock(host);
    if (!canStart()) continue;  // it changed just now
    if (action(actions, id = ++lastId, host.now())) return false;
    break;
  }
  for (;;) {
    {
      Lock lock(host);
      if (!actions.running(id)) return true;
    }
    host.wait(STEP_MS);
  }
}

void Program::turn(float degrees, int speed) {
  act([&](Actions &a, int32_t id, uint32_t ms) { return a.turn(id, degrees, speed, ms); });
  Lock lock(host);
  cantTurn();  // skipped, or it failed on the way
}

// With the lock. The hub shows a warning (D-028 point 64).
void Program::cantTurn() {
  if (actions.motion.works() || !actions.powered().hubOn) return;
  noTurn = true;
  noTurnAt = host.now();
}

float Program::turned() {
  waitUntilReady();
  Lock lock(host);
  cantTurn();
  return actions.motion.heading();
}

// With the lock. From now on the hub looks after this sensor.
void Program::want(uint8_t port, uint8_t kind, uint32_t ms) {
  if (wanted[port] == kind) return;
  wanted[port] = kind;
  goodAt[port] = ms;
}

void Program::show(int port, uint8_t kind, int radarServo) {
  if (port < 1 || port > 5) return;
  for (;;) {
    waitUntilReady();
    {
      Lock lock(host);
      const uint32_t ms = host.now();
      want(port, kind, ms);
      if (canStart() && !actions.portSetup(port, kind, ms)) {
        const uint8_t at = static_cast<uint8_t>(port);
        const char *error = radarServo == NO_RADAR ? actions.showValue({kind == PORT_LINE ? READ_LINE : READ_DISTANCE, at}, ms)
                                                   : actions.showRadar(radarServo, at, ms);
        if (!error) return;
      }
    }
    host.wait(STEP_MS);
  }
}

float Program::read(uint8_t port, uint8_t kind) {
  for (;;) {
    waitUntilReady();
    {
      Lock lock(host);
      const uint32_t ms = host.now();
      want(port, kind, ms);
      float value;
      if (canStart() && !actions.portSetup(port, kind, ms) && !actions.read({kind == PORT_LINE ? READ_LINE : READ_DISTANCE, port}, value, ms))
        return value;
    }
    host.wait(STEP_MS);
  }
}

// With the lock. False: the hub can't do it now, or not on this pin. The port belongs to the Arduino
// commands from now on.
bool Program::usePin(uint8_t pin, Mode mode) {
  const uint8_t port = pin / 2 + 1;
  if (actions.device(port) != PORT_PINS) {
    if (actions.portSetup(port, PORT_PINS, host.now())) return false;
    modes[port * 2 - 2] = modes[port * 2 - 1] = MODE_OFF;
  }
  wanted[port] = PORT_PINS;
  if (modes[pin] == mode) return true;
  if (actions.pinMode(pin, mode)) return false;
  modes[pin] = mode;
  return true;
}

void Program::pinMode(uint8_t pin, Mode mode) {
  waitUntilReady();
  Lock lock(host);
  usePin(pin, mode);
}

void Program::pinWrite(uint8_t pin, bool high) {
  waitUntilReady();
  Lock lock(host);
  if (modes[pin] == MODE_PWM && !usePin(pin, MODE_OUTPUT)) return;
  actions.pinWrite(pin, high);
}

void Program::pinPwm(uint8_t pin, uint8_t value) {
  waitUntilReady();
  Lock lock(host);
  if (usePin(pin, MODE_PWM)) actions.pinPwm(pin, value);
}

int Program::pinRead(uint8_t pin, bool analog) {
  waitUntilReady();
  bool changed = false;
  {
    Lock lock(host);
    const bool isAnalog = modes[pin] == MODE_ANALOG;
    changed = analog != isAnalog || actions.device(pin / 2 + 1) != PORT_PINS;
    if (changed && (analog || isAnalog || modes[pin] == MODE_OFF) && !usePin(pin, analog ? MODE_ANALOG : MODE_INPUT)) return 0;
  }
  if (changed) host.wait(FIRST_READ_MS);
  Lock lock(host);
  float value;
  return actions.read({READ_PIN, pin}, value, host.now()) ? 0 : static_cast<int>(value);
}

uint32_t Program::pulse(uint8_t pin, bool level, uint32_t waitUs) {
  waitUntilReady();
  while (pulsing.exchange(true)) host.wait(STEP_MS);
  const uint32_t waitMs = waitUs / 1000 + 1 < 60000 ? waitUs / 1000 + 1 : 60000;
  uint32_t us = 0;
  bool ready = false;
  uint32_t from;
  {
    Lock lock(host);
    from = host.now();
    const bool input = modes[pin] == MODE_INPUT || modes[pin] == MODE_INPUT_PULLUP;
    if ((!input && !usePin(pin, MODE_INPUT)) || !actions.pulseMeasure(pin, level, waitMs)) ready = true;
  }
  while (!ready && host.now() - from < waitMs + PULSE_EXTRA_MS) {
    host.wait(PULSE_STEP_MS);
    Lock lock(host);
    if (!actions.pulseResult(ready, us) || !ready) us = 0;
  }
  pulsing = false;
  return us;
}

void Program::motor(uint8_t which, int percent) {
  waitUntilReady();
  Lock lock(host);
  if (!actions.drive.free()) motors[0] = motors[1] = 0;  // a friendly command had the motors
  motors[which] = percent;
  if (motors[0] || motors[1]) actions.run(motors[0], motors[1]);
  else actions.drive.stop(End::STOPPED, host.now());
}

void Program::together(const Function *all, int count) {
  std::atomic<bool> busy[MOST_TOGETHER];
  bool alone[MOST_TOGETHER] = {};
  for (int i = 0; i < count; i++) busy[i] = false;
  for (int i = 1; i < count; i++) {
    busy[i] = true;
    if (!host.start(all[i], busy[i])) {
      busy[i] = false;
      alone[i] = true;  // no memory left: one after the other
    }
  }
  if (count) all[0]();
  for (int i = 1; i < count; i++) {
    if (alone[i]) all[i]();
    while (busy[i]) host.wait(STEP_MS);
  }
}

void Program::whenPressed(ButtonName button, Function run) {
  Lock lock(host);
  buttons[button].run = run;
}

void Program::whenMoved(Moved how, Function run) {
  Lock lock(host);
  moves[static_cast<uint8_t>(how)].run = run;
}

bool Program::held(ButtonName button) {
  Lock lock(host);
  return down == button;
}

// Moved::NOTHING and a button without a part have nothing to run.
void Program::startPart(Part &part) {
  if (!part.run || part.busy) return;
  part.busy = true;
  if (!host.start(part.run, part.busy)) part.busy = false;
}

void Program::pressed(ButtonName button) { startPart(buttons[button]); }

}  // namespace Mihawk
