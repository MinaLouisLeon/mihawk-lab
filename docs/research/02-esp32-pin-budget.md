# Research 02: ESP32 pin budget for the Core hub

Status: draft for discussion. Feeds D-004 (controller) and D-006 (connectors). Nothing here is locked.
Pin numbers are typical for common dev boards. Check them against the exact board we pick *(verify)*.

## 1. What the hub has to connect

| Item | Signals | Pins |
|---|---|---|
| 1.28″ round screen (GC9A01, SPI) | SCK, MOSI, CS, DC, backlight (reset can share the board's reset) | 5 |
| I²C bus (MPU6050 gyro, I²C sensors, future expansion chips) | SDA, SCL, shared by every I²C device | 2 |
| 2 TT motors via MX1508 (no encoders) | IN1–IN4, PWM on each input for speed and direction | 4 |
| MPU6050 (GY-521) interrupt, optional | INT | 0–1 |
| 4 sensor ports | 2 signals each (at least one analog-capable); I²C is shared | 8 |
| Buzzer | 1 PWM | 1 |
| 3 buttons | One analog pin with a resistor ladder (or 3 digital pins) | 1 (or 3) |
| Battery voltage sensing | 1 analog | 1 |
| **Total** | | **22–23 (or 25 with 3 digital buttons)** |

Revision 2026-12-22: the owner prefers TT motors without encoders, an MX1508 driver and an MPU6050 (GY-521). This saves 4 pins compared with encoder motors.

## 2. Can each ESP32 variant support it?

**Classic ESP32 (WROOM-32 dev board): possible after the revision, but with no spare pins.**
- About 22–25 usable pins after excluding the flash pins (6–11) and the risky strapping pins.
- GPIO 34–39 are input only, so they can't drive anything.
- Only 6 analog pins work while Wi-Fi is on (ADC1), and we need exactly 6 (4 ports, battery, buttons). ADC2 is unavailable while Wi-Fi runs, and the robot always uses Wi-Fi for the web creator.
- The plain WROOM has no PSRAM, which limits smooth screen animations.
- A PSRAM version uses 2 more pins.

**ESP32-S3 (e.g. DevKitC-1 N16R8: 16 MB flash, 8 MB PSRAM): yes, with about 3–4 spare pins.**
- About 26 safe pins after excluding USB (19, 20), the serial console (43, 44), the PSRAM pins (35–37) and the strapping pins (0, 3, 45, 46) *(verify)*.
- 10 analog pins work alongside Wi-Fi (ADC1, GPIO 1–10), which is enough for the 4 sensor ports, the battery and the buttons.
- Hardware pulse counters (PCNT): 4 units, free for an optional wheel-speed sensor later.
- PSRAM gives smooth screen animations and room for web pages.

## 3. How to get headroom

- **Buttons on one analog pin** (a resistor ladder) saves 2 pins.
- **An I²C GPIO expander** (e.g. PCA9555 or MCP23017) adds 16 slow pins on the existing I²C bus. These suit buttons, motor-driver enable lines and status LEDs, but not encoders or the screen.
- **An I²C servo driver** (PCA9685) drives 16 servos with 0 extra pins. This fits Kit 3's walking robot (4–6 servos) without touching the hub's pins.
- **A second round screen** (two eyes) needs only 1 more pin, for its chip select (CS).

## 4. The bigger design choice: what is a "port"?

**Option A: dedicated ports (EV3 style).**
- 2 motor ports and 4 sensor ports, keyed differently so they can't be swapped.
- Simple, cheap and open, and it fits the S3 pin budget above.

**Option B: universal smart ports (Robot Inventor style).**
- Any device works in any port. Each module carries a tiny microcontroller (e.g. CH32V003 or ATtiny) and talks over a shared bus.
- Each port needs only power plus a bus, so the number of ports is almost unlimited.
- Every module needs its own chip and firmware, which makes modules more expensive and the project more complex.
- The electronics are hidden inside the modules. Kit 2's breakout adapter can still expose raw pins.

**Option C: hybrid.**
- Dedicated motor ports.
- Sensor ports that accept either a simple analog/digital sensor or an I²C sensor on the same connector.
- This keeps most of A's simplicity and gains some of B's flexibility.

## 5. Recommendation (for discussion)

- Use the **ESP32-S3 with PSRAM**: the pins, the analog inputs that work with Wi-Fi, and the PSRAM all fit our feature list.
- Use **Option A or C ports**, plus the **I²C bus as the expansion path**. Servos, the GPIO expander and the extra displays all hang off I²C or SPI, so later kits never run out of pins.
