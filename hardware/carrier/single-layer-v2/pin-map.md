# Hub version 2: pin map

Status: approved by the owner (2026-12-24, updated the same day with the pin strips) (D-027, D-004). It replaces the first map. The ports keep their places and jobs. The learner's code uses port names, so it does not change (D-020).

## ESP32 (GPIO numbers)

| Job | Old map | New map |
|---|---|---|
| SPI SCK / MOSI / MISO | 18 / 23 / 19 | 25 / 27 / 16 |
| Screen CS / DC / backlight | 5 / 27 / 4 | 26 / 5 / 21 |
| microSD CS | 13 | 13 |
| Wide port CS / DC / second CS | 15 / 14 / 16 | 15 / 4 / 14 |
| Nano reset | 17 | 32 |
| I²C SDA / SCL | 21 / 22 | 23 / 22 |
| Motor A | 25, 26 | 33, 17 |
| Motor B | 32, 33 | 19, 18 |
| Buzzer | 12 | 12 |
| Hub power check | 35 | 34 |
| Buttons | 34 | 39 |
| Face detect | 36 | 36 |
| "New event" line | 39 | 35 |
| Spare | 2 | 2 |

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
