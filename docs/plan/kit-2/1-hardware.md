# Kit 2, Step 1: Hardware

Kit 2 is the Circuits expansion (ages 9–11). It is an independent expansion that needs only the Core (D-017, D-019). It is hub-only, with no second controller: the Uno goes in Kit 3 (D-019).

Scope, in three stages (D-019):
1. Electricity without code, on a breadboard with its own battery.
2. Circuits controlled by the hub through a port-to-breadboard adapter, designed first in the simulator.
3. Robot upgrades on a mini breadboard mounted on the chassis grid.

## 1. Our own breakout board (D-019; JST XH 4-pin, was Grove, D-006)

- [ ] 2 breakout boards per kit.
- [ ] Each board has:
  - a JST XH 4-pin socket (side- or top-entry: **Not decided yet**);
  - a labelled 4-pin breadboard header (5V, GND, S1, S2);
  - series resistors on the signal lines;
  - a resettable fuse on 5 V.
- [ ] Goal: wiring mistakes can't damage the hub.

## 2. Mechanical parts

- [ ] A mount for the 170-point breadboard on the robot's chassis grid (D-019, stage 3).
- [ ] Clip-on housing files for the Kit 2 sensor modules, published as printables for mounting on the robot in stage 3. The modules themselves ship bare (D-019).
- [ ] A storage box with labelled compartments (D-019).

## 3. Kit 2 contents (D-019)

- **Power:**
  - [ ] a 9 V battery holder (snap clip with switch);
  - [ ] an MB102 power module, fed by the 9 V holder, giving 5 V or 3.3 V per rail. It keeps raw 9 V off the breadboard and away from hub pins.
- **Breadboards:**
  - [ ] 1 × 400-point (desk);
  - [ ] 1 × 170-point (mounts on the robot).
- **Wires:**
  - [ ] a pre-cut solid-core jumper kit (about 140 pieces, colour-coded by length);
  - [ ] about 20 male–male and 10 male–female Dupont jumpers.
- **Hub connection:**
  - [ ] 2 × our breakout boards.
- **Resistors:**
  - [ ] 220 Ω × 10, 330 Ω × 10, 1 kΩ × 10, 10 kΩ × 10, 100 kΩ × 5.
- **Capacitors (all rated 25 V or more):**
  - [ ] 100 nF ceramic × 5;
  - [ ] 10 µF electrolytic × 2;
  - [ ] 100 µF electrolytic × 2;
  - [ ] 1000 µF electrolytic × 1.
- **Diodes:**
  - [ ] 2 × 1N4007.
- **Inputs:**
  - [ ] 4 × 12 mm tactile push buttons with coloured caps;
  - [ ] 2 × SPDT slide switches;
  - [ ] 2 × 10 kΩ breadboard potentiometers with knobs;
  - [ ] 2 × LDRs;
  - [ ] 1 × ball tilt switch;
  - [ ] 1 × reed switch with a small magnet.
  - No joystick in Kit 2.
- **Outputs:**
  - [ ] 21 × 5 mm LEDs: red 5, yellow 5, green 5, blue 3, white 3;
  - [ ] 2 × 5 mm common-cathode RGB LEDs;
  - [ ] 1 × passive buzzer;
  - [ ] 1 × active buzzer;
  - [ ] 1 × small 130-size DC motor with a fan blade.
- **Sensors (modules ship bare, with male–female Dupont jumpers):**
  - [ ] 1 × 10 kΩ NTC thermistor (bare);
  - [ ] 1 × DHT11 module;
  - [ ] 1 × sound sensor module (KY-038 type, digital and analog outputs);
  - [ ] 1 × HC-SR501 PIR motion sensor.
- **Measuring:**
  - [ ] a basic digital multimeter (DT830B class).
- **Other tools:**
  - [ ] a storage box with labelled compartments;
  - [ ] a small screwdriver;
  - [ ] reference cards: resistor colour code, breadboard layout, and LED and capacitor polarity.
- The 7-segment display is not in Kit 2. It moved to Kit 3, with a 74HC595.

## 4. Safety rules for the hardware (D-019)

- [ ] Keep the 9 V supply away from hub pins. The MB102 sits between the battery and the breadboard.
- [ ] LEDs at 9 V need larger resistors (about 470 Ω–1 kΩ).
- [ ] The DC motor runs only from the MB102 or the battery, never from hub pins. Driving it from the hub needs a transistor, which comes in Kit 3.

## 5. Not decided yet

- Prices and the bill of materials (owner, D-010).
