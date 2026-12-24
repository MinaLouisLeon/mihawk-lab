#include "Live.h"
#include <stdarg.h>
#include <stdio.h>
#include "Message.h"

using namespace MihawkPort;

namespace MihawkRobot {

static const char START = 0x1E;
static const uint32_t SILENCE_MS = 2000;
static const uint32_t ANSWER_MS = 30000;  // for "Connect?" (D-028 point 36)
static const uint32_t IDLE_MS = 10000;    // a Bluetooth link that nobody uses
static const uint32_t SLOW_USB = 115200, FAST_USB = 921600;
// ---- Reading a message ----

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
  const int all = length;
  length = -1;
  receiveAll(link, line, all, ms);
}

void Live::receiveAll(Link link, const char *line, size_t length, uint32_t ms) {
  static jsmntok_t tokens[TOKENS];
  jsmn_parser parser;
  jsmn_init(&parser);
  const int count = jsmn_parse(&parser, line, length, tokens, TOKENS);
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
  while (act.ended(id, why)) ended(id, why);
}

// ---- Doing it ----

void Live::stopAll(End why, bool servosToo, uint32_t ms) {
  act.stopAll(why, servosToo, ms);
  tellEnded();
}

void Live::close(End why, uint32_t ms) {
  act.close(why, ms);
  tellEnded();
  problemsTold = 0;
  watchCount = 0;
  jobs.forget();
  if (fastUsb) body.usbSpeed(SLOW_USB);
  fastUsb = false;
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
  if (s.what == READ_BUTTON) {
    snprintf(text, size, "\"%s\"", held);
    return nullptr;
  }
  float v;
  if (const char *error = act.read(s, v, ms)) return error;
  if (s.what == READ_LINE) snprintf(text, size, "%s", v ? "true" : "false");
  else if (s.what == READ_DISTANCE) snprintf(text, size, "%.4g", v);
  else snprintf(text, size, "%d", static_cast<int>(lroundf(v)));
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
  act.motion.resetHeading();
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

void Live::wifiDown(Link link, uint32_t ms) {
  if (!open || owner != link) return;
  open = false;
  close(End::LOST, ms);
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
    if ((open && !silent && from != owner) || starting) return "busy";
    char protocol[8], name[sizeof(app)], key[KEY * 2 + 2];
    m.words(m.find("protocol"), protocol, sizeof(protocol));
    m.words(m.find("app"), name, sizeof(name));
    m.words(m.find("key"), key, sizeof(key));
    const bool fits = atoi(protocol) == 1;
    const bool known = from != Link::BLUETOOTH || useKey(key);  // Wi-Fi: its password was enough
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
        id, info.name, info.firmware, info.nano, info.card ? "true" : "false", act.powered().hubOn ? "true" : "false", known ? "true" : "false");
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
  if (is("launcher")) return nullptr;  // this is the Launcher
  if (const FileDo job = FileJobs::which(m, what); job != FileDo::NOTHING) {
    if (from == Link::BLUETOOTH) return "wrong-mode";
    if (!act.canAct(error)) return error;
    error = jobs.add(job, m, id);
    return error ? error : "";  // the answer comes when it is done
  }
  if (is("wifi.info") || is("wifi.newPassword")) {
    if (from != Link::USB) return "wrong-mode";
    if (is("wifi.info")) {
      reply("{\"id\":%d,\"ok\":true,\"name\":\"%s\",\"password\":\"%s\",\"on\":%s}", id, info.name, info.password, info.wifiOn ? "true" : "false");
      return "";
    }
    if (!act.powered().hubOn) return "hub-off";
    const char *password = body.newWifiPassword();
    if (!password) return "failed";
    reply("{\"id\":%d,\"ok\":true,\"password\":\"%s\"}", id, password);
    return "";
  }
  if (is("stop")) return stopAll(End::STOPPED, true, ms), nullptr;
  if (is("end")) return stopAll(End::STOPPED, false, ms), nullptr;

  // Motors
  if (is("motor.drive")) {
    float cm;
    if (!m.number("cm", cm) || fabsf(cm) > 10000 || !m.whole("speed", 1, 100, speed)) return "bad-value";
    return act.forward(id, cm, speed, ms);
  }
  if (is("motor.turn")) {
    float degrees;
    if (!m.number("deg", degrees) || fabsf(degrees) > 36000 || !m.whole("speed", 1, 100, speed)) return "bad-value";
    return act.turn(id, degrees, speed, ms);
  }
  if (is("motor.run")) {
    int left = 0, right = 0;
    if (!m.needed("left", -100, 100, left) || !m.needed("right", -100, 100, right)) return "bad-value";
    return act.run(left, right);
  }
  if (is("motor.stop")) return act.drive.stop(End::STOPPED, ms), nullptr;
  if (is("motor.testDrive")) return act.testDrive(id, ms);
  if (is("motor.setDistance")) {
    float cm;
    if (!m.number("cm", cm) || cm < 5 || cm > 500) return "bad-value";
    act.drive.setCmPerSecond(cm * 1000 / Drive::TEST_MS);
    body.saveCmPerSecond(act.drive.getCmPerSecond());
    return nullptr;
  }

  // Servos
  if (is("servo.move") || is("servo.off")) {
    int number = 0, angle = 0, time = 0;
    if (!m.needed("servo", 1, 2, number)) return "bad-value";
    if (is("servo.off")) return act.servoOff(number - 1);
    if (!m.needed("angle", 0, 180, angle) || !m.whole("ms", 0, 60000, time)) return "bad-value";
    return act.servoMove(id, number - 1, angle, time, ms);
  }

  // Screen
  if (is("face.show")) {
    const int face = m.find("face");
    for (int i = 0; i < MihawkScreens::FACES && face >= 0; i++) {
      if (!m.is(face, MihawkScreens::FACE_NAMES[i])) continue;
      if (!act.canAct(error)) return error;
      if (info.card && !info.pictures) return "not-found";  // the app sends them
      act.showFace(i);
      return info.card ? nullptr : "no-card";
    }
    return "bad-value";
  }
  if (is("face.value")) {
    Source s;
    if ((error = source(m, 0, s))) return error;
    if (s.what > READ_BATTERY) return "bad-value";
    return act.showValue(s, ms);
  }
  if (is("face.radar")) {
    int number = 0, port = 0;
    if (!m.needed("servo", 1, 2, number) || !m.needed("port", 1, 5, port)) return "bad-value";
    return act.showRadar(number - 1, port, ms);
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
    return act.play(id, notes, count, ms);
  }
  if (is("sound.stop")) return act.sound.stop(End::STOPPED), nullptr;

  // Ports and pins
  if (is("port.setup")) {
    int port = 0;
    const int device = m.find("device");
    if (!m.needed("port", 1, 5, port) || device < 0) return "bad-value";
    const uint8_t kind = m.is(device, "distance") ? PORT_DISTANCE : m.is(device, "line") ? PORT_LINE : m.is(device, "pins") ? PORT_PINS : PORT_NONE;
    if (!kind && !m.is(device, "none")) return "bad-value";
    const bool other = act.device(port) != kind;
    error = act.portSetup(port, kind, ms);
    if (!error && other) problemsTold &= ~(1 << (port - 1));
    return error;
  }
  if (is("pin.mode") || is("pin.write") || is("pin.pwm")) {
    const int name = m.find("pin");
    const int pin = name < 0 ? -1 : pinNumber(this, m.text + m.tokens[name].start, m.tokens[name].end - m.tokens[name].start);
    if (pin < 0) return "bad-value";
    if (is("pin.mode")) {
      static const char *const MODES[] = {"off", "input", "pullup", "output", "pwm", "analog"};
      const int mode = m.find("mode");
      for (int i = 0; i < 6 && mode >= 0; i++) {
        if (!m.is(mode, MODES[i])) continue;
        return act.pinMode(pin, static_cast<Mode>(i));
      }
      return "bad-value";
    }
    int v = 0;
    if (!m.needed("value", 0, is("pin.pwm") ? 255 : 1, v)) return "bad-value";
    return is("pin.pwm") ? act.pinPwm(pin, v) : act.pinWrite(pin, v);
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
    jobs.forget();
    if (fastUsb) body.usbSpeed(SLOW_USB);
    fastUsb = false;
  }
  act.loop(ms);
  tellEnded();
  if (!open || silent) return;
  act.updateScene(ms);

  const uint8_t problems = act.powered().hubOn ? body.portProblems() : 0;
  for (uint8_t port = 1; port <= 5; port++) {
    const uint8_t bit = 1 << (port - 1);
    if (act.device(port) != PORT_DISTANCE || (problems & bit) == (problemsTold & bit)) continue;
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
  const Moved moved = act.motion.add(x, y, z, turn, act.drive.moving(), ms);
  if (moved != Moved::NOTHING && connectedTo()) say("{\"event\":\"motion\",\"kind\":\"%s\"}", KINDS[static_cast<int>(moved)]);
}

void Live::setPower(const Power &p, uint32_t ms) {
  const Power old = act.powered();
  act.setPower(p, ms);
  tellEnded();
  if (old.hubOn != p.hubOn) problemsTold = 0;
  if (!connectedTo()) return;
  if (old.hubOn != p.hubOn) say("{\"event\":\"power\",\"hubOn\":%s}", p.hubOn ? "true" : "false");
  if (old.low != p.low || old.empty != p.empty)
    say("{\"event\":\"battery\",\"cell1\":%.2f,\"cell2\":%.2f,\"state\":\"%s\"}", p.cell1 / 1000.0, p.cell2 / 1000.0, p.empty ? "stopped" : p.low ? "low" : "ok");
}

void Live::button(const char *name, bool pressed) {
  held = pressed ? name : "none";
  if (connectedTo()) say("{\"event\":\"button\",\"button\":\"%s\",\"pressed\":%s}", name, pressed ? "true" : "false");
}

void Live::fileAnswer(const FileJob &job, const char *json) {
  if (!jobs.current(job) || !open) return;  // nobody waits for it any more
  char text[LONGEST + 1];
  const int n = snprintf(text, sizeof(text), "%c%s\n", START, json);
  if (n > 0 && n < static_cast<int>(sizeof(text))) body.send(owner, text, n);
}

void Live::programStarts(const char *name, uint32_t ms) {
  starting = true;
  if (!open) return;
  stopAll(End::STOPPED, true, ms);
  say("{\"event\":\"program\",\"state\":\"started\",\"name\":\"%s\"}", Written(name).text);
  close(End::STOPPED, ms);
  open = false;
  if (owner == Link::BLUETOOTH) body.hangUp();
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
