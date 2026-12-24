#include "hub_wifi.h"
#include <Arduino.h>
#include <MihawkRobot.h>
#include <MihawkTexts.h>
#include <WiFi.h>
#include <atomic>
#include <esp_http_server.h>
#include <esp_mac.h>
#include <freertos/message_buffer.h>
#include "card_files.h"
#include "hub_page.h"

using namespace MihawkRobot;

static const size_t LONGEST = 2048;    // one message
static const size_t WAITING = 4608;    // bytes, each way: two of the longest
static const uint32_t CARD_MS = 5000;  // the web server waits this long for the card

static httpd_handle_t server;
static MessageBufferHandle_t in, out;
static std::atomic<bool> on{false}, closing{false}, sending{false};
static std::atomic<int> sockets[WIFI_LINKS];  // -1 = free

struct Incoming {
  uint8_t who, news;
  char text[LONGEST + 1];
};
struct Outgoing {
  int socket;
  char text[LONGEST];
};

struct Page {
  bool list;
  char path[FileJob::PATH + 24];
  uint32_t from, size;
  char data[2048];
  int length;  // -1 = not there
};
// Only there while Wi-Fi is on.
struct Room {
  Incoming fromPhone, reading;
  Outgoing writing, sending;
  Page page;
};
static Room *room;

// ---- Messages. These run in the web server's task. ----

static void tell(int who, WifiNews news, size_t length, Incoming &m) {
  m.who = static_cast<uint8_t>(who);
  m.news = static_cast<uint8_t>(news);
  m.text[length] = 0;
  xMessageBufferSend(in, &m, offsetof(Incoming, text) + length + 1, pdMS_TO_TICKS(1000));  // the robot's task is quick
}

static int find(int socket) {
  for (int i = 0; i < WIFI_LINKS; i++)
    if (sockets[i] == socket) return i;
  return -1;
}

static esp_err_t message(httpd_req_t *r) {
  const int socket = httpd_req_to_sockfd(r);
  int who = find(socket);
  if (who < 0) {
    who = find(-1);
    if (who < 0) return ESP_FAIL;  // all places are taken: this ends the link
    sockets[who] = socket;
  }
  if (r->method == HTTP_GET) return ESP_OK;  // it has just connected
  Incoming &fromPhone = room->fromPhone;
  httpd_ws_frame_t f = {};
  if (httpd_ws_recv_frame(r, &f, 0) != ESP_OK || f.len > LONGEST) return ESP_FAIL;
  f.payload = reinterpret_cast<uint8_t *>(fromPhone.text);
  if (f.len && httpd_ws_recv_frame(r, &f, LONGEST) != ESP_OK) return ESP_FAIL;
  if (f.type == HTTPD_WS_TYPE_TEXT) tell(who, WifiNews::MESSAGE, f.len, fromPhone);
  return ESP_OK;
}

static void closed(httpd_handle_t, int socket) {
  const int who = find(socket);
  if (who >= 0) {
    tell(who, WifiNews::GONE, 0, room->fromPhone);
    sockets[who] = -1;
  }
  close(socket);
}

static void sendWaiting(void *) {
  Outgoing &m = room->sending;
  sending = false;
  size_t n;
  while ((n = xMessageBufferReceive(out, &m, sizeof(m), 0)) > 0) {
    if (find(m.socket) < 0) continue;
    httpd_ws_frame_t f = {};
    f.final = true;
    f.type = HTTPD_WS_TYPE_TEXT;
    f.payload = reinterpret_cast<uint8_t *>(m.text);
    f.len = n - offsetof(Outgoing, text);
    if (httpd_ws_send_frame_async(server, m.socket, &f) != ESP_OK) httpd_sess_trigger_close(server, m.socket);
  }
}

// ---- Messages. These run in the robot's task. ----

WifiNews wifiRead(int &who, const char *&text, size_t &length) {
  if (!on) return WifiNews::NOTHING;
  Incoming &m = room->reading;
  const size_t n = xMessageBufferReceive(in, &m, sizeof(m), 0);
  if (!n) return WifiNews::NOTHING;
  who = m.who;
  text = m.text;
  length = n - offsetof(Incoming, text) - 1;
  return static_cast<WifiNews>(m.news);
}

void wifiSend(int who, const char *text, size_t length) {
  if (!on || closing || length > LONGEST) return;
  Outgoing &m = room->writing;
  m.socket = sockets[who];
  if (m.socket < 0) return;
  memcpy(m.text, text, length);
  // The robot never waits for a slow phone. One that is too slow is let go, and connects again.
  if (!xMessageBufferSend(out, &m, offsetof(Outgoing, text) + length, 0)) httpd_sess_trigger_close(server, m.socket);
  if (!sending.exchange(true) && httpd_queue_work(server, sendWaiting, nullptr) != ESP_OK) sending = false;
}

// ---- Pages. The web server asks, and loop() reads the card (see card_files.h). ----

static std::atomic<bool> asked{false};
static SemaphoreHandle_t answered;

static bool ask() {
  asked = true;
  for (uint32_t waited = 0; !xSemaphoreTake(answered, pdMS_TO_TICKS(50)); waited += 50) {
    if (!closing && waited < CARD_MS) continue;
    if (asked.exchange(false)) return false;  // loop() hasn't begun
    xSemaphoreTake(answered, portMAX_DELAY);   // it is busy with it right now
    break;
  }
  return room->page.length >= 0;
}

void wifiPages() {
  if (!asked.exchange(false)) return;
  Page &page = room->page;
  if (page.list) {
    strlcpy(page.data, filesPages(page.from), sizeof(page.data));
    page.length = strlen(page.data);
  } else {
    page.length = filesRead(page.path, page.from, page.data, sizeof(page.data), page.size);
  }
  xSemaphoreGive(answered);
}

static esp_err_t hubPage(httpd_req_t *r) {
  httpd_resp_set_type(r, "text/html; charset=utf-8");
  httpd_resp_set_hdr(r, "Cache-Control", "no-store");
  const char *at = HUB_PAGE;
  while (const char *hole = strstr(at, "{{")) {
    if (httpd_resp_send_chunk(r, at, hole - at) != ESP_OK) return ESP_FAIL;
    const Written words(hole[2] == 'n' && hole[3] == 'a' ? WiFi.softAPSSID().c_str()
                        : MihawkScreens::text(hole[2] == 'c' ? MihawkScreens::TEXT_CHOOSE_PAGE : MihawkScreens::TEXT_NO_PAGES));
    if (*words.text && httpd_resp_send_chunk(r, words.text, HTTPD_RESP_USE_STRLEN) != ESP_OK) return ESP_FAIL;
    at = strstr(hole, "}}") + 2;
  }
  if (httpd_resp_send_chunk(r, at, HTTPD_RESP_USE_STRLEN) != ESP_OK) return ESP_FAIL;
  return httpd_resp_send_chunk(r, nullptr, 0);
}

static esp_err_t pageList(httpd_req_t *r) {
  Page &page = room->page;
  const char *from = strstr(r->uri, "from=");
  page.list = true;
  page.from = from ? strtoul(from + 5, nullptr, 10) : 0;
  if (!ask()) return httpd_resp_send_404(r);
  httpd_resp_set_type(r, "application/json");
  httpd_resp_set_hdr(r, "Cache-Control", "no-store");
  return httpd_resp_send(r, page.data, page.length);
}

static esp_err_t cardPage(httpd_req_t *r) {
  Page &page = room->page;
  char path[FileJob::PATH];
  if (!pageFile(r->uri, path, sizeof(path))) return httpd_resp_send_404(r);
  page.list = false;
  page.from = 0;
  snprintf(page.path, sizeof(page.path), "%s.gz", path);
  const bool packed = ask();
  if (!packed) {
    strcpy(page.path, path);
    if (!ask()) return httpd_resp_send_404(r);
  }
  httpd_resp_set_type(r, pageType(path));
  httpd_resp_set_hdr(r, "Cache-Control", "no-cache");  // the learner changes the page and looks again
  if (packed) httpd_resp_set_hdr(r, "Content-Encoding", "gzip");
  const uint32_t size = page.size;
  for (;;) {
    if (page.length && httpd_resp_send_chunk(r, page.data, page.length) != ESP_OK) return ESP_FAIL;
    page.from += page.length;
    if (page.from >= size || !page.length) break;
    if (!ask()) return ESP_FAIL;  // the card is out: the phone sees a broken page, not half of one
  }
  if (page.from != size) return ESP_FAIL;
  return httpd_resp_send_chunk(r, nullptr, 0);
}

// ---- On and off ----

static bool serve() {
  httpd_config_t c = HTTPD_DEFAULT_CONFIG();
  c.stack_size = 6144;
  c.max_open_sockets = 10;
  c.lru_purge_enable = true;  // phones keep links open that they don't use; the ones on /ws are always in use
  c.send_wait_timeout = 2;
  c.recv_wait_timeout = 2;
  c.keep_alive_enable = true;  // a phone that left without a word
  c.keep_alive_idle = 5;
  c.keep_alive_interval = 3;
  c.keep_alive_count = 3;
  c.uri_match_fn = httpd_uri_match_wildcard;
  c.close_fn = closed;
  if (httpd_start(&server, &c) != ESP_OK) return false;
  httpd_uri_t u = {};
  u.method = HTTP_GET;
  u.uri = "/ws", u.handler = message, u.is_websocket = true;
  bool good = httpd_register_uri_handler(server, &u) == ESP_OK;
  u.is_websocket = false;
  u.uri = "/", u.handler = hubPage;
  good = httpd_register_uri_handler(server, &u) == ESP_OK && good;
  u.uri = "/pages*", u.handler = pageList;
  good = httpd_register_uri_handler(server, &u) == ESP_OK && good;
  u.uri = "/p/*", u.handler = cardPage;
  return httpd_register_uri_handler(server, &u) == ESP_OK && good;
}

bool wifiBegin(const char *name, const char *password) {
  if (on) return true;
  if (!answered) answered = xSemaphoreCreateBinary();
  room = static_cast<Room *>(calloc(1, sizeof(Room)));
  in = xMessageBufferCreate(WAITING);
  out = xMessageBufferCreate(WAITING);
  for (auto &s : sockets) s = -1;
  closing = sending = asked = false;
  // A class full of hubs: each one always takes the same of the three channels that don't overlap.
  uint8_t mac[6];
  esp_read_mac(mac, ESP_MAC_WIFI_SOFTAP);
  static const int CHANNELS[] = {1, 6, 11};
  WiFi.persistent(false);
  const bool good = answered && room && in && out && WiFi.softAP(name, password, CHANNELS[mac[5] % 3], 0, WIFI_LINKS) && serve();
  on = true;  // so wifiEnd() clears up
  if (!good) {
    Serial.println("Wi-Fi didn't start");
    wifiEnd();
    return false;
  }
  Serial.printf("Wi-Fi is on, %u bytes of memory free\n", static_cast<unsigned>(ESP.getFreeHeap()));
  return true;
}

void wifiEnd() {
  if (!on) return;
  closing = true;
  if (server) httpd_stop(server);
  server = nullptr;
  WiFi.softAPdisconnect(true);
  WiFi.mode(WIFI_OFF);
  on = false;
}

void wifiForget() {
  if (on) return;
  if (in) vMessageBufferDelete(in);
  if (out) vMessageBufferDelete(out);
  in = out = nullptr;
  free(room);
  room = nullptr;
}

bool wifiOn() { return on && !closing; }
uint8_t wifiJoined() { return wifiOn() ? WiFi.softAPgetStationNum() : 0; }
