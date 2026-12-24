// Size test (D-014 stack 9, D-028 point 1): does everything the hub needs fit in 4 MB of flash?
// Not a product firmware. It only makes sure each approved library is really linked in.
//   WITH_LVGL=1      full animations (LVGL on top of LovyanGFX)
//   WITH_LAUNCHER=1  the Launcher's own jobs: slots, flash writing, Nano update, QR code
// size-test.sh writes variant.h before each build.
#include "variant.h"

#include <Arduino.h>
#include <ESPmDNS.h>
#include <LittleFS.h>
#include <NimBLEDevice.h>
#include <Preferences.h>
#include <SD.h>
#include <SPI.h>
#include <WiFi.h>
#include <Wire.h>
#include <esp_http_server.h>
#include <esp_ota_ops.h>
#include <esp_sleep.h>
#define LGFX_USE_V1
#include <LovyanGFX.hpp>
#if WITH_LVGL
#include <lvgl.h>
#endif
#if WITH_LAUNCHER
#include <qrcode.h>
#endif

// ---- Screen (GC9A01, 240 x 240), pins from the version 2 pin map ----
class Screen : public lgfx::LGFX_Device {
  lgfx::Panel_GC9A01 panel;
  lgfx::Bus_SPI bus;
  lgfx::Light_PWM light;

 public:
  Screen() {
    auto b = bus.config();
    b.spi_host = SPI2_HOST;
    b.freq_write = 40000000;
    b.pin_sclk = 25;
    b.pin_mosi = 27;
    b.pin_miso = 16;
    b.pin_dc = 5;
    bus.config(b);
    panel.setBus(&bus);
    auto p = panel.config();
    p.pin_cs = 26;
    p.pin_rst = -1;
    p.bus_shared = true;
    panel.config(p);
    auto l = light.config();
    l.pin_bl = 21;
    light.config(l);
    panel.setLight(&light);
    setPanel(&panel);
  }
};
Screen screen;
Preferences prefs;
httpd_handle_t web;
volatile int lastCommand;

void drawFace(int mood) {
  screen.fillScreen(TFT_BLACK);
  screen.fillSmoothCircle(80, 100, 24, TFT_WHITE);
  screen.fillSmoothCircle(160, 100, 24, TFT_WHITE);
  screen.fillArc(120, 140, 50, 42, 20 + mood, 160 - mood, TFT_WHITE);
  screen.setFont(&fonts::FreeSansBold12pt7b);
  screen.drawCentreString("Mihawk", 120, 200);
  if (SD.exists("/system/faces/happy.png")) screen.drawPngFile(SD, "/system/faces/happy.png", 0, 0);
}

#if WITH_LVGL
uint16_t drawBuffer[240 * 24];
void flushScreen(lv_display_t *d, const lv_area_t *a, uint8_t *px) {
  int w = a->x2 - a->x1 + 1, h = a->y2 - a->y1 + 1;
  screen.pushImage(a->x1, a->y1, w, h, (lgfx::swap565_t *)px);
  lv_display_flush_ready(d);
}
void setAngle(void *o, int32_t v) { lv_arc_set_value((lv_obj_t *)o, v); }
void startUi() {
  lv_init();
  lv_tick_set_cb([]() -> uint32_t { return millis(); });
  lv_display_t *d = lv_display_create(240, 240);
  lv_display_set_flush_cb(d, flushScreen);
  lv_display_set_buffers(d, drawBuffer, nullptr, sizeof(drawBuffer), LV_DISPLAY_RENDER_MODE_PARTIAL);
  lv_obj_t *arc = lv_arc_create(lv_screen_active());
  lv_obj_t *bar = lv_bar_create(lv_screen_active());
  lv_bar_set_value(bar, 70, LV_ANIM_ON);
  lv_obj_t *label = lv_label_create(lv_screen_active());
  lv_obj_set_style_text_font(label, &lv_font_montserrat_24, 0);
  lv_label_set_text(label, "Mihawk");
  lv_obj_t *roller = lv_roller_create(lv_screen_active());
  lv_roller_set_options(roller, "Robot 1\nRobot 2", LV_ROLLER_MODE_INFINITE);
  lv_obj_t *image = lv_image_create(lv_screen_active());
  lv_image_set_src(image, LV_SYMBOL_BLUETOOTH);
  lv_anim_t a;
  lv_anim_init(&a);
  lv_anim_set_var(&a, arc);
  lv_anim_set_exec_cb(&a, setAngle);
  lv_anim_set_values(&a, 0, 100);
  lv_anim_set_path_cb(&a, lv_anim_path_ease_in_out);
  lv_anim_start(&a);
}
#endif

// ---- Live mode over USB, Bluetooth and Wi-Fi ----
void runCommand(const uint8_t *data, size_t n) {
  if (n) lastCommand = data[0];
}
class CommandIn : public NimBLECharacteristicCallbacks {
  void onWrite(NimBLECharacteristic *c, NimBLEConnInfo &) override {
    auto v = c->getValue();
    runCommand(v.data(), v.size());
  }
} commandIn;

esp_err_t onSocket(httpd_req_t *r) {
  if (r->method == HTTP_GET) return ESP_OK;
  uint8_t buf[128];
  httpd_ws_frame_t f = {};
  f.payload = buf;
  if (httpd_ws_recv_frame(r, &f, sizeof(buf)) == ESP_OK) runCommand(buf, f.len);
  return httpd_ws_send_frame(r, &f);
}
esp_err_t onPage(httpd_req_t *r) {
  File f = SD.open(String("/slots/01-demo/web") + r->uri);
  if (!f) f = LittleFS.open("/index.html");
  char buf[512];
  httpd_resp_set_hdr(r, "Content-Encoding", "gzip");
  while (f && f.available()) httpd_resp_send_chunk(r, buf, f.readBytes(buf, sizeof(buf)));
  return httpd_resp_send_chunk(r, nullptr, 0);
}

void startNetwork() {
  prefs.begin("hub");
  String name = prefs.getString("name", "Mihawk-" + String((uint32_t)ESP.getEfuseMac(), HEX));
  String pass = prefs.getString("pass", String(esp_random()));
  prefs.putString("pass", pass);
  WiFi.softAP(name, pass);
  MDNS.begin("mihawk");
  MDNS.addService("http", "tcp", 80);
  httpd_config_t c = HTTPD_DEFAULT_CONFIG();
  c.uri_match_fn = httpd_uri_match_wildcard;
  httpd_start(&web, &c);
  httpd_uri_t ws = {};
  ws.uri = "/ws";
  ws.method = HTTP_GET;
  ws.handler = onSocket;
  ws.is_websocket = true;
  httpd_register_uri_handler(web, &ws);
  httpd_uri_t page = {};
  page.uri = "/*";
  page.method = HTTP_GET;
  page.handler = onPage;
  httpd_register_uri_handler(web, &page);

  NimBLEDevice::init(name.c_str());
  NimBLEServer *s = NimBLEDevice::createServer();
  NimBLEService *v = s->createService("6e400001-b5a3-f393-e0a9-e50e24dcca9e");
  v->createCharacteristic("6e400002-b5a3-f393-e0a9-e50e24dcca9e", NIMBLE_PROPERTY::WRITE)->setCallbacks(&commandIn);
  v->createCharacteristic("6e400003-b5a3-f393-e0a9-e50e24dcca9e", NIMBLE_PROPERTY::NOTIFY);
  NimBLEDevice::getAdvertising()->addServiceUUID(v->getUUID());
  NimBLEDevice::startAdvertising();
}

// ---- Motors, buzzer, motion sensor, Nano ----
void drive(int left, int right) {
  ledcWrite(33, left > 0 ? left : 0);
  ledcWrite(17, left < 0 ? -left : 0);
  ledcWrite(19, right > 0 ? right : 0);
  ledcWrite(18, right < 0 ? -right : 0);
}
float readTurn() {
  Wire.beginTransmission(0x69);
  Wire.write(0x47);
  Wire.endTransmission(false);
  Wire.requestFrom(0x69, 2);
  int16_t raw = Wire.read() << 8;
  raw |= Wire.read();
  return raw / 131.0f;
}
void services(void *) {
  float heading = 0;
  for (;;) {
    while (Serial.available()) {
      uint8_t c = Serial.read();
      runCommand(&c, 1);
    }
    heading += readTurn() * 0.01f;
    int fix = (int)(heading * 4);
    drive(lastCommand - fix, lastCommand + fix);
    if (analogRead(39) < 100) esp_deep_sleep(60000000ULL);
    ledcWriteTone(12, lastCommand * 10);
#if WITH_LVGL
    lv_timer_handler();
#endif
    vTaskDelay(pdMS_TO_TICKS(10));
  }
}

#if WITH_LAUNCHER
// Stands in for the Nano firmware image: 30 KB, the largest it can be.
const uint8_t nanoImage[30 * 1024] PROGMEM = {1, 2, 3, 4};
void updateNano() {
  pinMode(32, OUTPUT);
  digitalWrite(32, LOW);
  SPI.beginTransaction(SPISettings(100000, MSBFIRST, SPI_MODE0));
  for (size_t i = 0; i < sizeof(nanoImage); i++) {
    SPI.transfer(0x40);
    SPI.transfer16(i / 2);
    SPI.transfer(pgm_read_byte(&nanoImage[i]));
  }
  SPI.endTransaction();
  digitalWrite(32, HIGH);
}
void loadSlot(const char *path) {
  const esp_partition_t *p = esp_partition_find_first(ESP_PARTITION_TYPE_APP, ESP_PARTITION_SUBTYPE_APP_OTA_0, nullptr);
  esp_ota_handle_t h;
  File f = SD.open(path);
  static uint8_t buf[4096];
  esp_ota_begin(p, f.size(), &h);
  while (f.available()) esp_ota_write(h, buf, f.read(buf, sizeof(buf)));
  if (esp_ota_end(h) == ESP_OK && esp_ota_set_boot_partition(p) == ESP_OK) ESP.restart();
}
// The QR code library in the ESP32 tools; ricmoo's QRCode has the same file name (qrcode.h), so it is hidden.
void drawQr(esp_qrcode_handle_t q) {
  int n = esp_qrcode_get_size(q);
  for (int y = 0; y < n; y++)
    for (int x = 0; x < n; x++)
      if (esp_qrcode_get_module(q, x, y)) screen.fillRect(60 + x * 4, 60 + y * 4, 4, 4, TFT_BLACK);
}
void showQr(const char *text) {
  esp_qrcode_config_t c = {};
  c.display_func = drawQr;
  c.max_qrcode_version = 6;
  c.qrcode_ecc_level = ESP_QRCODE_ECC_LOW;
  esp_qrcode_generate(&c, text);
}
#endif

void setup() {
  Serial.begin(115200);
  SPI.begin(25, 16, 27);
  Wire.begin(23, 22);
  SD.begin(13);
  LittleFS.begin(true, "/littlefs", 10, "files");
  for (int pin : {33, 17, 19, 18}) ledcAttach(pin, 20000, 8);
  ledcAttach(12, 2000, 10);
  screen.init();
  drawFace(0);
  startNetwork();
#if WITH_LVGL
  startUi();
#endif
#if WITH_LAUNCHER
  File slots = SD.open("/slots");
  for (File s = slots.openNextFile(); s; s = slots.openNextFile()) Serial.println(s.name());
  showQr("WIFI:S:Mihawk;T:WPA;P:12345678;;");
  if (lastCommand == 1) updateNano();
  if (lastCommand == 2) loadSlot("/slots/01-demo/program.bin");
#endif
  xTaskCreatePinnedToCore(services, "services", 8192, nullptr, 2, nullptr, 0);
}

void loop() {
  // Stands in for a learner's program.
  Serial.printf("free %u, turn %.2f\n", ESP.getFreeHeap(), readTurn());
  drawFace(random(20));
  delay(1000);
}
