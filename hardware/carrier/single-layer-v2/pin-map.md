# Hub version 2: pin map

Status: the ESP32-S3 pins are drawn and **wait for the owner's approval** (D-004, 2026-12-24). The Arduino Nano pins are approved and did not change (D-027). The ports keep their places and jobs. The learner's code uses port names, so it does not change (D-020).

## ESP32-S3 (GPIO numbers)

| Job | Classic ESP32 (approved, replaced) | ESP32-S3 (new) |
|---|---|---|
| SPI SCK / MOSI / MISO | 25 / 27 / 16 | 18 / 9 / 10 |
| Screen CS / DC / backlight | 26 / 5 / 21 | 8 / 40 / 42 |
| microSD CS | 13 | 13 |
| Wide port CS / DC / second CS | 15 / 4 / 14 | 21 / 11 / 47 |
| Nano reset | 32 | 16 |
| I²C SDA / SCL | 23 / 22 | 1 / 2 |
| Motor A | 33, 17 | 17, 38 |
| Motor B | 19, 18 | 41, 39 |
| Buzzer | 12 | 12 |
| Hub power check | 34 | 6 |
| Buttons | 39 | 7 |
| Face detect | 36 | 5 |
| "New event" line | 35 | 15 |
| Spare | 2 | 4, 14 |

Not used: 35, 36, 37 (memory), 0, 3, 45, 46 (start-up), 19, 20 (USB), 43, 44 (USB chip), 48 (the board's colour light). The buttons and the hub power check are on pins 1 to 10, which can measure voltage while Wi-Fi is on.

The pins come from the maker's files and the store photos, not from a real board. Check them on a real board before the hub boards are ordered.

## Arduino Nano

| Job | Old map | New map |
|---|---|---|
| Port 1 signal 1 / 2 | A0 / D2 | A1 / D2 |
| Port 2 signal 1 / 2 | A1 / D3 | A3 / D3 |
| Port 3 signal 1 / 2 | A2 / D5 | A2 / D5 |
| Port 4 signal 1 / 2 | A3 / D6 | A0 / D6 |
| Port 5 signal 1 / 2 | D4 / D7 | D9 / D10 |
| Servo 1 / servo 2 | D9 / D10 | D4 / D7 |
| "New event" line | D8 | D8 |
| I²C | A4, A5 | A4, A5 |
| Battery cells: middle / total | see D-009 (A6, A7) | A7 / A6 |

To test on samples: the screen and microSD speed, because the SPI bus no longer uses the ESP32's native SPI pins.
