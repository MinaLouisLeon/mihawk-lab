# Kit 4, Step 2: Firmware

This step builds on the Kit 1–3 firmware.

## 1. Connectivity: all 8 (D-021, D-014 stack 9)

- [ ] Wi-Fi hotspot (AP) mode.
- [ ] Wi-Fi station mode.
- [ ] A web server on the hub (HTTP and WebSockets), using the ESP-IDF HTTP server.
- [ ] Bluetooth LE with NimBLE-Arduino. It works with Chrome on Android; iPhone browsers fall back to Wi-Fi.
- [ ] ESP-NOW, hub to hub, using the ESP-IDF APIs.
- [ ] MQTT:
  - the client is the ESP-IDF esp-mqtt client;
  - one hub can act as the broker, with PicoMQTT (licence *(verify)*), so a classroom needs no laptop or Raspberry Pi;
  - a laptop broker is also supported.
- [ ] Web APIs: HTTP requests for public data, such as a weather forecast.
- [ ] Over-the-air (OTA) code updates, using ESP-IDF OTA. Cable upload stays the default.
  - **Not decided yet:** whether an OTA upload is written into an SD card slot or into a second flash partition. The owner decides before Kit 4 work starts (D-021).
- LoRa is out of scope.

## 2. Data (D-021)

- [ ] Data is stored in three places:
  - on the hub (flash: small logs and settings);
  - on the microSD card (long logs);
  - on the learner's computer.
- [ ] None of these sends data to the internet.
- [ ] Timestamped logs, with the time from the DS3231.
- [ ] One button wipes all saved data from the hub (personal data rule 4).

## 3. Security (D-021)

- [ ] Each hub keeps the unique Wi-Fi name and password it has from the factory (from Kit 1), with a QR code.
- [ ] The learner can change the hub password.

## 4. Kit 4 devices on the hub

- [ ] The Kit 4 I²C sensors and the DS3231 (D-021).
- [ ] The RC522 and the ILI9341 touch screen on the wide expansion port (D-006, D-021).
- [ ] The touch screen driven by LovyanGFX, with an LVGL UI (D-014 stack 9).
- [ ] The relay, pump, fan, WS2812B ring, rain, soil, water level, PIR and reed switch sensors (D-021).

## 5. ESP32-CAM (D-021)

- [ ] Firmware for the separate ESP32-CAM device:
  - a local live view only;
  - nothing recorded unless the learner chooses;
  - nothing sent to the internet;
  - no image recognition.

## 6. Later (D-021)

- MicroPython, as an optional extra. It needs a separate hub firmware and a Python version of the hub library.
