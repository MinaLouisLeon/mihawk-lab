#include "identity.h"
#include <MihawkScreens.h>
#include <Preferences.h>
#include <bootloader_random.h>
#include <esp_mac.h>
#include <esp_random.h>
#include <qrcode.h>

// Easy to read and type: no l, o, 0 or 1.
static const char LETTERS[] = "abcdefghijkmnpqrstuvwxyz23456789";  // 32, so every one is equally likely
static const int PASSWORD_LENGTH = 8;  // the shortest Wi-Fi allows

const Identity &identity() {
  static Identity me;
  if (!me.name.isEmpty()) return me;
  Preferences store;
  store.begin("identity");
  me.name = store.getString("name", "");
  me.password = store.getString("password", "");
  if (me.name.isEmpty() || me.password.length() != PASSWORD_LENGTH) {
    uint8_t mac[6], dice[PASSWORD_LENGTH];
    esp_read_mac(mac, ESP_MAC_WIFI_SOFTAP);
    char name[16];
    snprintf(name, sizeof(name), "Mihawk-%02X%02X", mac[4], mac[5]);
    me.name = name;
    // Without this the numbers are not random while Wi-Fi and Bluetooth are off.
    bootloader_random_enable();
    esp_fill_random(dice, sizeof(dice));
    bootloader_random_disable();
    me.password = "";
    for (uint8_t d : dice) me.password += LETTERS[d % 32];
    store.putString("name", me.name);
    store.putString("password", me.password);
  }
  store.end();
  return me;
}

static void draw(esp_qrcode_handle_t code) {
  MihawkScreens::phone(
    esp_qrcode_get_size(code),
    [](void *data, int x, int y) { return esp_qrcode_get_module(static_cast<esp_qrcode_handle_t>(data), x, y); },
    const_cast<uint8_t *>(code), identity().name.c_str(), identity().password.c_str());
}

void showPhoneScreen() {
  const String code = "WIFI:T:WPA;S:" + identity().name + ";P:" + identity().password + ";;";
  esp_qrcode_config_t c = {};
  c.display_func = draw;
  c.max_qrcode_version = 6;  // 41 x 41, MihawkScreens::QR_MAX
  c.qrcode_ecc_level = ESP_QRCODE_ECC_LOW;
  esp_qrcode_generate(&c, code.c_str());
}
