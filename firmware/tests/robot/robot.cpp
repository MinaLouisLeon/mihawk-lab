// Runs the real live-mode code on the computer, with a pretend robot instead of the hub's parts.
// The test (robot.test.mjs) sends one command per line. The answer is what happened, then "=".
#include <MihawkRobot.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <filesystem>
#include <fstream>
#include <string>
#include <vector>

using namespace MihawkRobot;
using namespace MihawkPort;

static uint32_t now = 1000;

// Two wheels, a battery and a motion sensor with a drift. The left wheel is a little stronger,
// as real TT motors are never the same.
struct Robot : Body {
  Drive::Output power = {0, 0, false};
  double left = 0, right = 0;  // wheel speed, cm/s
  double cm = 0, degrees = 0;  // positive = right
  double stronger = 1.08, drift = 1.5, volts = 8.0;
  bool stuck = false, nano = true;
  int hz = 0;
  uint16_t mm = 123, bits = 0, analog[4] = {};
  uint8_t problem = 0, problems = 0;
  uint32_t measured = 0;

  void step(double s) {
    const auto speed = [&](int p) {
      const double v = fabs(p / 1000.0 * volts);
      return v < 1.2 ? 0 : (v - 1.2) / 4.8 * 70 * (p < 0 ? -1 : 1);
    };
    const double wantLeft = stuck ? 0 : speed(power.left) * stronger, wantRight = stuck ? 0 : speed(power.right);
    left += (wantLeft - left) * s / 0.08;
    right += (wantRight - right) * s / 0.08;
    cm += (left + right) / 2 * s;
    degrees += (left - right) / 13 * s * 57.2958;  // wheels 13 cm apart
  }
  double turning() const { return (left - right) / 13 * 57.2958; }

  void motors(const Drive::Output &p) override { power = p; }
  void tone(int f) override {
    if (f != hz) printf("tone %d\n", f);
    hz = f;
  }
  bool radio = true;
  const char *newWifiPassword() override { return radio ? "newpass2" : nullptr; }
  void hangUp() override { printf("hang up\n"); }
  void random(uint8_t *bytes, size_t count) override {
    static uint8_t next = 0;
    next++;
    while (count--) *bytes++ = next;
  }
  void saveKeys(const uint8_t *k, int count) override {
    printf("keys");
    for (int i = 0; i < count; i++) printf(" %d", k[i * Live::KEY]);
    printf("\n");
  }
  void send(Link link, const char *text, size_t length) override {
    if (*text != 0x1E || text[length - 1] != '\n') printf("wrong frame\n");
    if (link >= Link::WIFI) printf("%d", static_cast<int>(link) - static_cast<int>(Link::WIFI));
    printf("%s %.*s", link == Link::USB || link >= Link::WIFI ? "<" : "<<", static_cast<int>(length) - 1, text + 1);
  }
  void usbSpeed(uint32_t baud) override { printf("usb %u\n", baud); }
  void saveCmPerSecond(float v) override { printf("save %.1f\n", v); }
  bool did(const char *what, int a, int b = -1, int c = -1) {
    printf("nano %s %d", what, a);
    if (b >= 0) printf(" %d", b);
    if (c >= 0) printf(" %d", c);
    printf("\n");
    return nano;
  }
  bool servo(uint8_t s, uint16_t us, uint16_t ms) override { return did("servo", s, us, ms); }
  bool servoOff(uint8_t s) override { return did("servoOff", s); }
  bool nanoStop() override { return did("stop", 0); }
  bool portSetup(uint8_t port, Device d) override {
    measured = now;
    return did("port", port, d);
  }
  bool distance(uint8_t, uint16_t &v, uint16_t &age, uint8_t &p) override {
    v = mm;
    age = static_cast<uint16_t>(now - measured > 70 ? 30 : now - measured);
    p = problem;
    return nano;
  }
  bool pinMode(uint8_t pin, Mode m) override { return did("mode", pin, m); }
  bool pinWrite(uint8_t pin, bool high) override { return did("write", pin, high); }
  bool pinPwm(uint8_t pin, uint8_t v) override { return did("pwm", pin, v); }
  bool pins(uint16_t &b, uint16_t a[4]) override {
    b = bits;
    memcpy(a, analog, sizeof(analog));
    return nano;
  }
  uint8_t portProblems() override { return problems; }
} robot;

static Live live(robot);

// The card: a folder on this computer. The power can go after any number of changes to it.
struct Folder : Disk {
  std::filesystem::path root;
  State is = READY;
  uint32_t freeKB = 1000000;
  int changesLeft = -1;  // -1 = no end
  std::vector<std::filesystem::path> list;
  size_t at = 0;
  std::ofstream out;

  bool power() {
    if (!changesLeft) return false;
    if (changesLeft > 0) changesLeft--;
    return true;
  }
  std::filesystem::path real(const char *path) { return root / (path + 1); }
  static void fill(const std::filesystem::path &p, Entry &e) {
    snprintf(e.name, sizeof(e.name), "%s", p.filename().string().c_str());
    e.folder = std::filesystem::is_directory(p);
    e.size = e.folder ? 0 : static_cast<uint32_t>(std::filesystem::file_size(p));
  }
  State state() override { return is; }
  bool find(const char *path, Entry &e) override {
    if (!std::filesystem::exists(real(path))) return false;
    fill(real(path), e);
    return true;
  }
  bool open(const char *path) override {
    list.clear();
    at = 0;
    if (!std::filesystem::is_directory(real(path))) return false;
    for (const auto &e : std::filesystem::directory_iterator(real(path))) list.push_back(e.path());
    return true;
  }
  bool next(Entry &e) override { return at < list.size() ? fill(list[at++], e), true : false; }
  void close() override { list.clear(); }
  int read(const char *path, uint32_t from, uint8_t *data, int length) override {
    std::ifstream in(real(path), std::ios::binary);
    if (!in) return -1;
    in.seekg(from);
    in.read(reinterpret_cast<char *>(data), length);
    return static_cast<int>(in.gcount());
  }
  bool create(const char *path) override {
    if (!power()) return false;
    out.close();
    out.clear();
    out.open(real(path), std::ios::binary);
    return out.good();
  }
  bool write(const uint8_t *data, size_t length) override { return power() && out.write(reinterpret_cast<const char *>(data), length).good(); }
  bool finish() override {
    out.close();
    return power();
  }
  bool makeFolder(const char *path) override { return power() && std::filesystem::create_directory(real(path)); }
  bool remove(const char *path) override {
    std::error_code error;
    return power() && std::filesystem::remove(real(path), error);
  }
  bool rename(const char *from, const char *to) override {
    if (!power() || std::filesystem::exists(real(to))) return false;  // as on the real card
    std::filesystem::rename(real(from), real(to));
    return true;
  }
  void space(uint32_t &size, uint32_t &left) override { size = 1900000, left = freeKB; }
  bool format() override {
    for (const auto &e : std::filesystem::directory_iterator(root)) std::filesystem::remove_all(e.path());
    is = READY;
    return power();
  }
} card;
static Files files(card);

// What the hub's loop() does with the card.
static void work() {
  static uint32_t app = 0;
  if (live.jobs.now() != app) {
    app = live.jobs.now();
    files.cancel();
  }
  while (const FileJob *job = live.jobs.first()) {
    if (live.jobs.current(*job)) live.fileAnswer(*job, files.run(*job));
    live.jobs.done();
  }
}
static bool sensor = true;
static Power power = {true, false, false, 4000, 4000, 80};

static void run(uint32_t ms) {
  for (uint32_t end = now + ms; now < end;) {
    for (int i = 0; i < 10; i++) robot.step(0.001);
    now += 10;
    if (sensor) live.motionReading(0, 0, 1, static_cast<float>(robot.drift - robot.turning()), now);
    else live.motionFailed();
    live.loop(now);
  }
}

int main() {
  live.info = {"Mihawk-4F2A", "0.0.0", "0.1.0", true, true, "k7m4x2q9", false};
  live.setPower(power, now);
  run(1000);  // long enough to measure the drift
  static char raw[8192];
  while (fgets(raw, sizeof(raw), stdin)) {
    raw[strcspn(raw, "\r\n")] = 0;
    char *rest = strchr(raw, ' ');
    if (rest) *rest++ = 0;
    else rest = raw + strlen(raw);
    const std::string what = raw;
    const double v = atof(rest);
    if (what == "app" || what == "bt") {
      const Link link = what == "app" ? Link::USB : Link::BLUETOOTH;
      live.receive(link, 0x1E, now);
      for (const char *c = rest; *c; c++) live.receive(link, *c, now);
      live.receive(link, '\n', now);
    } else if (what == "text") {
      for (const char *c = rest; *c; c++) live.receive(Link::USB, *c, now);
      live.receive(Link::USB, '\n', now);
    } else if (what == "run") run(static_cast<uint32_t>(v));
    else if (what == "where") printf("%.2f %.2f %d %d %d\n", robot.cm, robot.degrees, robot.power.left, robot.power.right, robot.power.brake);
    else if (what == "stuck") robot.stuck = v;
    else if (what == "sensor") sensor = v;
    else if (what == "nano") robot.nano = v;
    else if (what == "volts") {
      robot.volts = v;
      power.cell1 = power.cell2 = static_cast<uint16_t>(v * 500);
      live.setPower(power, now);
    } else if (what == "unknown") {
      power.cell1 = power.cell2 = 0;
      live.setPower(power, now);
    } else if (what == "hub") {
      power.hubOn = v;
      live.setPower(power, now);
    } else if (what == "battery") {
      power.low = v >= 1;
      power.empty = v >= 2;
      live.setPower(power, now);
    } else if (what == "mm") robot.mm = static_cast<uint16_t>(v);
    else if (what == "bits") robot.bits = static_cast<uint16_t>(v);
    else if (what == "analog") robot.analog[1] = static_cast<uint16_t>(v);
    else if (what == "missing") robot.problems = robot.problem = static_cast<uint8_t>(v);
    else if (what == "press") live.button("left", true);
    else if (what == "release") live.button("left", false);
    else if (what == "holdOk") live.disconnect(now);
    else if (what == "up") live.bluetoothUp(now);
    else if (what == "down") live.bluetoothDown(now);
    else if (what == "answer") live.answer(v, now);
    else if (what == "asks") printf("%s\n", live.asks() ? live.asks() : "-");
    else if (what == "free") printf("%d\n", live.free());
    else if (what == "loadKeys") {
      uint8_t k[Live::KEYS * Live::KEY];
      for (int i = 0; i < Live::KEYS * Live::KEY; i++) k[i] = static_cast<uint8_t>(100 + i / Live::KEY);
      live.loadKeys(k, static_cast<int>(v));
    } else if (what == "card") card.root = rest;
    else if (what == "cardState") card.is = static_cast<Disk::State>(static_cast<int>(v));
    else if (what == "freeKB") card.freeKB = static_cast<uint32_t>(v);
    else if (what == "powerFor") card.changesLeft = static_cast<int>(v);
    else if (what == "work") work();
    else if (what == "recover") {
      files.cancel();
      card.out.close();
      card.changesLeft = -1;
      files.recover();
    } else if (what == "phone") {  // number, message
      live.receiveAll(wifiLink(rest[0] - '0'), rest + 2, strlen(rest + 2), now);
    } else if (what == "phoneDown") live.wifiDown(wifiLink(static_cast<int>(v)), now);
    else if (what == "cardIn") live.info.card = v;
    else if (what == "pictures") live.info.pictures = v;
    else if (what == "radio") robot.radio = v;
    else if (what == "pages") printf("%s\n", files.pages(static_cast<uint32_t>(v)));
    else if (what == "page") {
      char path[FileJob::PATH];
      const bool good = pageFile(rest, path, sizeof(path));
      printf("%s|%s\n", good ? path : "-", good ? pageType(path) : "-");
    } else if (what == "recoverNow") files.recover();
    else if (what == "cancelSave") files.cancel(true);
    else if (what == "programStarts") live.programStarts(rest, now);
    else if (what == "programFailed") live.programFailed();
    else if (what == "did") {
      const char *a = files.saved(), *b = files.start(), *c = files.saving();
      printf("%d|%s|", files.changed(), a ? a : "-");
      printf("%s|%s|%s|%d\n", b ? b : "-", c ? c : "-", files.savingIcon(), files.percent());
    } else if (what == "connected") printf("%s\n", live.connectedTo() ? live.connectedTo() : "-");
    else if (what == "scene") {
      const auto &s = live.scene();
      printf("%d %d %d %d %d %d %d %d\n", s.kind, s.face, s.port, s.missing, s.known, s.value, s.angle, s.toLeft);
    } else if (what == "feel") {  // x y z turn, for a number of readings
      float x, y, z, t;
      int count;
      if (sscanf(rest, "%f %f %f %f %d", &x, &y, &z, &t, &count) != 5) return 1;
      while (count--) live.motionReading(x, y, z, t, now += 10);
    } else {
      fprintf(stderr, "unknown command %s\n", raw);
      return 1;
    }
    printf("=\n");
    fflush(stdout);
  }
  return 0;
}
