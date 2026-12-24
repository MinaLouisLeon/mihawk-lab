# Kit 4, Step 1: Hardware

Kit 4 is the IoT expansion (ages 15+). It is an independent expansion that needs only the Core, plus the optional Circuit Basics Pack where stated (D-017, D-021).

Theme: robots and devices that talk to each other, to phones and to the internet (D-021). Three parts:
1. Connected devices.
2. Data.
3. Smart systems and automation.

Principles (D-021):
- No AI: no on-device machine learning and no image recognition.
- Low voltage only: relays and pumps switch 5–12 V loads, never household mains. Mains topics are taught with safe models.
- Local first, with no server for learners' data.

## 1. Kit 4 contents (D-021)

- **Sensors (10):**
  - [ ] BME280: temperature, humidity and pressure (I²C).
  - [ ] BH1750 light sensor, in lux (I²C).
  - [ ] Rain sensor.
  - [ ] Capacitive soil moisture sensor.
  - [ ] Water level sensor.
  - [ ] HC-SR501 PIR motion sensor.
  - [ ] 2 × reed switches with magnets.
  - [ ] RC522 RFID reader with 2 cards. It needs SPI, on the wide expansion port.
  - [ ] INA219 current and power sensor (I²C).
  - [ ] ENS160 air quality sensor (I²C).
  - No MQ-series gas sensors, because they run hot.
- **Actuators and outputs:**
  - [ ] 1 × 2-channel 5 V relay module with optocouplers. It switches 5–12 V loads only.
  - [ ] 1 × mini submersible pump (3–6 V) with silicone tube.
  - [ ] 1 × small 5 V fan.
  - [ ] 1 × WS2812B RGB LED ring with 16 LEDs.
  - Door and window movement reuses the Core's 2 MG90S servos. No solenoid locks.
  - The pump, fan, relay and LED ring use a separate Kit 4 power supply, not the hub (D-021).
- **Kit 4 power board** (our own, D-021):
  - [ ] battery input, fuse and switch;
  - [ ] 5 V outputs for the pump, fan, relay and LED ring;
  - [ ] a JST XH 4-pin socket (D-006) that joins its ground to the hub's and passes the control signals from a sensor port.
  - [ ] **Not decided yet:** the battery type. The owner decides when Kit 4 work starts. Kit 4 can't assume Kit 2's 9 V battery or MB102.
- **Displays and storage:**
  - [ ] A DS3231 real-time clock module (I²C, coin-cell backup), so data logs have the correct time without internet. Its address is 0x68; the hub's MPU6050 is at 0x69.
  - [ ] A 2.8″ ILI9341 colour touch screen (SPI, on the wide expansion port), for a smart home control panel.
  - The microSD card is already in the Core kit, so Kit 4 doesn't include one.
  - [ ] **Not decided yet:** whether the touch screen and the RC522 can be used at the same time on the wide port (project 18). The owner decides before Kit 4 work starts (D-021).
- **Camera:**
  - [ ] 1 × ESP32-CAM board. It is a separate device with its own ESP32 and camera, streams over Wi-Fi and uses no hub pins.
  - [ ] An ESP32-CAM-MB USB adapter, for uploading code to it.
  - [ ] A micro-USB cable for the adapter *(verify connector)*.
- **Tools and extras:**
  - [ ] A storage box.
  - [ ] A smart home model house: walls, roof, a hinged door and a window. It is published for laser cutting and 3D printing, and also included in the kit as pre-cut sheets.
  - [ ] A plant watering set: a small water tank and a drip tray. The learner brings the plant.
  - [ ] Reference cards: ESP32-CAM pinout, the Kit 4 I²C address list, and a network cheat sheet.
  - The multimeter comes from the Circuit Basics Pack.
  - No LoRa.

## 2. Safety (D-021)

- [ ] Electronics stay above and away from water, with a tray under the plant setup.
- [ ] Low voltage only.

## 3. Not decided yet

- Prices and the bill of materials (owner, D-010).
