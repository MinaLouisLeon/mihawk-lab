// Runs the real Launcher and its screens on the computer. The test (screens.test.mjs) sends one
// command per line and gets one line back. Pictures are written as raw 240 x 240 RGB files.
#include <launcher.h>
#include <lvgl.h>
#include <stdio.h>
#include <string.h>
#include <string>
#include <vector>

static uint8_t glass[240 * 240 * 3];
static uint16_t drawBuffer[240 * 24];
static uint32_t now, pixels;

static void flush(lv_display_t *d, const lv_area_t *a, uint8_t *px) {
  const uint16_t *p = reinterpret_cast<uint16_t *>(px);
  for (int y = a->y1; y <= a->y2; y++)
    for (int x = a->x1; x <= a->x2; x++, p++, pixels++) {
      uint8_t *g = &glass[(y * 240 + x) * 3];
      g[0] = (*p >> 11) * 255 / 31;
      g[1] = (*p >> 5 & 63) * 255 / 63;
      g[2] = (*p & 31) * 255 / 31;
    }
  lv_display_flush_ready(d);
}

struct Programs : MihawkScreens::Items {
  std::vector<std::pair<std::string, std::string>> list;
  int count() override { return (int)list.size(); }
  MihawkScreens::Item item(int i) override { return {list[i].first.c_str(), list[i].second.c_str()}; }
} programs;

// A test pattern in place of a real QR code: the hub makes the real one with Espressif's library.
static std::vector<std::string> qrRows;
static bool dark(void *, int x, int y) { return qrRows[y][x] == '1'; }
static void showPhone(bool page) {
  MihawkScreens::phone((int)qrRows.size(), dark, nullptr, page ? MihawkScreens::text(MihawkScreens::TEXT_OPEN_PAGE) : "Mihawk-4F2A", page ? "192.168.4.1" : "k7m4x2q9");
}

static Launcher launcher(programs, showPhone);
static Facts facts = {true, true, false, Mihawk::BATTERY_OK, 75, nullptr, nullptr, {}};
static std::string who, app, saves, savesIcon;

static std::vector<std::string> split(const std::string &line) {
  std::vector<std::string> parts(1);
  for (char c : line)
    if (c == '|') parts.emplace_back();
    else parts.back() += c;
  return parts;
}

// The file from firmware/card/, as the hub reads it from the card.
static class : public MihawkScreens::PictureFile {
 public:
  FILE *f = nullptr;
  bool read(uint32_t from, void *to, size_t length) override { return !fseek(f, from, SEEK_SET) && fread(to, 1, length, f) == length; }
} pictureFile;

int main(int, char **argv) {
  lv_init();
  lv_tick_set_cb([]() -> uint32_t { return now; });
  lv_display_t *d = lv_display_create(240, 240);
  lv_display_set_flush_cb(d, flush);
  lv_display_set_buffers(d, drawBuffer, nullptr, sizeof(drawBuffer), LV_DISPLAY_RENDER_MODE_PARTIAL);
  MihawkScreens::begin();
  pictureFile.f = fopen(argv[1], "rb");
  if (!pictureFile.f || !MihawkScreens::setPictures(&pictureFile)) return 1;

  char raw[4096];
  while (fgets(raw, sizeof(raw), stdin)) {
    raw[strcspn(raw, "\r\n")] = 0;
    const auto a = split(raw);
    const std::string &c = a[0];
    const auto number = [&](size_t i) { return atoi(a[i].c_str()); };
    std::string answer = "ok";
    if (c == "program") programs.list.push_back({a[1], a[2]});
    else if (c == "clear") programs.list.clear();
    else if (c == "changed") launcher.programsChanged(number(1));
    else if (c == "stopped") launcher.programStopped();
    else if (c == "broken") launcher.programBroken();
    else if (c == "cantTurn") MihawkScreens::cantTurn();
    else if (c == "blank") MihawkScreens::blank();
    else if (c == "hub") facts.hubOn = number(1);
    else if (c == "card") facts.card = number(1);
    else if (c == "pictures") {  // 0 = the card is out; or another file
      if (a[1].size() > 1) {
        static auto other = pictureFile;
        other.f = fopen(a[1].c_str(), "rb");
        answer = std::to_string(MihawkScreens::setPictures(&other));
      } else {
        MihawkScreens::setPictures(number(1) ? &pictureFile : nullptr);
        launcher.drawAgain();
      }
    } else if (c == "wifi") facts.wifiOn = number(1);
    else if (c == "joined") facts.joined = (uint8_t)number(1);
    else if (c == "badCard") facts.badCard = number(1);
    else if (c == "saving") {  // name, icon, percent
      facts.saving = (saves = a[1]).empty() ? nullptr : saves.c_str();
      facts.savingIcon = (savesIcon = a[2]).c_str();
      facts.savingPercent = number(3);
    } else if (c == "saved") launcher.programSaved();
    else if (c == "updating") facts.updatingNano = number(1);
    else if (c == "battery") {
      facts.battery = (Mihawk::BatteryState)number(1);
      facts.batteryPercent = (uint8_t)number(2);
    } else if (c == "ask") facts.asksToConnect = (who = a[1]).empty() ? nullptr : who.c_str();
    else if (c == "app") facts.connected = (app = a[1]).empty() ? nullptr : app.c_str();
    else if (c == "scene") {  // kind, face, port, missing, known, value, angle, toLeft
      facts.scene.kind = (MihawkScreens::Scene::Kind)number(1);
      facts.scene.face = (uint8_t)number(2);
      facts.scene.port = (uint8_t)number(3);
      facts.scene.missing = number(4);
      facts.scene.known = number(5);
      facts.scene.value = number(6);
      facts.scene.angle = (uint8_t)number(7);
      facts.scene.toLeft = number(8);
    } else if (c == "qr") qrRows.assign(a.begin() + 1, a.end());
    else if (c == "text") MihawkScreens::setText((MihawkScreens::Text)number(1), a[2].c_str());
    else if (c == "press" || c == "run") {
      const int ms = c == "run" ? number(1) : 0;
      const Mihawk::Button b = c == "press" ? (Mihawk::Button)number(1) : Mihawk::NO_BUTTON;
      Do todo = launcher.loop(facts, b, now);
      const auto wifi = [&](Do d) {  // as hub.ino does
        if (d == Do::WIFI_ON) facts.wifiOn = true;
        if (d == Do::WIFI_OFF) facts.wifiOn = false, facts.joined = 0;
      };
      wifi(todo);
      lv_timer_handler();
      for (int t = 0; t < ms; t += 5) {
        now += 5;
        wifi(launcher.loop(facts, Mihawk::NO_BUTTON, now));
        lv_timer_handler();
      }
      answer = std::to_string((int)todo) + " " + std::to_string(launcher.selected());
    } else if (c == "starting") MihawkScreens::starting(a[1].c_str(), a[2].c_str());
    else if (c == "progress") MihawkScreens::progress(number(1));
    else if (c == "port") MihawkScreens::checkPort(number(1), a[2].c_str());
    else if (c == "draw") {
      now += 20;
      lv_timer_handler();
    } else if (c == "save") {
      lv_refr_now(nullptr);
      FILE *f = fopen(a[1].c_str(), "wb");
      fwrite(glass, 1, sizeof(glass), f);
      fclose(f);
    } else if (c == "memory") {
      lv_mem_monitor_t m;
      lv_mem_monitor(&m);
      answer = std::to_string(m.max_used);
    } else if (c == "pixels") {
      answer = std::to_string(pixels);
      pixels = 0;
    } else if (c == "buttons") {  // readings of 5 ms: "mv x times"
      Mihawk::ButtonReader reader;
      uint32_t t = 0;
      answer = "";
      for (size_t i = 1; i + 1 < a.size(); i += 2)
        for (int n = number(i + 1); n--; t += 5)
          if (const auto b = reader.loop(number(i), t)) answer += std::to_string(b);
    } else if (c == "gauge") {  // "weakest cell x times"
      Mihawk::BatteryGauge gauge;
      answer = "";
      for (size_t i = 1; i + 1 < a.size(); i += 2) {
        for (int n = number(i + 1); n--;) gauge.add((uint16_t)number(i), 4100);
        answer += std::to_string(gauge.state());
      }
      answer += " " + std::to_string(gauge.percent());
    } else answer = "what?";
    printf("%s\n", answer.c_str());
    fflush(stdout);
  }
}
