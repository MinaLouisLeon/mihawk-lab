# Research 04: Using the classic ESP32 30-pin board as the hub brain

Status: draft for the brain decision (D-004). Board studied: "ESP32 Development Board Wi-Fi and Bluetooth 30-Pin, Type-C" from makerselectronics.com (ESP-WROOM-32, 4 MB flash, no PSRAM stated, 325 EGP). The pin list assumes the common 30-pin DevKit V1 layout. Check it against the shop's pinout image *(verify)*.

## 1. Pins this board gives us

- **19 input/output pins:** 2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33.
- **4 input-only pins:** 34, 35, 36 (VP), 39 (VN). They can read but never drive anything.
- **Reserved:** 1 and 3 (USB serial for upload). GPIO 0 is the BOOT button and isn't on the header.
- **Analog inputs that work with Wi-Fi on (ADC1):** only 32, 33, 34, 35, 36, 39. Of these, only **32 and 33 can also be outputs**.
- **Startup (strapping) pins:** 2, 5, 12 and 15. GPIO 12 must be low at power-on or the board won't boot, so only parts that never pull it high may use it (e.g. the buzzer's transistor input).
- **Hardware pulse counters:** 8 units, routable to any pin. Fine for the Kit 3 speed sensors.

## 2. Memory limits

- **No PSRAM, about 520 KB of RAM.** A full 240×240 screen frame (about 115 KB) competes with Wi-Fi and Bluetooth. Faces must be drawn in strips (sprites), not whole frames.
- **Wi-Fi and Bluetooth LE at the same time** are tight on memory. Projects should use one at a time where possible.
- **4 MB flash.** OTA updates need two app slots of about 1.9 MB each, which still works. Faces, sounds and logs go on the hub's microSD card.

## 3. Options

### Option 1: Keep almost everything, with one helper chip on the carrier
- **Move the PCA9685 servo chip from Kit 3 onto the carrier.** All servo sockets then run over I²C and use no brain pins. Kit 3 no longer needs its own PCA9685, so the cost moves into the Core.
- **Screen backlight always on.**
- **Ports:**
  - 2 analog ports, each with 1 analog in/out line (32 or 33) and 1 analog input-only line (34 or 35). The joystick fits.
  - 1 digital port with 2 in/out lines (PWM, no analog).
  - 1 SPI expansion port (CS and DC). The touch screen also borrows 1 line from the digital port.
- **Inside the hub:** buttons on GPIO 36, battery level on GPIO 39.
- **Spare pins:** none.
- **Still works:** every kit. Kit 2 lessons must choose ports carefully, for example the traffic light uses the digital port plus one analog port.

### Option 2: Simplify the hub, no helper chips
- **Only 2 sensor ports** (the analog ones). The 2 Core servos connect directly to brain pins.
- **No microSD slot in the hub.** Kit 4 adds an SD module on the SPI port.
- **Spare pins:** 1.
- **What breaks:**
  - The Kit 2 traffic light (needs 3 outputs) must be redesigned.
  - The Kit 3 delivery robot can't use the ultrasonic sensor, line follower and speed sensors together.
  - The touch screen and RFID can't be connected at the same time.

### Option 3: Add a small helper microcontroller on the carrier
- **An ATmega328P (the Uno's chip) or a CH32V003 on the carrier** runs fixed firmware that kids never program. It gives the hub extra 5 V ports with analog inputs and PWM.
- **Spare pins:** many.
- **Downsides:** two chips and two firmwares for us to build and maintain. The same "two brains" complexity we discussed for the Uno-in-the-brick idea.

## 4. Summary

| | Option 1 | Option 2 | Option 3 |
|---|---|---|---|
| Sensor ports | 3 (2 analog, 1 digital) | 2 | 3–4, plus extra 5 V ports |
| microSD slot in the hub | Yes | No | Yes |
| Servo sockets | Via an onboard PCA9685 | 2 direct | Via an onboard PCA9685 or the helper chip |
| Spare pins | 0 | 1 | Many |
| Lesson changes | Small (port choice) | Several projects redesigned | None |
| Extra cost and work | PCA9685 moves into the Core | None | Helper chip plus its firmware |

For comparison, the ESP32-S3 N8R2 fits everything with 2 spare pins, 10 analog inputs that work with Wi-Fi, PSRAM and native USB, with no compromises.
