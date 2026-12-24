#include "HubScreen.h"
#include <Arduino.h>
#include <driver/gpio.h>
#include <lvgl.h>
#define LGFX_USE_V1
#include <LovyanGFX.hpp>
#include "HubPins.h"
#include "HubSpi.h"

namespace Mihawk {

static const int SIZE = 240;
static const int LINES = 24;  // LVGL draws the screen in pieces of this height, from the fast inside memory
static const uint32_t STEADY_MS = 100;  // a plug that is still moving doesn't count

// GC9A01, 240 x 240. The speed is a start value, to test on the samples: these are not the ESP32's
// own SPI pins, and the face cable adds length (D-022, D-027).
class RoundScreen : public lgfx::LGFX_Device {
  lgfx::Panel_GC9A01 panel;
  lgfx::Bus_SPI bus;
  lgfx::Light_PWM light;

 public:
  RoundScreen() {
    auto b = bus.config();
    b.spi_host = SPI2_HOST;  // the same one as Arduino's SPI, so the driver shares it with the card
    b.freq_write = 40000000;
    b.pin_sclk = HubPins::SPI_SCK;
    b.pin_mosi = HubPins::SPI_MOSI;
    b.pin_miso = HubPins::SPI_MISO;
    b.pin_dc = HubPins::SCREEN_DC;
    bus.config(b);
    panel.setBus(&bus);
    auto p = panel.config();
    p.pin_cs = HubPins::SCREEN_CS;
    p.pin_rst = -1;  // the screen resets itself when it gets power, and by command
    p.pin_busy = -1;
    p.readable = false;
    p.invert = true;
    p.bus_shared = true;
    panel.config(p);
    auto l = light.config();
    l.pin_bl = HubPins::SCREEN_LIGHT;
    light.config(l);
    panel.setLight(&light);
    setPanel(&panel);
  }
};

static RoundScreen screen;
static bool face;
static uint16_t *lines;

static void flush(lv_display_t *d, const lv_area_t *a, uint8_t *px) {
  if (face) {
    const int w = a->x2 - a->x1 + 1, h = a->y2 - a->y1 + 1;
    screen.pushImage(a->x1, a->y1, w, h, reinterpret_cast<lgfx::rgb565_t *>(px));
  }
  lv_display_flush_ready(d);
}

// Without a face, its own three wires send nothing (D-022).
static void quiet() {
  for (uint8_t pin : {HubPins::SCREEN_CS, HubPins::SCREEN_DC, HubPins::SCREEN_LIGHT}) ::pinMode(pin, INPUT);
}

static void checkFace() {
  static bool last = false;
  static uint32_t since = 0;
  const bool now = digitalRead(HubPins::FACE_DETECT) == LOW;
  if (now != last) {
    last = now;
    since = millis();
  }
  if (now == face || millis() - since < STEADY_MS) return;
  face = now;
  if (!face) {
    quiet();
    return;
  }
  spiBegin();
  screen.init();
  screen.setBrightness(255);
  lv_obj_invalidate(lv_screen_active());
}

void screenBegin() {
  gpio_hold_dis(static_cast<gpio_num_t>(HubPins::SCREEN_LIGHT));
  ::pinMode(HubPins::FACE_DETECT, INPUT);
  quiet();
  lv_init();
  lv_tick_set_cb([]() -> uint32_t { return millis(); });
  const size_t bytes = SIZE * LINES * sizeof(uint16_t);
  lines = static_cast<uint16_t *>(heap_caps_malloc(bytes, MALLOC_CAP_DMA));
  lv_display_t *d = lv_display_create(SIZE, SIZE);
  lv_display_set_flush_cb(d, flush);
  lv_display_set_buffers(d, lines, nullptr, bytes, LV_DISPLAY_RENDER_MODE_PARTIAL);
}

void screenLoop() {
  checkFace();
  lv_timer_handler();
}

void screenDrawNow() { lv_refr_now(nullptr); }

void screenDark() {
  if (!face) return;
  screen.sleep();
  ::pinMode(HubPins::SCREEN_LIGHT, OUTPUT);
  digitalWrite(HubPins::SCREEN_LIGHT, LOW);
  gpio_hold_en(static_cast<gpio_num_t>(HubPins::SCREEN_LIGHT));  // stays dark during deep sleep
  gpio_deep_sleep_hold_en();
}

bool facePluggedIn() { return face; }

}  // namespace Mihawk
