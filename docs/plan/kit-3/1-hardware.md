# Kit 3, Step 1: Hardware

Kit 3 is the Motion and Maker expansion (ages 12–14). It is an independent expansion that needs only the Core, so it cannot assume Kit 2's parts (D-017, D-020).

Theme: from blocks to real code, and from simple robots to real mechanisms (D-020). Three parts run together:
1. Text coding in Arduino C++.
2. Mechanisms: servos, gears, levers and linkages, with an Otto-style walking robot, a robot arm and a sorting machine.
3. Electronics for motion: transistors, motor drivers and shift registers, designed in the simulator.

## 1. Arduino Uno (D-020)

- [ ] Kit 3 includes an Arduino Uno (or clone), programmed over a USB cable.
- [ ] The Uno connects to the hub through a yellow I²C port. The level shifting on the I²C ports is already in the Core hub (see Kit 1 hardware).
- [ ] The Uno goes in Kit 3 itself. It is not in the Circuit Basics Pack, and not in Kit 2.

## 2. Servos and the walking robot (D-020)

- [ ] 4 × MG90S servos, making 6 in total with the Core's 2. They build a walker with arms, or an arm with a gripper.
- [ ] A PCA9685 16-channel I²C servo driver, so no extra brain pins are needed.
- [ ] Walker base parts (hip brackets, legs, feet) for 3D printing and laser cutting. The hub mounts on top.
- [ ] Servo extension cables and spare horns.
- [ ] Power: about 2–3 A peak at 5 V for 6 servos. This is covered by the Core hub's 5 V power line (D-009, D-020).

## 3. Mechanics and structure: DEFERRED (D-020)

- [ ] **Waits for the owner.** The owner will get advice from the 3D printing and mechanical team.
- [ ] One option: a ready-made multi-axis (DOF) robot arm chassis. Check its servo type (MG90S-class or MG996R-class) and how it mounts to the hub.
- [ ] Gears, axles, linkages, fasteners and M3 fasteners are decided then.
- [ ] This affects projects 14, 15, 16 and 18.

## 4. Kit 3 contents (D-020)

- **Electronics for motion:**
  - [ ] 5 × NPN transistors (2N2222 or BC547);
  - [ ] 2 × logic-level MOSFETs (for example IRLZ44N; check full switching at 3.3 V *(verify)*);
  - [ ] 2 × 1N4007 diodes (flyback);
  - [ ] 1 × L293D motor driver (DIP);
  - [ ] 2 × 74HC595 shift registers.
  - No extra motor: experiments reuse a TT motor from the Core.
- **Displays:**
  - [ ] 1 × 1-digit 7-segment display (common cathode, driven by the 74HC595);
  - [ ] 1 × TM1637 4-digit 7-segment module;
  - [ ] 1 × 16×2 I²C character LCD (1602 + PCF8574);
  - [ ] 1 × MAX7219 8×8 LED matrix module (SPI, 3 signals, uses both breakouts), through the sensor ports (D-006, 2026-12-23). How it is controlled and used: **Not decided yet**; discussed when Kit 2 starts.
  - No OLED.
- **Sensors:**
  - [ ] 1 × TCS34725 I²C colour sensor;
  - [ ] 2 × micro limit switches with levers;
  - [ ] 2 × LM393 speed sensors, with slotted encoder discs for the TT motors (on sensor port 1 or 2, D-006);
  - [ ] 1 × KY-040 rotary encoder with a push button;
  - [ ] 1 × joystick module.
- **Tools:**
  - [ ] a storage box with labelled compartments;
  - [ ] a precision screwdriver set (Phillips and flat);
  - [ ] cable ties and velcro straps;
  - [ ] reference cards: transistor, L293D and 74HC595 pinouts, an I²C address list, and a block-to-C++ card.
- **Not in Kit 3:**
  - the breadboard, wires, resistors and breakout (they come from Kit 2 or the Circuit Basics Pack);
  - the multimeter (it is in the Circuit Basics Pack);
  - a soldering iron. Every module is ordered pre-soldered. Soldering may be an optional, supervised lesson, using a school's or parent's equipment.

## 5. Circuit Basics Pack (D-023, D-020)

A separate add-on for Kit 3 or Kit 4 owners who don't own Kit 2. Kit 2 owners skip it. All its parts are a subset of Kit 2.

- [ ] 1 × 400-point breadboard.
- [ ] A pre-cut jumper kit, plus 20 male–male and 10 male–female Dupont jumpers.
- [ ] 2 × our protected breakout boards (JST XH 4-pin, D-006).
- [ ] Resistors: 220 Ω, 1 kΩ and 10 kΩ (10 each).
- [ ] 11 × 5 mm LEDs: red, yellow and green (3 each), white (2).
- [ ] 4 × push buttons with caps (Kit 3 projects 2 and 3 run on the Uno, which has no hub buttons).
- [ ] 1 × 10 kΩ potentiometer.
- [ ] Capacitors: 2 × 100 nF and 1 × 100 µF.
- [ ] 1 × multimeter.
- [ ] Resistor colour-code and breadboard reference cards.
- Not included: the MB102 and 9 V battery (the Uno supplies 5 V), diodes and transistors (in Kit 3), or sensors (each kit has its own).

## 6. Not decided yet

- Prices and the bill of materials (owner, D-010).
