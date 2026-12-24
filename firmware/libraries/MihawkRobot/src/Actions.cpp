#include "Actions.h"
#include <math.h>
#include <stdlib.h>
#include <string.h>

using namespace MihawkPort;
using MihawkScreens::NOTHING_CM;
using MihawkScreens::Scene;

namespace MihawkRobot {

static const uint32_t SCENE_EVERY_MS = 66;  // as often as the Nano measures a distance
static const uint32_t SWEEP_MS = 3000;      // the radar, from one side to the other (start value)
static const uint32_t RADAR_START_MS = 500;
static const uint32_t FIRST_VALUE_MS = 500;  // a distance sensor that was just set up
static const uint8_t LINE_SIGNAL = 0;  // signal 1 (A) of its port (D-028)
// Servo MG90S, start values
static const int SERVO_0_US = 500, SERVO_180_US = 2400;
static const int SERVO_MS_PER_DEGREE = 2;
static int servoUs(int angle) { return SERVO_0_US + (SERVO_180_US - SERVO_0_US) * angle / 180; }

bool Actions::canAct(const char *&error) const {
  error = !power.hubOn ? "hub-off" : power.empty ? "battery-low" : nullptr;
  return !error;
}

// ---- Motors, servos and sound ----

const char *Actions::forward(int32_t id, float cm, int speed, uint32_t ms) {
  const char *error;
  if (canAct(error)) drive.drive(id, cm, speed, ms);
  return error;
}

const char *Actions::turn(int32_t id, float degrees, int speed, uint32_t ms) {
  const char *error;
  if (!canAct(error)) return error;
  if (!motion.works()) return "no-device";
  drive.turn(id, degrees, speed, ms);
  return nullptr;
}

const char *Actions::run(int left, int right) {
  const char *error;
  if (canAct(error)) drive.run(left, right);
  return error;
}

const char *Actions::testDrive(int32_t id, uint32_t ms) {
  const char *error;
  if (canAct(error)) drive.testDrive(id, ms);
  return error;
}

void Actions::servoEnds(uint8_t servo, End why) {
  auto &s = servos[servo];
  if (s.busy && doneCount < 4) done[doneCount++] = {s.id, why};
  s.busy = false;
}

const char *Actions::servoMove(int32_t id, uint8_t servo, int angle, int time, uint32_t ms) {
  const char *error;
  auto &s = servos[servo];
  if (radar.servo == servo) stopRadar();  // the block takes its servo over
  if (!canAct(error)) return error;
  if (!parts.servo(servo, servoUs(angle), time)) return "failed";
  servoEnds(servo, End::REPLACED);
  // A servo can't tell when it has arrived, so the time is estimated.
  const int way = s.angle < 0 ? 180 : abs(angle - s.angle);
  const int needs = way * SERVO_MS_PER_DEGREE;
  s = {true, id, ms + (time > needs ? time : needs) + 50, angle};
  return nullptr;
}

const char *Actions::servoOff(uint8_t servo) {
  const char *error;
  if (radar.servo == servo) stopRadar();
  servoEnds(servo, End::STOPPED);
  servos[servo].angle = -1;
  if (!canAct(error)) return error;
  return parts.servoOff(servo) ? nullptr : "failed";
}

const char *Actions::play(int32_t id, const Sound::Note *notes, int count, uint32_t ms) {
  const char *error;
  if (canAct(error)) sound.play(id, notes, count, ms);
  return error;
}

// ---- The screen ----

void Actions::stopRadar() {
  if (!radar.on) return;
  radar.on = false;
  shows = Scene();
}

const char *Actions::showFace(int face) {
  const char *error;
  if (!canAct(error)) return error;
  stopRadar();
  shows = Scene();
  shows.kind = Scene::FACE;  // without a card, the screen says so
  shows.face = face;
  return nullptr;
}

const char *Actions::showValue(const Source &s, uint32_t ms) {
  const char *error;
  float now;
  if (!canAct(error)) return error;
  error = read(s, now, ms);
  if (error && strcmp(error, "busy") && !(s.what == READ_DISTANCE && !strcmp(error, "no-device"))) return error;
  static const Scene::Kind KINDS[] = {Scene::DISTANCE, Scene::LINE, Scene::MOTION, Scene::BATTERY};
  stopRadar();
  shows = Scene();
  shows.kind = KINDS[s.what];
  shows.port = s.at;
  showsAt = ms - SCENE_EVERY_MS;
  return nullptr;
}

const char *Actions::showRadar(uint8_t servo, uint8_t port, uint32_t ms) {
  const char *error;
  if (!canAct(error)) return error;
  if (devices[port] != PORT_DISTANCE) return "wrong-mode";
  if (radar.on && radar.servo == servo && shows.port == port) return nullptr;  // for example in a loop
  if (!parts.servo(servo, servoUs(0), RADAR_START_MS)) return "failed";
  servoEnds(servo, End::REPLACED);
  servos[servo].angle = 0;
  radar = {true, servo, ms + RADAR_START_MS};
  shows = Scene();
  shows.kind = Scene::RADAR;
  shows.port = port;
  shows.toLeft = true;
  showsAt = ms;
  return nullptr;
}

void Actions::updateScene(uint32_t ms) {
  if (radar.on) {
    const int32_t gone = ms - radar.since;
    if (gone < 0) return;  // the servo is still on its way to the start
    auto &s = servos[radar.servo];
    if (gone == 0 || gone >= static_cast<int32_t>(SWEEP_MS) || s.angle == (shows.toLeft ? 0 : 180)) {
      if (gone >= static_cast<int32_t>(SWEEP_MS)) {
        shows.toLeft = !shows.toLeft;
        radar.since = ms;
      }
      s.angle = shows.toLeft ? 180 : 0;  // where it is going
      parts.servo(radar.servo, servoUs(s.angle), SWEEP_MS);
    }
  }
  if (shows.kind < Scene::DISTANCE || ms - showsAt < SCENE_EVERY_MS) return;
  showsAt = ms;
  const uint8_t what = shows.kind == Scene::RADAR || shows.kind == Scene::DISTANCE ? READ_DISTANCE
                     : shows.kind == Scene::LINE ? READ_LINE : shows.kind == Scene::MOTION ? READ_MOTION : READ_BATTERY;
  if (radar.on) {
    const int part = (ms - radar.since) * 180 / SWEEP_MS;
    shows.angle = shows.toLeft ? part : 180 - part;
  }
  float now;
  const char *error = read({what, shows.port}, now, ms);
  shows.missing = error && what == READ_DISTANCE && !strcmp(error, "no-device");
  if (error) return;  // the last value stays
  shows.known = true;
  shows.value = static_cast<int>(lroundf(now));
}

// ---- Ports ----

const char *Actions::portSetup(uint8_t port, uint8_t kind, uint32_t ms) {
  const char *error;
  if (!canAct(error)) return error;
  if (devices[port] == kind && kind != PORT_PINS) return nullptr;
  const Device nano = kind == PORT_DISTANCE ? DEVICE_DISTANCE : kind == PORT_NONE ? DEVICE_NONE : DEVICE_PINS;
  if (!parts.portSetup(port, nano)) return "failed";
  if (kind == PORT_LINE && !parts.pinMode((port - 1) * 2 + LINE_SIGNAL, MODE_INPUT)) return "failed";
  devices[port] = kind;
  setupAt[port] = ms;
  if (port < 5) analogPins &= ~(1 << (port - 1));
  return nullptr;
}

const char *Actions::pinMode(uint8_t pin, Mode mode) {
  const char *error;
  if (mode == MODE_ANALOG && (pin % 2 || pin >= 8)) return "bad-value";  // signal 1 of ports 1-4 only
  if (!canAct(error)) return error;
  if (devices[pin / 2 + 1] != PORT_PINS) return "wrong-mode";
  if (!parts.pinMode(pin, mode)) return "failed";
  if (pin % 2 == 0 && pin < 8) analogPins = mode == MODE_ANALOG ? analogPins | 1 << (pin / 2) : analogPins & ~(1 << (pin / 2));
  return nullptr;
}

const char *Actions::pinWrite(uint8_t pin, bool high) {
  const char *error;
  if (!canAct(error)) return error;
  if (devices[pin / 2 + 1] != PORT_PINS) return "wrong-mode";
  return parts.pinWrite(pin, high) ? nullptr : "failed";
}

const char *Actions::pinPwm(uint8_t pin, uint8_t value) {
  const char *error;
  if (!canAct(error)) return error;
  if (devices[pin / 2 + 1] != PORT_PINS) return "wrong-mode";
  return parts.pinPwm(pin, value) ? nullptr : "failed";
}

const char *Actions::read(const Source &s, float &value, uint32_t ms) {
  uint16_t bits, analog[4];
  if (s.what == READ_MOTION) {
    if (!motion.works()) return "no-device";
    value = motion.heading();
    return nullptr;
  }
  if (!power.hubOn) return "hub-off";
  if (s.what == READ_BATTERY) {
    value = power.percent;
    return nullptr;
  }
  if (s.what == READ_DISTANCE) {
    if (devices[s.at] != PORT_DISTANCE) return "wrong-mode";
    uint16_t mm, age;
    uint8_t problem;
    if (!parts.distance(s.at, mm, age, problem)) return "failed";
    if (problem) return "no-device";
    // Not measured since it was set up: the first value comes in a moment.
    const uint32_t since = ms - setupAt[s.at];
    if (since < FIRST_VALUE_MS && age + 20u >= since) return "busy";
    value = mm == NOTHING_IN_RANGE || mm > NOTHING_CM * 10 ? NOTHING_CM : mm / 10.0f;
    return nullptr;
  }
  if (s.what == READ_LINE ? devices[s.at] != PORT_LINE : devices[s.at / 2 + 1] != PORT_PINS) return "wrong-mode";
  if (!parts.pins(bits, analog)) return "failed";
  if (s.what == READ_LINE) value = bits >> ((s.at - 1) * 2 + LINE_SIGNAL) & 1;
  else if (s.at % 2 == 0 && s.at < 8 && (analogPins >> (s.at / 2) & 1)) value = analog[s.at / 2];
  else value = bits >> s.at & 1;
  return nullptr;
}

// ---- Together ----

void Actions::stopAll(End why, bool servosToo, uint32_t ms) {
  drive.stop(why, ms);
  sound.stop(why);
  if (!servosToo && radar.on) return;  // it goes on when the blocks end (D-028 point 68)
  radar.on = false;
  shows = Scene();
  if (!servosToo) return;
  for (uint8_t i = 0; i < 2; i++) {
    servoEnds(i, why);
    if (servos[i].angle >= 0 && power.hubOn) parts.servoOff(i);
    servos[i].angle = -1;  // someone may turn it by hand now
  }
}

void Actions::close(End why, uint32_t ms) {
  stopAll(why, true, ms);
  if (power.hubOn) parts.nanoStop();
  memset(devices, 0, sizeof(devices));
  analogPins = 0;
}

void Actions::blocksEnded(uint32_t ms) {
  drive.stop(End::STOPPED, ms);
  sound.stop(End::STOPPED);
}

void Actions::setPower(const Power &p, uint32_t ms) {
  const Power old = power;
  power = p;  // first, so nothing is sent to a Nano without power
  if ((old.hubOn && !p.hubOn) || (!old.empty && p.empty)) stopAll(End::STOPPED, true, ms);
  if (old.hubOn == p.hubOn) return;
  // The Nano starts again with empty ports.
  memset(devices, 0, sizeof(devices));
  analogPins = 0;
  servos[0].angle = servos[1].angle = -1;
}

void Actions::loop(uint32_t ms) {
  parts.motors(drive.loop(ms, motion.heading(), motion.works(), power.cell1 + power.cell2));
  parts.tone(sound.loop(ms));
  for (uint8_t i = 0; i < 2; i++)
    if (servos[i].busy && static_cast<int32_t>(ms - servos[i].until) >= 0) servoEnds(i, End::FINISHED);
}

bool Actions::running(int32_t id) const {
  return drive.running(id) || sound.running(id) || (servos[0].busy && servos[0].id == id) || (servos[1].busy && servos[1].id == id);
}

bool Actions::ended(int32_t &id, End &why) {
  if (drive.ended(id, why) || sound.ended(id, why)) return true;
  if (!doneCount) return false;
  id = done[0].id;
  why = done[0].why;
  doneCount--;
  for (uint8_t n = 0; n < doneCount; n++) done[n] = done[n + 1];
  return true;
}

}  // namespace MihawkRobot
