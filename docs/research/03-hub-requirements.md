# Research 03: Hub requirements from all four kits

Status: draft for the brain decision (D-004). Collects every hub requirement locked in D-018 to D-021. Pin numbers are typical; check them against the exact board *(verify)*.

## 1. What the hub must support

**Built into the hub (every kit)**
- 1.28″ round colour screen, GC9A01 (SPI).
- microSD card slot (SPI, shares the screen's bus).
- MPU6050 motion sensor (I²C), with AD0 tied high so it uses address 0x69 (the DS3231 in Kit 4 uses 0x68).
- MX1508 motor driver for 2 TT motors (4 PWM pins).
- 3 buttons (one analog pin with a resistor ladder) and a buzzer.
- 2S 18650 battery, charged externally (decided 2026-12-22); battery-level reading (1 analog pin).
- USB-C for code upload (every kit). Battery charging is external (D-009).
- Wi-Fi and Bluetooth LE; unique network name and password per hub.

**Ports the kits plug into**
- Grove 4-pin sensor ports (5 V power, 2 signals). Kit 1 uses 2 at once (ultrasonic, line follower).
- Both signals in a port analog-capable, for the Kit 3 joystick.
- Hardware pulse counting on port pins, for the 2 Kit 3 speed sensors.
- I²C devices from Kits 3 and 4: PCA9685, TCS34725, LCD, BME280, BH1750, INA219, ENS160, DS3231.
- SPI devices from Kits 3 and 4: MAX7219 matrix, RC522 RFID (3.3 V only), 2.8″ ILI9341 touch screen.
- 2 servo headers for the Core's MG90S servos (Kit 3's extra servos go through the PCA9685).
- 2 motor sockets.
- A UART link, for the Uno (Kit 3 proposal) or other boards. The ESP32 can route a UART to any port pins.

**Power (D-009)**
- About 3 A at 5 V for servos (Kit 3) and the pump, fan and LED ring (Kit 4).
- 2S battery protection: over-discharge, short circuit and reverse insertion (no balancing needed with external per-cell charging).
- TT motors limited to their 3–6 V rating from an 8.4 V battery.

## 2. Pin budget (ESP32-S3)

| Group | Pins |
|---|---|
| Screen (SCK, MOSI, CS, DC, backlight) | 5 |
| microSD (MISO, CS; shares SCK and MOSI) | 2 |
| I²C bus (internal and Grove I²C ports) | 2 |
| MX1508 motors | 4 |
| Buzzer, button ladder, battery level | 3 |
| 3 Grove sensor ports × 2 signals | 6 |
| SPI expansion port (shares SCK, MOSI, MISO; adds CS, DC, touch CS) | 3 |
| 2 servo headers | 2 |
| **Total** | **27** |

**Board variants**
- **ESP32-S3 N16R8 / N8R8 (octal PSRAM):** about 26 safe pins (the PSRAM takes GPIO 35–37). This is 1 pin short.
- **ESP32-S3 N8R2 / N16R2 (quad PSRAM, 2 MB):** GPIO 35–37 are free, giving about 29 safe pins and 2 spare *(verify)*. 2 MB PSRAM is plenty for the 240×240 screen (a frame buffer is about 115 KB).
- **Classic ESP32:** not enough pins or analog inputs.

**Analog inputs while Wi-Fi is on (ADC1, GPIO 1–10):** we need 8 (6 port signals, battery, buttons), and 10 are available.

## 3. Engineering points to design and test
- **Port signal protection.** One port signal must work as analog input, digital input, digital output and PWM, and must survive 5 V module outputs (e.g. HC-SR04 echo). Plan: 3.3 V signals with a series resistor and a clamp to 3.3 V. A plain divider or a bidirectional level shifter each breaks one of these uses.
- **5 V modules on 3.3 V signals:** most accept 3.3 V as logic high. Check each module in the kits.
- **The RC522 and the touch screen** run on 3.3 V, so the SPI expansion port must supply 3.3 V as well as 5 V.
- **I²C addresses:** check the full list for clashes beyond MPU6050/DS3231. For example, DS3231 boards often carry an EEPROM at 0x57.
