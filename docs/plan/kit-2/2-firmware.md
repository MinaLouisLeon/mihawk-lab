# Kit 2, Step 2: Firmware

This step builds on the Kit 1 hub and ATmega firmware.

## 1. Hub voltmeter app (D-019)

- [ ] A "hub voltmeter" app that shows, on the hub screen, the voltage on a breakout pin.
- [ ] Range: 0–5 V, measured through the protected breakout.

## 2. Kit 2 parts through the sensor ports (D-006, D-019)

- [ ] Hub-controlled circuits connect through the 2 breakout boards on the sensor ports, which are run by the ATmega.
- [ ] Port features used by Kit 2 (D-006):
  - analog or digital on signal 1 of ports 1–4;
  - digital with PWM on signal 2;
  - software PWM on any port pin, for LEDs.
- [ ] Support the Kit 2 inputs, outputs and sensors used by the stage 2 and 3 projects:
  - inputs: buttons, switches, potentiometers, LDRs, tilt and reed switches;
  - outputs: LEDs, RGB LEDs, buzzers;
  - sensors: NTC thermistor, DHT11, KY-038, HC-SR501 PIR.

## 3. Hub library

- [ ] The generated C++ shown in "Peek at the code" (see Step 3) must be real Arduino C++ that runs on the hub (D-019).
