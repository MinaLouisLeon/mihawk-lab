#include "Live.h"
#include <math.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define JSMN_STATIC
#include <jsmn.h>  // comes with the ESP32 tools

using namespace MihawkPort;
using MihawkScreens::NOTHING_CM;
using MihawkScreens::Scene;

namespace MihawkRobot {

static const char START = 0x1E;
static const uint32_t SILENCE_MS = 2000;
static const uint32_t ANSWER_MS = 30000;  // for "Connect?" (D-028 point 36)
static const uint32_t IDLE_MS = 10000;    // a Bluetooth link that nobody uses
static const uint32_t SLOW_USB = 115200, FAST_USB = 921600;
static const uint32_t SCENE_EVERY_MS = 66;  // as often as the Nano measures a distance
static const uint32_t SWEEP_MS = 3000;      // the radar, from one side to the other (start value)
static const uint32_t RADAR_START_MS = 500;
static const uint32_t FIRST_VALUE_MS = 500;  // a distance sensor that was just set up
static const uint8_t LINE_SIGNAL = 0;  // signal 1 (A) of its port (D-028)
// Servo MG90S, start values
static const int SERVO_0_US = 500, SERVO_180_US = 2400;
static const int SERVO_MS_PER_DEGREE = 2;
static int servoUs(int angle) { return SERVO_0_US + (SERVO_180_US - SERVO_0_US) * angle / 180; }

enum : uint8_t { PORT_NONE, PORT_DISTANCE, PORT_LINE, PORT_PINS };
enum : uint8_t { READ_DISTANCE, READ_LINE, READ_MOTION, READ_BATTERY, READ_BUTTON, READ_PIN };

// ---- Reading a message ----

struct Live::Message {
  const char *text;
  jsmntok_t *tokens;
  int count;

  int next(int i) const {  // the token after this one and everything inside it
    const int end = tokens[i].end;
    do i++;
    while (i < count && tokens[i].start < end);
    return i;
  }
  bool is(int i, const char *words) const {
    const int n = tokens[i].end - tokens[i].start;
    return tokens[i].type == JSMN_STRING && static_cast<int>(strlen(words)) == n && !strncmp(text + tokens[i].start, words, n);
  }
  int find(const char *key, int object = 0) const {
    if (tokens[object].type != JSMN_OBJECT) return -1;
    int i = object + 1;
    for (int pair = 0; pair < tokens[object].size && i + 1 < count; pair++) {
      if (is(i, key)) return i + 1;
      i = next(i + 1);
    }
    return -1;
  }
  bool number(int i, float &v) const {
    if (i < 0 || tokens[i].type != JSMN_PRIMITIVE) return false;
    char *end;
    v = strtof(text + tokens[i].start, &end);
    return end == text + tokens[i].end && isfinite(v);
  }
  bool number(const char *key, float &v) const { return number(find(key), v); }
  // An optional whole number between two limits.
  bool whole(const char *key, int low, int high, int &v, int object = 0) const {
    const int i = find(key, object);
    float f;
    if (i < 0) return true;
    if (!number(i, f) || f < low || f > high) return false;
    v = static_cast<int>(lroundf(f));
    return true;
  }
  bool needed(const char *key, int low, int high, int &v, int object = 0) const {
    return find(key, object) >= 0 && whole(key, low, high, v, object);
  }
  // Copies a string; letters that are written as \uXXXX become UTF-8.
  void words(int i, char *to, size_t size) const {
    size_t n = 0;
    if (i >= 0 && tokens[i].type == JSMN_STRING) {
      for (int at = tokens[i].start; at < tokens[i].end; at++) {
        char out[4] = {text[at]};
        size_t bytes = 1;
        if (text[at] == '\\') {
          const char c = text[++at];
          if (c == 'u') {
            char hex[5] = {};
            memcpy(hex, text + at + 1, 4);
            at += 4;
            const unsigned u = strtoul(hex, nullptr, 16);
            if (u < 0x20 || (u >= 0xD800 && u < 0xE000)) continue;  // no emoji on the hub
            if (u < 0x80) out[0] = u;
            else if (u < 0x800) out[0] = 0xC0 | u >> 6, out[1] = 0x80 | (u & 63), bytes = 2;
            else out[0] = 0xE0 | u >> 12, out[1] = 0x80 | (u >> 6 & 63), out[2] = 0x80 | (u & 63), bytes = 3;
          } else if (c == 'n' || c == 't' || c == 'r' || c == 'b' || c == 'f') out[0] = ' ';
          else out[0] = c;
        }
        // Never half a letter at the end.
        if (n + bytes >= size) break;
        if ((text[at] & 0xC0) == 0xC0 && bytes == 1) {
          const size_t whole = (text[at] & 0xE0) == 0xC0 ? 2 : (text[at] & 0xF0) == 0xE0 ? 3 : 4;
          if (n + whole >= size) break;
        }
        memcpy(to + n, out, bytes);
        n += bytes;
      }
    }
    to[n] = 0;
  }
};

void Live::receive(Link link, char c, uint32_t ms) {
  auto &line = incoming[static_cast<int>(link)].line;
  auto &length = incoming[static_cast<int>(link)].length;
  if (c == START) {
    length = 0;
    return;
  }
  if (length < 0) return;
  if (c != '\n') {
    if (length < LONGEST) line[length++] = c;
    else length = -1;  // too long: ignored
    return;
  }
  line[length] = 0;
  static jsmntok_t tokens[TOKENS];
  jsmn_parser parser;
  jsmn_init(&parser);
  const int count = jsmn_parse(&parser, line, length, tokens, TOKENS);
  length = -1;
  from = link;
  if (count < 1 || tokens[0].type != JSMN_OBJECT) {
    reply("{\"ok\":false,\"error\":\"bad-value\"}");
    return;
  }
  if (open && link == owner) {
    heard = ms;
    silent = false;
  }
  const Message m = {line, tokens, count};
  const char *error = handle(m, ms);
  if (error && !*error) return;  // it has answered by itself
  int id = 0;
  char start[24] = "";
  if (m.needed("id", 0, 1 << 24, id)) snprintf(start, sizeof(start), "\"id\":%d,", id);
  if (error) reply("{%s\"ok\":false,\"error\":\"%s\"}", start, error);
  else reply("{%s\"ok\":true}", start);
  tellEnded();
}

void Live::say(const char *format, ...) {
  va_list values;
  va_start(values, format);
  tell(owner, format, values);
  va_end(values);
}

void Live::reply(const char *format, ...) {
  va_list values;
  va_start(values, format);
  tell(from, format, values);
  va_end(values);
}

void Live::tell(Link link, const char *format, va_list values) {
  char text[600];
  text[0] = START;
  int n = vsnprintf(text + 1, sizeof(text) - 2, format, values);
  if (n < 0 || n > static_cast<int>(sizeof(text)) - 3) return;
  text[n + 1] = '\n';
  body.send(link, text, n + 2);
}

void Live::ended(int32_t id, End why) {
  if (!open) return;
  if (why == End::FINISHED) {
    say("{\"event\":\"done\",\"id\":%ld}", static_cast<long>(id));
    return;
  }
  const char *words = why == End::REPLACED ? "replaced" : why == End::STUCK ? "stuck" : why == End::LOST ? "lost" : "stop";
  say("{\"event\":\"done\",\"id\":%ld,\"stopped\":true,\"why\":\"%s\"}", static_cast<long>(id), words);
}

void Live::tellEnded() {
  int32_t id;
  End why;
  while (drive.ended(id, why)) ended(id, why);
  while (sound.ended(id, why)) ended(id, why);
}

// ---- Doing it ----

void Live::stopAll(End why, bool servosToo, uint32_t ms) {
  drive.stop(why, ms);
  sound.stop(why);
  tellEnded();
  radar.on = false;
  shows = Scene();
  if (!servosToo) return;
  for (auto &s : servos) {
    if (s.busy) ended(s.id, why);
    s.busy = false;
  }
  for (uint8_t i = 0; i < 2; i++) {
    if (servos[i].angle >= 0 && power.hubOn) body.servoOff(i);
    servos[i].angle = -1;  // someone may turn it by hand now
  }
}

void Live::stopRadar() {
  if (!radar.on) return;
  radar.on = false;
  shows = Scene();
}

void Live::close(End why, uint32_t ms) {
  stopAll(why, true, ms);
  if (power.hubOn) body.nanoStop();
  memset(devices, 0, sizeof(devices));
  analogPins = problemsTold = 0;
  watchCount = 0;
  if (fastUsb) body.usbSpeed(SLOW_USB);
  fastUsb = false;
}

bool Live::canAct(const char *&error) const {
  error = !power.hubOn ? "hub-off" : power.empty ? "battery-low" : nullptr;
  return !error;
}

static int pinNumber(const Live *, const char *text, int n) {  // PORT1_A ... PORT5_B
  if (n != 7 || strncmp(text, "PORT", 4) || text[4] < '1' || text[4] > '5' || text[5] != '_' || (text[6] != 'A' && text[6] != 'B')) return -1;
  return (text[4] - '1') * 2 + (text[6] - 'A');
}

const char *Live::source(const Message &m, int object, Source &s) {
  static const char *const NAMES[] = {"distance", "line", "motion", "battery", "button", "pin"};
  const int what = m.find("source", object);
  if (what < 0) return "bad-value";
  for (s.what = 0; s.what < 6; s.what++)
    if (m.is(what, NAMES[s.what])) break;
  if (s.what == 6) return "bad-value";
  s.at = 0;
  if (s.what == READ_DISTANCE || s.what == READ_LINE) {
    int port = 0;
    if (!m.needed("port", 1, 5, port, object)) return "bad-value";
    s.at = port;
  }
  if (s.what == READ_PIN) {
    const int i = m.find("pin", object);
    const int pin = i < 0 ? -1 : pinNumber(this, m.text + m.tokens[i].start, m.tokens[i].end - m.tokens[i].start);
    if (pin < 0) return "bad-value";
    s.at = pin;
  }
  return nullptr;
}

const char *Live::value(const Source &s, char *text, size_t size, uint32_t ms) {
  uint16_t bits, analog[4];
  switch (s.what) {
    case READ_MOTION:
      if (!motion.works()) return "no-device";
      snprintf(text, size, "%d", static_cast<int>(lroundf(motion.heading())));
      return nullptr;
    case READ_BATTERY:
      if (!power.hubOn) return "hub-off";
      snprintf(text, size, "%u", power.percent);
      return nullptr;
    case READ_BUTTON: snprintf(text, size, "\"%s\"", held); return nullptr;
  }
  if (!power.hubOn) return "hub-off";
  if (s.what == READ_DISTANCE) {
    if (devices[s.at] != PORT_DISTANCE) return "wrong-mode";
    uint16_t mm, age;
    uint8_t problem;
    if (!body.distance(s.at, mm, age, problem)) return "failed";
    if (problem) return "no-device";
    // Not measured since it was set up: the first value comes in a moment.
    const uint32_t since = ms - setupAt[s.at];
    if (since < FIRST_VALUE_MS && age + 20u >= since) return "busy";
    const float cm = mm == NOTHING_IN_RANGE || mm > NOTHING_CM * 10 ? NOTHING_CM : mm / 10.0f;
    snprintf(text, size, "%.4g", cm);
    return nullptr;
  }
  if (s.what == READ_LINE ? devices[s.at] != PORT_LINE : devices[s.at / 2 + 1] != PORT_PINS) return "wrong-mode";
  if (!body.pins(bits, analog)) return "failed";
  if (s.what == READ_LINE) snprintf(text, size, "%s", bits >> ((s.at - 1) * 2 + LINE_SIGNAL) & 1 ? "true" : "false");
  else if (s.at % 2 == 0 && s.at < 8 && (analogPins >> (s.at / 2) & 1)) snprintf(text, size, "%u", analog[s.at / 2]);
  else snprintf(text, size, "%d", bits >> s.at & 1);
  return nullptr;
}

// ---- Connecting ----

// This app is the one from now on.
void Live::take(Link link, const char *name, uint32_t ms) {
  if (open) {
    if (link != owner) open = false;  // the old app is gone; it gets no more messages
    close(End::STOPPED, ms);
  }
  snprintf(app, sizeof(app), "%s", name);
  open = true;
  owner = link;
  silent = false;
  heard = ms;
  motion.resetHeading();
}

void Live::loadKeys(const uint8_t *stored, int count) {
  keyCount = count < KEYS ? count : KEYS;
  memcpy(keys, stored, keyCount * KEY);
}

// Is it one of ours? Then it becomes the first, so the one that is replaced is always the oldest.
bool Live::useKey(const char *hex) {
  uint8_t key[KEY];
  if (strlen(hex) != KEY * 2) return false;
  for (int i = 0; i < KEY; i++) {
    int byte = 0;
    for (int n = 0; n < 2; n++) {
      const char c = hex[i * 2 + n];
      const int v = c >= '0' && c <= '9' ? c - '0' : c >= 'a' && c <= 'f' ? c - 'a' + 10 : -1;
      if (v < 0) return false;
      byte = byte << 4 | v;
    }
    key[i] = static_cast<uint8_t>(byte);
  }
  for (int i = 0; i < keyCount; i++) {
    if (memcmp(keys[i], key, KEY)) continue;
    if (i) {
      memmove(keys[1], keys[0], i * KEY);
      memcpy(keys[0], key, KEY);
      body.saveKeys(keys[0], keyCount);
    }
    return true;
  }
  return false;
}

void Live::answer(bool yes, uint32_t ms) {
  if (!asking) return;
  asking = false;
  from = Link::BLUETOOTH;
  if (!yes) {
    reply("{\"event\":\"pair\",\"accepted\":false}");
    body.hangUp();
    return;
  }
  if (keyCount < KEYS) keyCount++;
  memmove(keys[1], keys[0], (keyCount - 1) * KEY);
  body.random(keys[0], KEY);
  body.saveKeys(keys[0], keyCount);
  take(Link::BLUETOOTH, asker, ms);
  char hex[KEY * 2 + 1];
  for (int i = 0; i < KEY; i++) snprintf(hex + i * 2, 3, "%02x", keys[0][i]);
  say("{\"event\":\"pair\",\"accepted\":true,\"key\":\"%s\"}", hex);
}

void Live::bluetoothUp(uint32_t ms) {
  linked = true;
  greeted = false;
  idleSince = ms;
  incoming[static_cast<int>(Link::BLUETOOTH)].length = -1;
}

void Live::bluetoothDown(uint32_t ms) {
  linked = greeted = asking = false;
  if (!open || owner != Link::BLUETOOTH) return;
  open = false;  // the app says hello again, with its key
  close(End::LOST, ms);
}

// Answers an error word, nullptr for "ok", or "" if it has answered by itself.
const char *Live::handle(const Message &m, uint32_t ms) {
  const int what = m.find("do");
  if (what < 0 || m.tokens[what].type != JSMN_STRING) return "bad-value";
  const auto is = [&](const char *name) { return m.is(what, name); };
  int id = 0;
  if (!m.whole("id", 0, 1 << 24, id)) return "bad-value";
  const char *error = nullptr;
  int speed = Drive::DEFAULT_SPEED;

  if (is("hello")) {
    if (open && !silent && from != owner) return "busy";
    char protocol[8], name[sizeof(app)], key[KEY * 2 + 2];
    m.words(m.find("protocol"), protocol, sizeof(protocol));
    m.words(m.find("app"), name, sizeof(name));
    m.words(m.find("key"), key, sizeof(key));
    const bool fits = atoi(protocol) == 1;
    const bool known = from == Link::USB || useKey(key);
    if (from == Link::BLUETOOTH) {
      greeted = fits;
      asking = false;
    }
    if (fits && known) take(from, name, ms);
    else if (open && from == owner) {
      close(End::STOPPED, ms);
      open = false;
    }
    reply("{\"id\":%d,\"ok\":true,\"name\":\"%s\",\"protocol\":\"1.0\",\"firmware\":\"%s\",\"nano\":\"%s\",\"mode\":\"launcher\",\"card\":%s,\"hubOn\":%s,\"paired\":%s}",
        id, info.name, info.firmware, info.nano, info.card ? "true" : "false", power.hubOn ? "true" : "false", known ? "true" : "false");
    return "";
  }
  if (is("bye")) {
    reply("{\"id\":%d,\"ok\":true}", id);
    if (open && from == owner) {
      close(End::STOPPED, ms);
      open = false;
    }
    if (from == Link::BLUETOOTH) {
      asking = false;
      body.hangUp();
    }
    return "";
  }
  if (is("pair") && from == Link::BLUETOOTH && !(open && from == owner)) {
    if (open && !silent) return "busy";
    if (!greeted) return "not-paired";
    m.words(m.find("app"), asker, sizeof(asker));
    asking = true;
    askedAt = ms;
    return nullptr;
  }
  if (!open || from != owner) return "not-paired";
  if (is("pair")) {
    reply("{\"id\":%d,\"ok\":true}", id);
    say("{\"event\":\"pair\",\"accepted\":true}");
    return "";
  }
  if (is("ping")) return nullptr;
  if (is("usb.speed")) {
    if (from != Link::USB) return "wrong-mode";
    int baud = 0;
    if (!m.needed("baud", SLOW_USB, FAST_USB, baud) || (baud != SLOW_USB && baud != FAST_USB)) return "bad-value";
    reply("{\"id\":%d,\"ok\":true}", id);
    body.usbSpeed(baud);
    fastUsb = baud == FAST_USB;
    return "";
  }
  if (is("stop")) return stopAll(End::STOPPED, true, ms), nullptr;
  if (is("end")) return stopAll(End::STOPPED, false, ms), nullptr;

  // Motors
  if (is("motor.drive")) {
    float cm;
    if (!m.number("cm", cm) || fabsf(cm) > 10000 || !m.whole("speed", 1, 100, speed)) return "bad-value";
    if (canAct(error)) drive.drive(id, cm, speed, ms);
    return error;
  }
  if (is("motor.turn")) {
    float degrees;
    if (!m.number("deg", degrees) || fabsf(degrees) > 36000 || !m.whole("speed", 1, 100, speed)) return "bad-value";
    if (!canAct(error)) return error;
    if (!motion.works()) return "no-device";
    drive.turn(id, degrees, speed, ms);
    return nullptr;
  }
  if (is("motor.run")) {
    int left = 0, right = 0;
    if (!m.needed("left", -100, 100, left) || !m.needed("right", -100, 100, right)) return "bad-value";
    if (canAct(error)) drive.run(left, right);
    return error;
  }
  if (is("motor.stop")) return drive.stop(End::STOPPED, ms), nullptr;
  if (is("motor.testDrive")) {
    if (canAct(error)) drive.testDrive(id, ms);
    return error;
  }
  if (is("motor.setDistance")) {
    float cm;
    if (!m.number("cm", cm) || cm < 5 || cm > 500) return "bad-value";
    drive.setCmPerSecond(cm * 1000 / Drive::TEST_MS);
    body.saveCmPerSecond(drive.getCmPerSecond());
    return nullptr;
  }

  // Servos
  if (is("servo.move") || is("servo.off")) {
    int number = 0, angle = 0, time = 0;
    if (!m.needed("servo", 1, 2, number)) return "bad-value";
    auto &s = servos[number - 1];
    if (radar.servo == number - 1) stopRadar();  // the block takes its servo over
    if (is("servo.off")) {
      if (s.busy) ended(s.id, End::STOPPED);
      s.busy = false;
      s.angle = -1;
      if (!canAct(error)) return error;
      return body.servoOff(number - 1) ? nullptr : "failed";
    }
    if (!m.needed("angle", 0, 180, angle) || !m.whole("ms", 0, 60000, time)) return "bad-value";
    if (!canAct(error)) return error;
    if (!body.servo(number - 1, servoUs(angle), time)) return "failed";
    if (s.busy) ended(s.id, End::REPLACED);
    // A servo can't tell when it has arrived, so the time is estimated.
    const int way = s.angle < 0 ? 180 : abs(angle - s.angle);
    const int needs = way * SERVO_MS_PER_DEGREE;
    s = {true, id, ms + (time > needs ? time : needs) + 50, angle};
    return nullptr;
  }

  // Screen
  if (is("face.show")) {
    const int face = m.find("face");
    for (int i = 0; i < MihawkScreens::FACES && face >= 0; i++) {
      if (!m.is(face, MihawkScreens::FACE_NAMES[i])) continue;
      if (!canAct(error)) return error;
      stopRadar();
      shows = Scene();
      shows.kind = Scene::FACE;
      shows.face = i;
      return nullptr;
    }
    return "bad-value";
  }
  if (is("face.value")) {
    Source s;
    char text[16];
    if ((error = source(m, 0, s))) return error;
    if (s.what > READ_BATTERY) return "bad-value";
    if (!canAct(error)) return error;
    error = value(s, text, sizeof(text), ms);
    if (error && strcmp(error, "busy") && !(s.what == READ_DISTANCE && !strcmp(error, "no-device"))) return error;
    static const Scene::Kind KINDS[] = {Scene::DISTANCE, Scene::LINE, Scene::MOTION, Scene::BATTERY};
    stopRadar();
    shows = Scene();
    shows.kind = KINDS[s.what];
    shows.port = s.at;
    showsAt = ms - SCENE_EVERY_MS;
    return nullptr;
  }
  if (is("face.radar")) {
    int number = 0, port = 0;
    if (!m.needed("servo", 1, 2, number) || !m.needed("port", 1, 5, port)) return "bad-value";
    if (!canAct(error)) return error;
    if (devices[port] != PORT_DISTANCE) return "wrong-mode";
    if (radar.on && radar.servo == number - 1 && shows.port == port) return nullptr;  // for example in a loop
    if (!body.servo(number - 1, servoUs(0), RADAR_START_MS)) return "failed";
    auto &s = servos[number - 1];
    if (s.busy) ended(s.id, End::REPLACED);
    s.busy = false;
    s.angle = 0;
    radar = {true, static_cast<uint8_t>(number - 1), ms + RADAR_START_MS};
    shows = Scene();
    shows.kind = Scene::RADAR;
    shows.port = port;
    shows.toLeft = true;
    showsAt = ms;
    return nullptr;
  }

  // Sound
  if (is("sound.note") || is("sound.melody")) {
    static Sound::Note notes[Sound::MOST_NOTES];
    int count = 0;
    const auto add = [&](int name, int time) {
      char words[6];
      float length;
      m.words(name, words, sizeof(words));
      const int hz = name < 0 ? -1 : noteToHz(words);
      if (hz < 0 || count >= Sound::MOST_NOTES || !m.number(time, length) || length < 1 || length > 60000) return false;
      notes[count++] = {static_cast<uint16_t>(hz), static_cast<uint16_t>(length)};
      return true;
    };
    if (is("sound.note")) {
      if (!add(m.find("note"), m.find("ms"))) return "bad-value";
    } else {
      const int list = m.find("notes");
      if (list < 0 || m.tokens[list].type != JSMN_ARRAY || !m.tokens[list].size) return "bad-value";
      int i = list + 1;
      for (int n = 0; n < m.tokens[list].size; n++, i = m.next(i))
        if (m.tokens[i].type != JSMN_ARRAY || m.tokens[i].size != 2 || !add(i + 1, i + 2)) return "bad-value";
    }
    if (canAct(error)) sound.play(id, notes, count, ms);
    return error;
  }
  if (is("sound.stop")) return sound.stop(End::STOPPED), nullptr;

  // Ports and pins
  if (is("port.setup")) {
    int port = 0;
    const int device = m.find("device");
    if (!m.needed("port", 1, 5, port) || device < 0) return "bad-value";
    const uint8_t kind = m.is(device, "distance") ? PORT_DISTANCE : m.is(device, "line") ? PORT_LINE : m.is(device, "pins") ? PORT_PINS : PORT_NONE;
    if (!kind && !m.is(device, "none")) return "bad-value";
    if (!canAct(error)) return error;
    if (devices[port] == kind && kind != PORT_PINS) return nullptr;
    const Device nano = kind == PORT_DISTANCE ? DEVICE_DISTANCE : kind == PORT_NONE ? DEVICE_NONE : DEVICE_PINS;
    if (!body.portSetup(port, nano)) return "failed";
    if (kind == PORT_LINE && !body.pinMode((port - 1) * 2 + LINE_SIGNAL, MODE_INPUT)) return "failed";
    devices[port] = kind;
    setupAt[port] = ms;
    if (port < 5) analogPins &= ~(1 << (port - 1));
    problemsTold &= ~(1 << (port - 1));
    return nullptr;
  }
  if (is("pin.mode") || is("pin.write") || is("pin.pwm")) {
    const int name = m.find("pin");
    const int pin = name < 0 ? -1 : pinNumber(this, m.text + m.tokens[name].start, m.tokens[name].end - m.tokens[name].start);
    if (pin < 0) return "bad-value";
    if (!canAct(error)) return error;
    if (devices[pin / 2 + 1] != PORT_PINS) return "wrong-mode";
    if (is("pin.mode")) {
      static const char *const MODES[] = {"off", "input", "pullup", "output", "pwm", "analog"};
      const int mode = m.find("mode");
      for (int i = 0; i < 6 && mode >= 0; i++) {
        if (!m.is(mode, MODES[i])) continue;
        if (i == MODE_ANALOG && (pin % 2 || pin >= 8)) return "bad-value";  // signal 1 of ports 1-4 only
        if (!body.pinMode(pin, static_cast<Mode>(i))) return "failed";
        if (pin % 2 == 0 && pin < 8) analogPins = i == MODE_ANALOG ? analogPins | 1 << (pin / 2) : analogPins & ~(1 << (pin / 2));
        return nullptr;
      }
      return "bad-value";
    }
    int v = 0;
    if (!m.needed("value", 0, is("pin.pwm") ? 255 : 1, v)) return "bad-value";
    return (is("pin.pwm") ? body.pinPwm(pin, v) : body.pinWrite(pin, v)) ? nullptr : "failed";
  }

  // Reading
  if (is("read")) {
    Source s;
    char text[16];
    if ((error = source(m, 0, s)) || (error = value(s, text, sizeof(text), ms))) return error;
    reply("{\"id\":%d,\"ok\":true,\"value\":%s}", id, text);
    return "";
  }
  if (is("watch")) {
    const int list = m.find("list");
    int every = 100;
    if (list < 0 || m.tokens[list].type != JSMN_ARRAY || m.tokens[list].size > WATCHED || !m.whole("everyMs", 50, 60000, every)) return "bad-value";
    Source all[WATCHED];
    int i = list + 1;
    for (int n = 0; n < m.tokens[list].size; n++, i = m.next(i))
      if ((error = source(m, i, all[n]))) return error;
    watchCount = m.tokens[list].size;
    memcpy(watched, all, sizeof(all));
    watchEvery = every;
    watchLast = ms;
    return nullptr;
  }
  return "unknown";
}

// ---- Things that happen by themselves ----

void Live::updateScene(uint32_t ms) {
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
      body.servo(radar.servo, servoUs(s.angle), SWEEP_MS);
    }
  }
  if (shows.kind < Scene::DISTANCE || ms - showsAt < SCENE_EVERY_MS) return;
  showsAt = ms;
  const uint8_t what = shows.kind == Scene::RADAR || shows.kind == Scene::DISTANCE ? READ_DISTANCE
                     : shows.kind == Scene::LINE ? READ_LINE : shows.kind == Scene::MOTION ? READ_MOTION : READ_BATTERY;
  if (radar.on) {
    const int done = (ms - radar.since) * 180 / SWEEP_MS;
    shows.angle = shows.toLeft ? done : 180 - done;
  }
  char text[16];
  const char *error = value({what, shows.port}, text, sizeof(text), ms);
  shows.missing = error && what == READ_DISTANCE && !strcmp(error, "no-device");
  if (error) return;  // the last value stays
  shows.known = true;
  shows.value = what == READ_LINE ? *text == 't' : static_cast<int>(lroundf(strtof(text, nullptr)));
}

void Live::loop(uint32_t ms) {
  if (asking && ms - askedAt >= ANSWER_MS) answer(false, ms);
  if (asking || (connectedTo() && owner == Link::BLUETOOTH)) idleSince = ms;
  else if (linked && ms - idleSince >= IDLE_MS) {  // so others can see the hub again
    idleSince = ms;
    body.hangUp();
  }
  if (open && !silent && ms - heard >= SILENCE_MS) {  // the cable is out, or the app stopped
    silent = true;
    stopAll(End::LOST, true, ms);
    if (fastUsb) body.usbSpeed(SLOW_USB);
    fastUsb = false;
  }
  body.motors(drive.loop(ms, motion.heading(), motion.works(), power.cell1 + power.cell2));
  body.tone(sound.loop(ms));
  tellEnded();
  for (auto &s : servos)
    if (s.busy && static_cast<int32_t>(ms - s.until) >= 0) {
      s.busy = false;
      ended(s.id, End::FINISHED);
    }
  if (!open || silent) return;
  updateScene(ms);

  const uint8_t problems = power.hubOn ? body.portProblems() : 0;
  for (uint8_t port = 1; port <= 5; port++) {
    const uint8_t bit = 1 << (port - 1);
    if (devices[port] != PORT_DISTANCE || (problems & bit) == (problemsTold & bit)) continue;
    problemsTold ^= bit;
    if (problems & bit) say("{\"event\":\"port\",\"port\":%u,\"problem\":\"missing\"}", port);
  }

  if (watchCount && ms - watchLast >= watchEvery) {
    watchLast = ms;
    char text[WATCHED * 12 + 1] = "";
    size_t n = 0;
    for (int i = 0; i < watchCount; i++) {
      char one[11];
      if (value(watched[i], one, sizeof(one), ms)) strcpy(one, "null");
      n += snprintf(text + n, sizeof(text) - n, i ? ",%s" : "%s", one);
    }
    say("{\"event\":\"values\",\"values\":[%s]}", text);
  }
}

void Live::motionReading(float x, float y, float z, float turn, uint32_t ms) {
  static const char *const KINDS[] = {"", "pickup", "shake", "bump"};
  const Moved moved = motion.add(x, y, z, turn, drive.moving(), ms);
  if (moved != Moved::NOTHING && connectedTo()) say("{\"event\":\"motion\",\"kind\":\"%s\"}", KINDS[static_cast<int>(moved)]);
}

void Live::setPower(const Power &p, uint32_t ms) {
  const Power old = power;
  power = p;  // first, so nothing is sent to a Nano without power
  if ((old.hubOn && !p.hubOn) || (!old.empty && p.empty)) stopAll(End::STOPPED, true, ms);
  if (old.hubOn != p.hubOn) {
    // The Nano starts again with empty ports.
    memset(devices, 0, sizeof(devices));
    analogPins = problemsTold = 0;
    servos[0].angle = servos[1].angle = -1;
  }
  if (!connectedTo()) return;
  if (old.hubOn != p.hubOn) say("{\"event\":\"power\",\"hubOn\":%s}", p.hubOn ? "true" : "false");
  if (old.low != p.low || old.empty != p.empty)
    say("{\"event\":\"battery\",\"cell1\":%.2f,\"cell2\":%.2f,\"state\":\"%s\"}", p.cell1 / 1000.0, p.cell2 / 1000.0, p.empty ? "stopped" : p.low ? "low" : "ok");
}

void Live::button(const char *name, bool pressed) {
  held = pressed ? name : "none";
  if (connectedTo()) say("{\"event\":\"button\",\"button\":\"%s\",\"pressed\":%s}", name, pressed ? "true" : "false");
}

void Live::disconnect(uint32_t ms) {
  if (!open) return;
  stopAll(End::STOPPED, true, ms);
  say("{\"event\":\"disconnected\"}");
  close(End::STOPPED, ms);
  open = false;
  if (owner != Link::BLUETOOTH) return;
  if (keyCount) {  // the first key is the one in use
    memmove(keys[0], keys[1], --keyCount * KEY);
    body.saveKeys(keys[0], keyCount);
  }
  body.hangUp();
}

}  // namespace MihawkRobot
