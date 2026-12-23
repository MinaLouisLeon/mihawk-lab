# Kit 3, Step 2: Firmware

This step builds on the Kit 1 and Kit 2 firmware.

## 1. Two-layer hub library (D-020)

- [ ] The hub library in two layers:
  - a **friendly layer**, for example `robot.forward(30)`, `face.show(HAPPY)`, `sonar.distance()`;
  - the **raw Arduino layer**: `digitalWrite`, `analogRead`, `Servo`.
  - both layers use port names, never chip pin numbers (D-020, 2026-12-23).
- [ ] Lessons start with the friendly layer, then open it up.
- [ ] Text code always runs by upload. Live mode is for blocks only.

## 2. Kit 3 devices on the hub

- [ ] PCA9685 16-channel servo driver, over I²C (D-020).
- [ ] Speed sensors: ports 1 and 2 count fast pulses on signal 2 with hardware interrupts, on the ATmega (D-006, D-004).
- [ ] TCS34725 colour sensor, over I²C (D-020).
- [ ] Precise driving: speed sensors, gyro and P control (project 10, D-020).

## 3. Uno link (D-020)

- [ ] The hub and the Uno work together over a yellow I²C port, for projects 14–16 and 18. The link is I²C only: the Uno is an I²C device and the hub is in charge (D-020).

## 4. Uno programs (D-020)

- [ ] Projects 1–9 and 13 run on the Uno, on the breadboard.
- [ ] Uno code is compiled and uploaded with the bundled arduino-cli and avrdude (D-014 stack 5).
