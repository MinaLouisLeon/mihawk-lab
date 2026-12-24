#include "identity.h"
#include <MihawkScreens.h>
#include <Preferences.h>
#include <bootloader_random.h>
#include <esp_mac.h>
#include <esp_random.h>
#include <qrcode.h>
#include "bluetooth.h"
#include "hub_wifi.h"

// Easy to read and type: no l, o, 0 or 1.
static const char LETTERS[] = "abcdefghijkmnpqrstuvwxyz23456789";  // 32, so every one is equally likely
static const int PASSWORD_LENGTH = 8;  // the shortest Wi-Fi allows

static Identity me;

static void choosePassword(Preferences &store) {
  uint8_t dice[PASSWORD_LENGTH];
  esp_fill_random(dice, sizeof(dice));
  for (int i = 0; i < PASSWORD_LENGTH; i++) me.password[i] = LETTERS[dice[i] % 32];
  me.password[PASSWORD_LENGTH] = 0;
  store.putString("password", me.password);
}

const char *newWifiPassword() {
  if (!bluetoothOn() && !wifiOn()) return nullptr;
  Preferences store;
  if (!store.begin("identity")) return nullptr;
  choosePassword(store);
  store.end();
  return me.password;
}

const Identity &identity() {
  if (!me.name.isEmpty()) return me;
  Preferences store;
  store.begin("identity");
  me.name = store.getString("name", "");
  strlcpy(me.password, store.getString("password", "").c_str(), sizeof(me.password));
  if (me.name.isEmpty() || strlen(me.password) != PASSWORD_LENGTH) {
    uint8_t mac[6];
    esp_read_mac(mac, ESP_MAC_WIFI_SOFTAP);
    char name[16];
    snprintf(name, sizeof(name), "Mihawk-%02X%02X", mac[4], mac[5]);
    me.name = name;
    // Without this the numbers are not random while Wi-Fi and Bluetooth are off.
    bootloader_random_enable();
    choosePassword(store);
    bootloader_random_disable();
    store.putString("name", me.name);
  }
  store.end();
  return me;
}

static const char ADDRESS[] = "192.168.4.1";  // the hub's own, always the same
static bool pageCode;

static void draw(esp_qrcode_handle_t code) {
  MihawkScreens::phone(
    esp_qrcode_get_size(code),
    [](void *data, int x, int y) { return esp_qrcode_get_module(static_cast<esp_qrcode_handle_t>(data), x, y); },
    const_cast<uint8_t *>(code), pageCode ? MihawkScreens::text(MihawkScreens::TEXT_OPEN_PAGE) : identity().name.c_str(), pageCode ? ADDRESS : identity().password);
}

void showPhoneScreen(bool page) {
  pageCode = page;
  const String code = page ? String("http://") + ADDRESS + "/" : "WIFI:T:WPA;S:" + identity().name + ";P:" + identity().password + ";;";
  esp_qrcode_config_t c = {};
  c.display_func = draw;
  c.max_qrcode_version = 6;  // 41 x 41, MihawkScreens::QR_MAX
  c.qrcode_ecc_level = ESP_QRCODE_ECC_LOW;
  esp_qrcode_generate(&c, code.c_str());
}
