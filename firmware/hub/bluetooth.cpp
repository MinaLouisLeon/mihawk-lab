#include "bluetooth.h"
#include <Arduino.h>
#include <NimBLEDevice.h>
#include <atomic>
#include <freertos/stream_buffer.h>

// Listed in docs/protocol/app-to-hub.md.
static const char *const SERVICE = "8ef59903-217a-45af-9cf4-28a9995b1e8e";
static const char *const TO_HUB = "8ef59904-217a-45af-9cf4-28a9995b1e8e";
static const char *const FROM_HUB = "8ef59905-217a-45af-9cf4-28a9995b1e8e";

static const uint16_t PACKET = 247;               // the largest one that travels in one piece
static const size_t WAITING = 4096;               // bytes, each way
static const uint32_t HANG_UP_MS = 200;           // time for the last message to arrive
static const uint32_t LOOK_MS = 500;
static const uint16_t FAST = 6, SLOW = 12;        // 7.5 to 15 ms between two packets (units of 1.25 ms)
static const uint16_t LOST = 200;                 // no contact for 2 s ends the link (units of 10 ms)

static StreamBufferHandle_t in, out;
static NimBLEServer *server;
static NimBLECharacteristic *fromHub;
static std::atomic<bool> on{false}, listening{false};
static std::atomic<uint16_t> current{BLE_HS_CONN_HANDLE_NONE}, ended{0};

// These run in the Bluetooth library's own task.
class Links : public NimBLEServerCallbacks {
  void onConnect(NimBLEServer *s, NimBLEConnInfo &who) override {
    listening = false;
    current = who.getConnHandle();
    s->updateConnParams(who.getConnHandle(), FAST, SLOW, 0, LOST);
  }
  void onDisconnect(NimBLEServer *, NimBLEConnInfo &, int) override {
    current = BLE_HS_CONN_HANDLE_NONE;
    listening = false;
    ended++;
  }
};
class Incoming : public NimBLECharacteristicCallbacks {
  void onWrite(NimBLECharacteristic *c, NimBLEConnInfo &) override {
    const NimBLEAttValue v = c->getValue();
    xStreamBufferSend(in, v.data(), v.size(), 0);  // if it doesn't fit, the broken message gets an error
  }
};
class Outgoing : public NimBLECharacteristicCallbacks {
  void onSubscribe(NimBLECharacteristic *, NimBLEConnInfo &, uint16_t what) override { listening = what & 1; }
};

void bluetoothBegin(const char *name) {
  if (on) return;
  static Links links;
  static Incoming incoming;
  static Outgoing outgoing;
  if (!in) in = xStreamBufferCreate(WAITING, 1);
  if (!out) out = xStreamBufferCreate(WAITING, 1);
  if (!in || !out || !NimBLEDevice::init(name)) {
    Serial.println("Bluetooth didn't start");
    return;
  }
  NimBLEDevice::setMTU(PACKET);
  server = NimBLEDevice::createServer();
  server->setCallbacks(&links, false);
  server->advertiseOnDisconnect(false);
  NimBLEService *service = server->createService(SERVICE);
  service->createCharacteristic(TO_HUB, NIMBLE_PROPERTY::WRITE | NIMBLE_PROPERTY::WRITE_NR)->setCallbacks(&incoming);
  fromHub = service->createCharacteristic(FROM_HUB, NIMBLE_PROPERTY::NOTIFY);
  fromHub->setCallbacks(&outgoing);
  NimBLEAdvertising *a = NimBLEDevice::getAdvertising();
  a->enableScanResponse(true);  // the name and the long service number don't fit together
  a->addServiceUUID(SERVICE);
  a->setName(name);
  server->start();
  on = true;
  Serial.printf("Bluetooth is on, %u bytes of memory free\n", static_cast<unsigned>(ESP.getFreeHeap()));
}

void bluetoothEnd() {
  if (!on) return;
  on = false;
  if (bluetoothLinked()) {
    server->disconnect(current);
    delay(50);
  }
  NimBLEDevice::deinit(true);
  server = nullptr;
  current = BLE_HS_CONN_HANDLE_NONE;
  listening = false;
  xStreamBufferReset(in);
  xStreamBufferReset(out);
}

bool bluetoothOn() { return on; }
bool bluetoothLinked() { return current != BLE_HS_CONN_HANDLE_NONE; }
uint16_t bluetoothEnded() { return ended; }

int bluetoothRead() {
  uint8_t b;
  return on && xStreamBufferReceive(in, &b, 1, 0) == 1 ? b : -1;
}

static bool hangingUp;
static uint32_t hangUpAt;

void bluetoothSend(const char *text, size_t length) {
  // Whole messages only. With a slow link some are left out, and the robot never waits.
  if (on && listening && xStreamBufferSpacesAvailable(out) >= length) xStreamBufferSend(out, text, length, 0);
}

void bluetoothHangUp() {
  hangingUp = true;
  hangUpAt = millis() + HANG_UP_MS;
}

static void sendWaiting() {
  static uint8_t packet[PACKET];
  static size_t size = 0;  // this packet hasn't been sent yet
  static uint16_t to = BLE_HS_CONN_HANDLE_NONE;
  const uint16_t now = current;
  if (now != to || !listening) {  // another link: what is left was for the old one
    if (now != to) {
      xStreamBufferReset(out);
      hangingUp = false;
    }
    size = 0;
    to = now;
    if (!listening) return;
  }
  const uint16_t most = min<uint16_t>(server->getPeerMTU(now), PACKET) - 3;
  for (int i = 0; i < 4; i++) {
    if (!size) size = xStreamBufferReceive(out, packet, most, 0);
    if (!size || !fromHub->notify(packet, size, now)) return;  // the radio is busy: again in a moment
    size = 0;
  }
}

void bluetoothLoop(bool visible) {
  if (!on) return;
  sendWaiting();
  if (hangingUp && static_cast<int32_t>(millis() - hangUpAt) >= 0) {
    hangingUp = false;
    if (bluetoothLinked()) server->disconnect(current);
  }
  static bool was = false;
  static uint32_t looked = 0;
  const bool want = visible && !bluetoothLinked();
  if (want == was && millis() - looked < LOOK_MS) return;
  was = want;
  looked = millis();
  NimBLEAdvertising *a = NimBLEDevice::getAdvertising();
  if (want && !a->isAdvertising()) a->start();
  if (!want && a->isAdvertising()) a->stop();
}
