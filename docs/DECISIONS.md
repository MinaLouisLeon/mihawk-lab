# Mihawk Lab: Decision Log

We discuss each decision here, then lock it. A locked decision changes only through a new decision that supersedes it, so the history is kept.

**Statuses**
- `OPEN`: not discussed yet.
- `DISCUSSING`: options are on the table.
- `LOCKED`: agreed; build on it.
- `DEFERRED`: parked on purpose; revisit at the stated time.
- `SUPERSEDED by D-xxx`: replaced by a later decision.

**Template**
```
## D-xxx: Title
Status: OPEN | DISCUSSING | LOCKED (YYYY-MM-DD) | SUPERSEDED by D-xxx
Context: why we need to decide
Options: A / B / C, with pros and cons
Decision: what we chose
Rationale: why
Consequences: what this commits us to
```

---

## Summary

| ID | Decision | Status |
|---|---|---|
| D-001 | Project vision and scope | LOCKED |
| D-002 | Licence and usage | DEFERRED |
| D-003 | Age bands and learning path | LOCKED (contents in D-018 to D-021) |
| D-004 | Main controller board(s) | LOCKED |
| D-005 | Mechanical construction system | LOCKED |
| D-006 | Connector and wiring standard | LOCKED |
| D-007 | Actuators (motors and servos) | LOCKED (per kit, D-018 to D-021) |
| D-008 | Sensor set | LOCKED (per kit, D-018 to D-021) |
| D-009 | Power system | LOCKED (charger model to choose) |
| D-010 | Kit tiers and bill of materials | DISCUSSING (contents locked; prices open) |
| D-011 | Programming environments | LOCKED |
| D-012 | Circuit and board simulator | LOCKED (engines in D-014) |
| D-013 | ESP32 web/app creator | LOCKED |
| D-014 | Software platform and tech stack | LOCKED |
| D-015 | Course structure and format | LOCKED |
| D-016 | Course languages | LOCKED |
| D-017 | Kit architecture: common Core plus independent expansions | LOCKED |
| D-018 | Kit 1 (Core starter) contents | LOCKED |
| D-019 | Kit 2 (Circuits expansion) contents | LOCKED |
| D-020 | Kit 3 (Motion and Maker expansion) contents | LOCKED (mechanics deferred) |
| D-021 | Kit 4 (IoT expansion) contents | LOCKED |
| D-022 | Hub case design | LOCKED |
| D-023 | Circuit Basics Pack contents | LOCKED |
| D-024 | Delivery roadmap: kit by kit | LOCKED |
| D-025 | Repository structure (stage 0) | LOCKED |

---

## D-001: Project vision and scope
Status: LOCKED (2026-12-22)
Context: We need a shared statement of what we are building.
Decision:
- An educational robotics and electronics platform that takes the best of Otto DIY (open, cheap, real electronics, Arduino code) and LEGO Mindstorms EV3 and Robot Inventor (reconfigurable building, plug-and-play, encoder motors, structured curriculum).
- The parts: a physical kit, courses for several age groups, a circuit designer and simulator (wires, Arduino, ESP32, resistors, capacitors and more), Arduino-language coding, a Scratch-like block editor for kids, and an App Inventor-style web page creator for ESP32.
- Order of work: research, then decisions, then a plan, then implementation. No code until the plan is agreed.
Rationale: As stated by the project owner.
Consequences: Every later decision must serve both young beginners and older learners on the same platform.

## D-002: Licence and usage
Status: DEFERRED (2026-12-22): the project owner will decide the licences before the first public release.
Context: The project is open source and meant for education. Hardware, software and course content each need a licence.
Options:
- Software: A) GPL-3.0, so derivatives stay open. B) MIT or Apache-2.0, for the widest reuse.
- Hardware: A) CERN-OHL-S, strongly reciprocal. B) CERN-OHL-P, permissive. C) CC-BY-SA.
- Courses: A) CC-BY-SA 4.0. B) CC-BY-NC-SA 4.0, which forbids commercial use.
- Open point: "education only". A standard open-source licence cannot forbid commercial use; only NC licences (for content) can. Do we want NC on the courses, or open use plus a trademark on the project name?
Decision: _pending_
Owner note (2026-12-22): the project is for education and is non-commercial. If commercial use is considered later, the owner will check whether it is allowed under the licences of the tools, libraries and assets we use.
Consequence: keep a licence register (name, licence, link, commercial use allowed?) for every third-party tool, library, font, image and model we adopt, starting with the software decisions.

## D-003: Age bands and learning path
Status: LOCKED (2026-12-22). The contents of each band are locked in D-018 (Kit 1) to D-021 (Kit 4).
Context: The kit and the software must scale from young kids to teens.
Decision (locked part): Option A, the full range in four bands:
- Band 1 (ages 6–8): blocks only, plug-and-play, no wiring.
- Band 2 (ages 9–11): blocks plus first breadboard circuits.
- Band 3 (ages 12–14): Arduino C++, real wiring, the circuit simulator.
- Band 4 (ages 15+): ESP32, IoT, the web page creator, and possibly MicroPython.

## D-004: Main controller board(s)
Status: LOCKED (2026-12-22). Approach, brain and pin maps all locked below.
Context: Otto uses an Arduino Nano; LEGO uses a closed, standalone brick.
Decision (locked part): One hub for all bands: a standard, off-the-shelf ESP32 development board plugged into our own open-source carrier board. The carrier provides the keyed ports, power, buttons and feedback. A fully custom PCB may come later.
Rationale: Cheaper to start, anyone can source the board, and the design stays open. It also satisfies D-017 (one hub through every band).
Resolved (2026-12-22): ESP32 variant, second controller and ports are all settled below and in D-006 and D-020.
Timing (2026-12-22): The hub's brain and contents will be decided after every kit has been reviewed, based on the components shipped in each kit. Inputs: research/02-esp32-pin-budget.md, 03-hub-requirements.md, 04-classic-esp32-30pin-option.md.
Brain CHANGED (owner, 2026-12-24): the main brain becomes an ESP32-S3 board, starting with one sample. It replaces the classic ESP32 below.
- Reason: the S3 was dropped on 2026-12-22 only because it wasn't sold locally without a camera, and now it is. The S3 board (N16R8) has 16 MB flash and 8 MB PSRAM, against 4 MB and none. The hub firmware fills 89% of its space today, and the memory for Wi-Fi and Bluetooth together was an open risk.
- Listings (2026-12-24): RAM "ESP32-S3-1N16R8", 475.00 EGP, https://www.ram-e-shop.com/shop/kit-esp32-s3-1n16r8-wroom-1-esp32-s3-1n16r8-wifi-bluetooth-5-0-ble-mesh-development-board-9280 ; Future Electronics "ESP32-S3-1N16R8", 490.00 EGP, https://store.fut-electronics.com/products/esp32-s3-devkitc-1-copy (its text describes another board). The classic board costs 325.00 EGP.
- The Arduino Nano stays, with the same jobs. The learner's code doesn't change, because it uses port names (D-020).
- Order CHANGED (owner, 2026-12-24): no sample is bought now. The board is checked on the internet, and the pin map, hub boards and firmware are updated from that. The facts below still need a check on a real board before the hub boards are ordered.
- Order CHANGED again (owner, 2026-12-24): nothing is ordered now. All the parts and the hub boards are ordered together, at one time, and the tests are done on them. This replaces the line above and every "before the board is ordered" test (D-020, D-027, D-028 point 65): those tests now come after the order. Accepted with it: a mistake found then can mean ordering corrected boards.
- Board facts (2026-12-24, from the RAM and Future photos and the maker's public files, https://github.com/vcc-gnd/YD-ESP32-S3; not checked on a real board):
  - Both stores show the same type, a YD-ESP32-S3 (VCC-GND). RAM's page gives 63.5 × 28 mm. Two rows of 22 pins, 25.4 mm apart, like the old board. The circuit board is 57 mm long and the antenna sticks out 6 mm.
  - Two USB-C ports: one through a CH343P chip (code upload and live mode, as now), one straight to the ESP32-S3.
  - Not usable: 35, 36, 37 (memory), 0, 3, 45, 46 (start-up), 19, 20 (USB), 43, 44 (USB chip), 48 (the board's colour light). 24 pins stay free for the hub, which needs 22.
  - Buttons and hub power check must be on pins 1 to 10, the only ones that measure voltage while Wi-Fi is on.
  - The board has its own diode on its 5 V pin, so USB power doesn't flow back into the hub while its "IN-OUT" solder bridge is open. It is open in the photos. With our 1N5817 there would be two diodes in a row, and the board would get a lower voltage.
- Pin map and hub board APPROVED (owner, 2026-12-24). The pins are in `hardware/carrier/single-layer-v2/pin-map.md`; the circuit, both boards and the firmware follow them. The Arduino Nano's pins, the ports, the top board's cable and the board size did not change. 86 pins join the two boards, in 20 strips and 3 single pins. The upper board's antenna cut-out is smaller, because the ESP32-S3 board is longer.
  - SPI: SCK 18, MOSI 9, MISO 10. Screen: CS 8, DC 40, backlight 42. microSD: CS 13. Wide port: CS 21, DC 11, second CS 47.
  - Nano reset 16, "new event" line 15. I²C: SDA 1, SCL 2. Motor A: 17, 38. Motor B: 41, 39. Buzzer 12.
  - Hub power check 6, buttons 7, face detect 5. Spare: 4, 14.
- Ground on the hub boards (auto-approved, 2026-12-24), D-029 point 15: four short insulated wires on the parts side, each in its own two small holes, join the five separate ground pieces. So the ground never depends on a plug-in module. The approved layout stays. Rejected: a new layout with the ground complete in copper (takes longer, perhaps more pins).
  - Places (2026-12-24): wires 1 and 2 on the upper board, 3 and 4 on the lower board, 5 to 15 mm long, shown in `hardware/carrier/single-layer-v2/preview/10-ground-wires.png`. Wire 4 has one bend. They are soldered before the modules, because some of them end beside or under a module.
- Flash layout APPROVED (owner, 2026-12-24): 3 MB for the learner's program, 3 MB for the Launcher, and the other 10 MB free for files (`firmware/hub/partitions.csv`). The first two have the same places as the Arduino IDE's "16M Flash (3MB APP/9.9MB FATFS)" choice, so an upload from the Arduino IDE with that choice never touches the Launcher.
- **Not decided yet:** which store, whether the 1N5817 stays or a wire link takes its place, which USB-C port the case opens, and which rules that came from small memory change (for example Bluetooth off while Wi-Fi is on, D-028 point 49; pictures on the card, point 56; no Wi-Fi in programs, point 66). Until the owner decides, those rules stay.

Brain LOCKED (2026-12-22), option 3 of research/04 (the main brain changed on 2026-12-24, see above):
- Main brain: classic ESP32 30-pin dev board (ESP-WROOM-32, 4 MB flash, USB-C), makerselectronics.com, 325 EGP. The ESP32-S3 was dropped because it isn't available locally without a camera module.
- Helper: an ATmega328P on the carrier, running our own fixed firmware. Kids never program it.
- Job split: the ESP32 runs the round screen, the microSD card, Wi-Fi, Bluetooth, web pages, the kid's program and live mode, and reads the MPU6050. The ATmega runs the sensor ports (5 V), the servo sockets and the Kit 3 speed sensors (hardware interrupts), and protects the ESP32 from kids' wiring mistakes. The MX1508 motors and the buzzer are on the ESP32 (it reads the gyro, so corrected driving runs locally); the buttons use an ESP32 input-only analog pin (the battery level moved to the Nano, 2026-12-23).
- Rejected: the ESP32-CAM as the brain (too few free pins for the round screen, a GPIO 12 boot issue, power resets, and a camera in every Core kit). It stays a separate Kit 4 device.
- Rejected: the ESP32 alone (zero spare pins, uneven 3.3 V ports, the ESP32 exposed to wiring mistakes).
- Consequence: the PCA9685 stays in Kit 3. The Uno goes in Kit 3 (D-020).
Draft pin maps APPROVED (2026-12-22). These must be checked against the real board's pinout image and datasheet before the carrier is designed; any change comes back to the owner.
Checked (2026-12-23): every ESP32 pin below is printed on the board in the Makers product photo. Still to check on a real board.
Pin map CHANGED (2026-12-24, owner): the hub version 2 map (D-027) replaces the first one. The lists below show the new pins. The old and new pins are side by side in `hardware/carrier/single-layer-v2/pin-map.md`. The learner's code does not change, because it uses port names (D-020).
- Classic ESP32 30-pin (replaced by the ESP32-S3 pins above, 2026-12-24):
  - Shared SPI bus: SCK 25, MOSI 27, MISO 16. These are not the ESP32's native SPI pins: test the screen and microSD speed on samples.
  - Screen: CS 26, DC 5, backlight 21.
  - microSD: CS 13.
  - Wide port: CS 15, DC 4, second CS (touch screen) 14.
  - ATmega reset: 32.
  - I²C: SDA 23, SCL 22.
  - MX1508 motor A: 33, 17. Motor B: 19, 18.
  - Buzzer: 12. A resistor on the hub board holds this pin low while the ESP32 starts (2026-12-23), because the ESP32 may not start if pin 12 is high. Its value comes from the schematic.
  - Hub power check: 34 (input-only; 2026-12-23). It watches the hub's 5 V logic line (D-009). It was the battery level, then spare.
  - Spare: 2.
  - Input-only: buttons (resistor ladder) 39, face detect 36, ATmega "new event" line 35.
  - USB upload (reserved): 1, 3.
- ATmega328P (DIP; on the Arduino Nano from 2026-12-23, see D-006 list):
  - Signal 1: port 1 = A1, port 2 = A3, port 3 = A2, port 4 = A0.
  - Port 1, signal 2: D2 (pulse counting; software PWM, since D2 has no hardware PWM).
  - Port 2, signal 2: D3 (pulse counting, PWM).
  - Port 3, signal 2: D5 (PWM). Port 4, signal 2: D6 (PWM).
  - Port 5: D9, D10 (digital).
  - Servo sockets: servo 1 = D4, servo 2 = D7.
  - I²C to the ESP32: A4, A5.
  - "New event" line to the ESP32: D8.
  - ISP on the shared SPI bus: D11, D12, D13.
  - 16 MHz crystal (same as the Uno; on the Nano board from 2026-12-23).
  - Battery cells (2026-12-23): A7 = the point between the cells, A6 = the total, the per-cell reading (D-009).

## D-005: Mechanical construction system
Status: LOCKED (2026-12-22)
Options considered: A) LEGO Technic-compatible parts. B) Our own screw-based beam system. C) Fixed chassis (Otto style). D) Hybrid.
Decision: D, a hybrid. A ready-made base chassis holds the hub, battery and motors. Its top and sides carry a Technic-compatible hole grid (8 mm pitch, cross axles, snap pins) for add-ons, so no screws are needed for ages 6–8.
Manufacturing: every part is published for both laser cutting (flat parts) and 3D printing (joints, brackets, housings). For 3D-printed parts, the engineering team that prints them reviews and fixes the models and chooses the printing method and material (added 2026-12-22).
Rationale: A 6-year-old gets a working robot in minutes, and can still build creatively and mix in brick parts they already own.
Consequences: Printed parts need tight tolerances to fit brick parts. We can't use the LEGO name; we say "compatible with popular brick systems". Later kits (walkers, arms) build on the same grid.

## D-006: Connector and wiring standard
Status: LOCKED (2026-12-22). Sensor connector and hub port layout locked below.
Decision (locked part):
- ~~Sensor ports use the Grove-style 4-pin connector (HY2.0-4P).~~ Superseded 2026-12-23: no Egyptian store sells Grove parts.
- Port connector (2026-12-23): sensor and I²C ports use the JST XH 4-pin connector (2.5 mm pitch, keyed so it only fits one way): VCC, GND, signal 1, signal 2.
  - Hub socket: S4B-XH-A-1, side-entry (the cable plugs in from the side), Makers 0.85 EGP, https://makerselectronics.com/product/s4b-xh-a-1-jst-xh-4-pin-header-2-5mm/ . The store's title says "Angle" but its description says "top-entry"; check the photo or ask the store before buying in bulk.
  - Cable: JST XH female to female, 4-pin, 30 cm, 3 A, Makers 8.00 EGP, https://makerselectronics.com/product/jst-xh-female-to-female-data-cable-3/ .
  - Everything that plugs into a port (sensor housings, breakout boards, the Kit 4 power board) uses a matching JST XH 4-pin header. Side- or top-entry there: Not decided yet. Sensor ports supply 5 V. Corrected (2026-12-22): the sensor ports are run by the 5 V ATmega, so no level shifting is needed on them; level shifting is only on the I²C ports (D-020).
  - Level shifting (2026-12-23): one 4-channel I²C level converter module from FUT (45.00 EGP) between the 3.3 V ESP32 and the 5 V side. Its 4 channels carry I²C SDA, I²C SCL, the "new event" line (Nano D8 to ESP32 35) and the Nano reset (ESP32 32). The Nano and the 2 I²C ports are on the 5 V side; the MPU6050 is on the 3.3 V side. Its pins come loose and are soldered by us (through-hole).
    - Rejected: RAM level converter, 30.00 (older type, only 2 two-way channels); TXS0108E (can be unreliable on I²C with cables); 2N7000 transistors (some don't switch fully from 3.3 V).
    - Verify on a sample: it has 4 two-way channels. The store text describes the older type, but the photo shows 4.
    - MAX7219 light matrix (2026-12-23): it connects through the sensor ports, not the wide port, because it needs a signal of at least 3.5 V and the sensor ports already work at 5 V. The hub needs no extra part. It uses 3 signals, so it takes two sensor ports through both breakouts (D-020). Not decided yet: how it is controlled and used; discussed when Kit 3 starts.
- Each sensor module sits in our own clip-on housing (3D printed or laser cut) with a JST XH 4-pin socket built in (was Grove, changed 2026-12-23). Kids can open it in later bands to see the real module.
Hub port layout LOCKED (2026-12-22):
1. 5 sensor ports (JST XH 4-pin, 5 V; was Grove), on the ATmega:
   - Ports 1–4: signal 1 is analog or digital; signal 2 is digital with PWM. Ports 1 and 2 can also count fast pulses on signal 2 (hardware interrupts, for the Kit 3 speed sensors).
   - Port 5: digital only (no analog), using the ATmega's spare pins.
   - The ATmega firmware offers software PWM on any port pin, for LEDs.
2. 2 I²C ports (JST XH 4-pin; was Grove) on the shared I²C bus, for Kit 3 and 4 I²C devices and the Uno link.
3. 1 wide expansion port (keyed 10-pin, 3.3 V and 5 V) on the ESP32's SPI bus, for the touch screen and the RC522 (the MAX7219 moved to the sensor ports, 2026-12-23).
   - Pin order (2026-12-23): 1 = 3.3 V, 2 = 5 V, 3 = ground, 4 = ground, 5 = SCK, 6 = MOSI, 7 = MISO, 8 = CS, 9 = DC, 10 = CS2. Every Kit 4 cable and adapter follows it. 3.3 V and 5 V sit side by side, so each cable is checked with a multimeter before use.
4. 2 servo sockets (standard 3-pin, in a keyed holder), on the ATmega.
5. 2 motor sockets (JST-XH 2-pin) from the MX1508. The MX1508 and the buzzer are on the ESP32.
6. USB-C (code upload; battery charging is external, see D-009) and the microSD slot, on the ESP32.
- ~~The ATmega328P is the DIP version in a socket, so it can be swapped if a wiring mistake damages it.~~ Superseded 2026-12-23.
- Helper board (2026-12-23): an Arduino Nano (ATmega328P, surface-mount 32-pin package, 5 V, 16 MHz) replaces the DIP chip. It plugs into header sockets on the carrier, so it can still be swapped if a wiring mistake damages it. Reason: the 32-pin chip has two extra analog-only pins, A6 and A7, used for the per-cell battery reading (D-009), so no sensor port loses its analog input. The Nano has the 16 MHz crystal on board.
  - Nano listing (2026-12-23): ElectroHub "Arduino Nano with CH340 Uploader – USB Type-C", 195.00 EGP, https://electrohub-eg.com/product/arduino-nano-with-ch340-uploader-usb-type-c/ . The page does not name the chip: confirm it is an ATmega328P (with A6 and A7) before buying in bulk.
  - Nano USB port (2026-12-23): the case covers it, and it gets no diode, so the Nano keeps a full 5 V and its sensor readings stay accurate. Normal updates come from the ESP32 by ISP. To use the port, first take the Nano out of its socket, so its USB power never reaches the hub's 5 V line.
  - Update wiring (2026-12-23): two resistors on the Nano's answer wire (D12, MISO) lower its 5 V to about 3.3 V before it reaches the ESP32 (pin 16), which is not safe at 5 V. The level converter's 4 channels are all used. The other update wires (MOSI, SCK) each have one 330 Ω resistor between the ESP32 and the Nano (2026-12-23; was a straight connection). They limit the current if a new Nano's test program sends 5 V on these wires. They also weaken the signal slightly, and 3.3 V is just enough for the Nano to read, so the update test below matters. The resistor values come from the schematic.
    - Rejected: a second level converter module (45.00 EGP; costs more and takes more space).
    - Verify by testing: the ESP32 updates the Nano reliably, and the voltage on ESP32 pin 16 stays at or below 3.3 V.
  - Board setting (owner, 2026-12-24): the normal "Arduino Nano" (`arduino:avr:nano`), with no bootloader, because the hub updates the Nano itself. To load code through the Nano's own USB port, the bootloader must be put back first.
  - HC-SR04 cable (owner, 2026-12-24): trigger on signal 1 (A), echo on signal 2 (B).
- Port identification: colour-coded sockets (e.g. sensor ports blue, I²C ports yellow) with matching colour dots on device housings; icon labels on the case (numbers 1–5, a chain icon for I²C); a wrong-port warning on the hub screen when an expected device is missing or the wrong kind of device is plugged in.
- In code, learners choose the port number (e.g. "distance on port 2"); simple sensors have no ID chip for auto-detection.
- Port rules: ports 1–4 take every sensor module; the speed sensors need port 1 or 2; port 5 has no analog.
Dupont and breadboard wiring are covered by Kit 2 (D-019).

## D-007: Actuators
Status: LOCKED (2026-12-22). The actuators for each kit are listed in D-018 to D-021.
Options: SG90/MG90S servos (cheap, no feedback), N20 or TT gear motors with encoders (EV3-like precision), continuous-rotation servos, or smart servos (serial bus).
Core drive (locked with D-018) = 2 TT gear motors without encoders, driven by an MX1508 dual H-bridge. Turns and straight driving are corrected with the MPU6050 gyro; distance is time-based.

## D-008: Sensor set
Status: LOCKED (2026-12-22). The sensors for each kit are listed in D-018 to D-021.
Candidates: ultrasonic, IR line follower, colour, touch or button, IMU or gyro, light (LDR), sound, temperature and humidity, potentiometer.

## D-009: Power system
Status: LOCKED (2026-12-22): 2 × 18650, charged outside the hub. This supersedes the earlier in-hub charger lock below. The charger model will be chosen by the project owner.
Update (2026-12-22): the owner kept 2 × 18650 cells (2S) but chose external charging. The cells are removed and charged in a separate charger, so the in-hub 2S charger module is dropped. Because each cell is charged on its own, a balancing BMS is not needed; protection must still cover over-discharge, short circuit and reverse insertion.
Locked (2026-12-22):
- Battery door: a coin-screw door, opened by an adult (coin or the kit screwdriver).
- ~~Protected 18650 cells only (built-in protection circuit for short circuit and over-discharge). The holder must fit their extra 2–3 mm length.~~ Superseded 2026-12-23: no Egyptian store sells loose protected cells.
- Cells and protection (2026-12-23): ordinary (unprotected) 18650 cells, with the protection built into the hub board. Each cell is watched on its own, covering over-discharge and short circuit, as inside a protected cell. (The 1-cell chip and MOSFET options, DW01A, FM5088A, HY2111-GB and 8205A, were dropped on 2026-12-23 because they are surface-mount, D-027.) The holder must give a connection to the point between the two cells. Protection part (2026-12-23): one ready-made 2-cell protection module, Makers Electronics "Lithium Battery Charger Protection Module (BMS) 2S 8A 7.4V With Nickel Strip", 30.00 EGP (https://makerselectronics.com/product/lithium-bat-bms-2s-8a-nickel-strip/). It covers overcharge, over-discharge, short circuit and overcurrent, rated 8 A, board 47 × 8 × 2 mm. Wiring: B− to the battery negative, BM to the point between the two cells, B+ to the battery positive, P+ and P− to the hub. Its over-discharge voltage is not stated on the store page, so it is checked on the bench.
    - Confirmed again by the owner (2026-12-23) after comparing sizes. Rejected: ElectroHub 2S 5 A (40.00, 57 × 8 mm, almost no spare current), ElectroHub 2S 8 A (45.00, looks like the same board), RAM 2S 10 A (65.00, 46.7 × 23 mm).
    - The three metal strips are B−, BM and B+; they are cut short or removed, and the holder wires are soldered there. P+ and P− are two solder pads, for the hub.
    - Open issue: many 2-cell protection boards give no output after the cells are connected, until a charger wakes them, and the hub has no charger. The page doesn't say how this board behaves. How this is checked, and what to do if it locks: Not decided yet.
  - Holder (2026-12-23, changed the same day): two 1-cell holders, so the connection between the two cells comes from their own wires (was: one 2-cell holder). Kept for now (2026-12-23); it may change when the 3D case is designed. Listing (2026-12-23): Makers "18650 Battery Holder 1-Slot", 8.00 EGP each, 75 × 21 × 18 mm, 15 cm wires (https://makerselectronics.com/product/18650-battery-holder-1-slot/).
    - Rejected: RAM (8.00, no size given) and ElectroHub (10.00).
    - From its photos, this holder does not stop a cell going in backwards. Proposed, Not decided yet: a 3D-printed ring in front of the + contact, which works only with button-top cells (raised + tip).
    - The page doesn't say how much current the wires can carry. Proposed, Not decided yet: test it on a sample with the motors and servos running.
  - Cell model (2026-12-23): chosen by the owner later, before kit assembly.
  - Per-cell reading (2026-12-23): the firmware reads each cell's voltage separately, through the ATmega328P (it reads the point between the cells and the total), so the warning and the shutdown act on the weakest cell. The protection circuit stays as the last backstop. Pins (2026-12-23): A6 and A7 of the Arduino Nano (D-006). The ESP32's pin 34 is not used for the battery (2026-12-23): only the two Nano pins read it, so the ESP32 can't see the battery level while the Nano isn't answering.
  - Consequence: a cell outside the hub has no protection of its own, so the storage case and the battery safety card carry that job.
- An external 2-slot USB Li-ion charger, with separate charging per slot, is included in the Core kit. The owner chooses the model when making the contract with the kit provider (owner, 2026-12-24).
- No USB desk power: the hub always runs from its battery. USB-C is for code upload only. Design note: the dev board's USB 5 V must not back-feed the carrier's 5 V rail (isolate with a diode or switch).
  - USB back-feed part (2026-12-23): one 1N5817 Schottky diode (1 A, through-hole; RAM, 1.00 EGP) between the hub's 5 V logic line and the ESP32 board's 5 V pin.
    - Rejected: 1N5819 (loses slightly more voltage) and SR360 (3 A, bigger; kept as the backup if the ESP32 board needs more current).
    - Verify by testing: the ESP32 board's current stays well below 1 A, and its voltage stays steady with Wi-Fi on.
  - Hub switched off while USB is connected (2026-12-23): USB then powers only the ESP32, so the hub detects it and warns the user.
    - Detection: ESP32 pin 34 (ESP32-S3 pin 6 since 2026-12-24, D-004) watches the hub's 5 V logic line, on the hub side of the 1N5817, through two 100 kΩ resistors (5 V reads as about 2.5 V). 5 V present means the hub is on; no 5 V means the ESP32 runs from USB only.
    - Firmware, while the hub is off: keep the ESP32's wires to the Nano off, send no motor or buzzer signals, and refuse Nano updates. Code upload to the ESP32 over USB still works.
    - App warning: "Your hub is switched off. Turn it on to use motors, servos and sensors."
    - Round screen: a "switch me on" picture. Both warnings disappear when the hub is turned on.
    - Limit: firmware can't stop all the leakage into the Nano. The level converter's own resistors leak a little (estimated under 1 mA). The screen and microSD card share the SCK and MOSI wires with the Nano, so while they are in use up to about 8 mA per wire can pass through the 330 Ω resistors (estimate). So the picture is drawn once and then left still, and the card is used as little as possible while the hub is off.
    - Verify by testing: with USB connected and the hub off, measure the leakage and the voltage on the 5 V line, and check that the power-check pin (ESP32-S3 pin 6 since 2026-12-24) still tells on from off. The switching voltage used in the firmware comes from this test.
- Battery safety extras: a plastic storage case for spare cells and a battery safety card for parents.
- Built-in safety parts: reverse-battery protection, a resettable fuse, a main on/off switch, a low-battery warning on screen and automatic shutdown before the cells are too empty.
  - Reverse-battery part (2026-12-23): one SUP75P05-08 P-channel MOSFET (55 V, 75 A, through-hole; Makers, 30.00 EGP, https://makerselectronics.com/product/sup75p05-08-p-ch-mosfet-transistor-55v-75a/), between the protection module's output and the rest of the hub. It also needs one resistor, whose value comes from the schematic.
    - Rejected: NCE60P50 (Makers, 30.00) and IRF4905 (RAM, 35.00), which lose more voltage; MBR20100CT diode (Makers, 35.00), which wastes battery power as heat.
    - Limit: it protects the hub's electronics, not the protection module or the wires that read each cell. So the battery holders must physically stop a cell going in backwards. How they do it: Not decided yet (see the holder above).
    - Verify by testing: one cell reversed, then both cells reversed, using a current-limited supply instead of real batteries.
  - Fuse (2026-12-23): one RUEF500 resettable fuse (30 V, carries 5 A, cuts off at 10 A, through-hole; Makers, 7.50 EGP, https://makerselectronics.com/product/ruef500-ptc-resettable-fuse-30v-5a/). The worst-case battery current is estimated at 4–5 A, to be measured.
    - Rejected: RUEF185 (1.85 A, too small), RUEF400 (4 A) and RUEF600 (6 A).
  - On/off switch (2026-12-23): one red 3-pin rocker switch, 6 A at 250 V AC, 17 × 11.6 mm (Makers, 3.75 EGP, https://makerselectronics.com/product/rocker-switch-spdt-2-position-on-off/), recessed in the case wall (D-022).
    - Rejected: KCD1-11 rocker (3 A at 250 V AC, less margin) and the 3-pin slide switch (no current rating given).
  - Verify by testing: run the hub at full load for a while and measure the battery current; the fuse must not cut off and the switch must stay cool.
- Low-battery behaviour (2026-12-22): firmware only, with no hardware cut-off circuit. At 6.8 V (about 3.4 V per cell) the hub shows a warning; at 6.4 V (about 3.2 V per cell) the firmware stops the motors and servos, saves open files and puts the hub into deep sleep. The protection circuit on the hub board is the last backstop (was: the protected cells' own circuit; changed 2026-12-23). Both limits act on the weakest cell, and the hub beeps until it is switched off (2026-12-24, D-028). Final values are confirmed by bench testing.
- Voltage supplies:
  - 5 V power line (about 5 A buck regulator) for servos. (Changed 2026-12-22: the Kit 4 pump, fan and LED ring now use a separate Kit 4 power supply, see D-021.)
    - Part (2026-12-23): a second MINI560 module, fixed 5 V, up to 5 A (RAM, 55.00 EGP, https://www.ram-e-shop.com/shop/dc-dc-110-5v-dc-dc-5v-5a-step-down-voltage-converter-5a-mini560-5v-20vdc-to-fixed-output-5v-5a-sku-dc110-9206), only for the servos. The hub has two MINI560 modules: one for the servos, one for the logic line.
    - Rejected: XL4015 (RAM, 95.00) and XL4016 (Makers, 145.00) modules. Their chips are rated for 8 V input or more, above most of our battery range, and we would have to set the output on every board.
    - Risk, for both MINI560 modules: RAM says 5 V minimum input, but other sellers say about 6.7–7 V, and the hub shuts down at 6.4 V.
    - Verify by testing: a steady 5 V at 3 A with 6.4 V input, and the module's heat. If it fails, raise the shutdown voltage or choose another module (the owner decides).
  - A separate, small 5 V logic line for the ESP32, ATmega and sensors, so motor and servo surges can't reset the brain.
    - Part (2026-12-23): the MINI560 module from RAM, fixed 5 V, up to 5 A, 30 × 18 mm (55.00 EGP). A fixed output means nobody can set the wrong voltage.
    - Rejected: RAM mini 3 A module, 40.00 (output set by us on every board); LM2596 module and LM2596T-5.0 chip (weak when the battery is low; the chip also needs a coil, a diode and capacitors).
    - Verify by testing: a steady 5 V at 6.4 V input with Wi-Fi, the screen and the sensors running, and the total current (estimated at about 1 A).
  - 3.3 V from the ESP32 board's own regulator for the screen, microSD, MPU6050, RC522 and touch screen.
  - The MX1508 runs from the battery, with motor speed limited in software so the TT motors average no more than about 6 V.
Earlier, superseded:
Decision (locked part): 2 × 18650 Li-ion cells in series (2S, 8.4 V full), charged by a 2S 8.4 V USB-C charger module (5 V USB-C input, about 1.1 A charge current, CC/CV, overcharge, overcurrent and short-circuit protection). Source: ram-e-shop.com, KIT.LI.2S.CHARGER, 50 EGP. The page showed "Not available for sale" on 2026-12-22.
Open safety and design points (child safety is a hard requirement):
- The page does not state over-discharge protection, cell balancing or use-while-charging, so we may need a separate 2S BMS (protection board with balancing).
- Voltage rails: 8.4 V suits the MX1508 (about 10 V max) but is above the TT motors' 3–6 V rating, so limit motor PWM or add a regulator. The servos and the ESP32 need a 5 V buck converter able to supply the servos' peak current.
- Battery holder, power switch and fuse; how the cells are protected inside the brick.
- Battery level reading (an analog pin through a voltage divider).
- Kit 3 requirement: about 2–3 A peak at 5 V for 6 servos through the PCA9685 (see D-020).
- Kit 4 requirement: SUPERSEDED (2026-12-22): the pump, fan and 16-LED ring use a separate Kit 4 power supply, not the hub (see D-021).

## D-010: Kit tiers and bill of materials
Status: DISCUSSING
Context: Depends on D-003 to D-009 and D-017. Kit contents are locked in D-018 to D-021 and D-023. Prices and the bill of materials will be prepared by the project owner (2026-12-22).
Draft proposal (not locked; to be reviewed kit by kit):
- Kit 1, Core starter (Band 1, required by everyone): see D-018.
- Kit 2, Circuits expansion (Band 2): a breadboard and a breakout adapter from the keyed port to breadboard pins; LEDs, resistors, capacitors, buttons, potentiometer, LDR, buzzer and jumper wires; sound and temperature sensors.
- Kit 3, Motion and Maker expansion (Band 3): 4 or more servos for an Otto-style walker, a gear set, extra structure, transistors, diodes, a discrete motor driver, more sensors.
- Kit 4, IoT expansion (Band 4): an OLED display, environment sensors, a low-voltage relay, possibly a camera module; projects use the web creator and phone control.
Decision: _pending_

## D-011: Programming environments
Status: LOCKED (2026-12-22). Engine: Blockly; tools in D-014.
Decision (locked part):
- One block editor with two modes: Picture mode (large icon blocks, ScratchJr style, almost no text) for ages 6–7, and Block mode (Scratch-style text and icon blocks) for ages 8+. The same robots and lessons work in both. Later bands add a code view showing the generated Arduino C++.
- Two ways to run code: Live mode (the hub firmware runs blocks instantly over USB, Bluetooth or Wi-Fi; the default for Kit 1) and Upload mode (blocks generate Arduino C++, which is compiled and saved on the robot).
Engine locked: Blockly (see D-014, 2026-12-22).
Text editor for Band 3 locked in D-020 (our editor plus the Arduino IDE; two-layer hub library).
MicroPython: later, as an optional extra (D-021).
Upload: arduino-cli bundled in the desktop app (D-014, stack 5).

## D-012: Circuit and board simulator
Status: LOCKED (2026-12-22). Option C (hybrid): our own visual editor on top of open-source engines. Engines are listed in D-014, stack 7.

## D-013: ESP32 web/app creator
Status: LOCKED (2026-12-22)
Context: An App Inventor-style tool where kids design a web page that the ESP32 serves, to control or monitor the robot.
Decision (locked part): The web creator is available in every kit and band as an optional activity, not only in Band 4. It scales by age: for example, simple drag-and-drop remote-control buttons for Band 1, up to full custom pages with sensor data for Band 4.
Consequences: The Core hub's Wi-Fi must be usable from Band 1, with very simple setup for young kids (a unique hub network name and password, shown as a QR code on the hub screen; see D-021). Every kit's courses can include optional web creator lessons.
How it works: our own builder (D-014, stack 8, 2026-12-22).

## D-014: Software platform and tech stack
Status: LOCKED (2026-12-22). The full tech stack, decided up front for all four kits.
Approach (2026-12-22): the app type (website, desktop or both) is not chosen up front. First, list every feature with candidate tools and libraries and where each can run, then decide what goes in a desktop app and what goes on a website. Inventory: research/05-software-features-and-tools.md.
Locked (2026-12-22):
- Desktop app: has every feature. It is self-contained: every tool and program it needs (compilers and board cores, upload tools, MQTT broker, simulator engines, fonts and so on) ships inside the app. It must never depend on tools installed on the user's machine.
- Website: mainly for marketing the project, demos and lessons. It does not need every app feature; which demos it offers is decided later.
- Stack 1, desktop shell: Electron (MIT). Bundles its own Chromium, so Web Serial and Web Bluetooth behave the same on Windows, macOS and Linux; Node.js runs the bundled compiler, mDNS discovery and the MQTT broker. Proven by Arduino IDE 2, VS Code and Scratch Desktop. Web parts can be reused on the website.
- Stack 2, language and UI: TypeScript, React and Vite for the desktop app.
- Website: Next.js (React), exported as a static site (no server rendering). Nextra SUPERSEDED by D-025 (2026-12-22): plain Next.js, with our own lesson viewer for protected lessons. Lessons are written once in MDX. Browser-only components (block editor, simulator, code editor) load client-side only.
- Teacher access (2026-12-22): the site stays static. Login and protected lessons use Supabase (Apache-2.0, hosted free tier; limits to verify):
  - Supabase Auth with email login links; emails sent through Resend (custom SMTP, as on the company site).
  - A teachers table with an approved column; the Mihawk team approves teachers with a switch in the Supabase dashboard (no admin page at first).
  - Lessons are built from MDX and stored in a private Supabase Storage bucket; access rules allow only approved teachers. No Vercel server functions.
  - Search: a small index downloaded after login and searched in the browser with MiniSearch (MIT), replacing Pagefind (its files would be public).
  - Free projects pause after about a week without activity (verify): upgrade or add a keep-alive before launch.
  - Firebase was rejected (closed source, lock-in, Cloud Storage needs the pay-as-you-go plan, verify).
- Lessons repository (SUPERSEDED by D-025, 2026-12-22: lessons now live in a git-ignored courses/ folder in this repository): the lessons live in a separate private repository. The software and hardware stay open source in the public monorepo; the website build pulls the lessons in and uploads them to the private bucket.
- Website hosting (2026-12-22): a sub-page of the company site via Vercel Multi-Zones, at mihawksolutions.com/en/lab (later /ar/lab). The Lab site is its own Vercel project from apps/website and deploys independently of the company site (github.com/mihawk-solutions/website, Next.js 16, React 19, next-intl en/ar, Tailwind 4).
  - Company site changes needed before launch (the owner will make them; nothing is changed now): (1) a beforeFiles rewrite in next.config.ts sending /:locale/lab/... to the Lab project, so the [locale]/[...rest] catch-all doesn't capture it; (2) exclude the Lab's asset paths (/lab/_next/...) from the next-intl proxy.ts matcher.
  - Lab site matches the company site: next-intl (instead of i18next), the same Next.js and React versions, and the company's Tailwind design tokens. Until Arabic exists, /ar/lab redirects to /en/lab.
- Repository: a pnpm workspaces + Turborepo monorepo: apps/desktop, apps/website, packages/ui, packages/blocks, packages/simulator, packages/i18n. Lessons are in a separate private repository (2026-12-22). Shared packages are plain TypeScript libraries usable by both Vite and Next.js.
- Stack 3, block editor engine: Blockly (Apache-2.0). Block mode uses the Scratch-like Zelos renderer; Picture mode uses our own horizontal, large-icon renderer. One set of block definitions generates C++ (upload), live-mode commands and later web creator logic. scratch-blocks and the full Scratch 3 app were rejected (scratch-blocks lags and has no generators; Scratch 3 is heavy and its cat, sounds and name are protected).
- Stack 4, code editor: CodeMirror 6 (MIT), for Kit 2's read-only code view, Kit 3's C++, Kit 4's HTML, CSS and JS, and website demos. C++ autocomplete and diagnostics from clangd (Apache-2.0 with LLVM exception), bundled in the desktop app and connected over the Language Server Protocol. Monaco was rejected (heavy for the website, weak RTL, hard to simplify for kids).
- Stack 5, compiler and upload: arduino-cli (GPL-3.0, shipped as a separate bundled program with its source offered), pre-installed with the arduino-esp32 and ArduinoCore-avr board files, esptool (ESP32) and avrdude (Uno and ATmega), and all our libraries. Hub core files ship pre-compiled so the first upload compiles in seconds (verify by testing). Matches the Arduino IDE for the Kit 3 handoff. PlatformIO and custom build scripts were rejected.
- Stack 6, live mode: remote-control (tethered) live mode. Blocks run in the app on JS-Interpreter (Apache-2.0), which allows block highlighting, pause and step; each action is sent as a command to the hub over USB, Bluetooth LE or Wi-Fi. The hub stops the motors if the link drops. The same engine drives a virtual hub in the simulator (Kit 2+). Untethered, fast robots (e.g. sumo, line race) use Upload mode. An on-hub bytecode engine was rejected.
  - Hub library "system services" run in the background (FreeRTOS tasks) in every program, including uploaded ones: face, battery and wrong-port warnings, Wi-Fi network and QR code, and the live-mode command listener. Switching back to live mode needs no re-flashing.
- Stack 7, simulator engines:
  1. Electricity: ngspice (BSD-3-Clause) compiled to WebAssembly, made interactive for knobs and switches. Handles LEDs, capacitors, diodes, transistors, MOSFETs and the safe-mistake detection. CircuitJS1 was rejected (GPL-2.0 would bind our code).
  2. Uno and ATmega: avr8js (MIT), running the learner's real compiled code with step-by-step debugging (GDB stub, source mapping). It also runs the hub's real ATmega helper firmware inside the virtual hub.
  3. Hub (ESP32) code: a virtual hub that compiles the learner's hub code for the host computer against a simulated version of our hub library and the Arduino API (based on tools like EpoxyDuino, MIT, verify). QEMU-ESP32 was rejected (heavy, GPL, missing screen, Wi-Fi and Bluetooth). Step debugging is on the Uno engine. Target (2026-12-22): desktop app only. The learner's code is compiled for the computer by the bundled compiler; website demos show only the electricity simulator, not hub code.
  4. Parts and graphics: @wokwi/elements (MIT) for animated parts; Fritzing part artwork (CC-BY-SA 3.0, credit required); KiCad symbols for the schematic view; our own simulated network for Kit 4 (several virtual hubs, MQTT, ESP-NOW); Three.js (MIT) for the 3D preview.
- Stack 8, web creator: our own drag-and-drop builder in React with dnd-kit (MIT) on a phone-shaped canvas, with our own widgets and Blockly for page logic. It exports clean HTML, CSS and JS plus a tiny runtime script that connects widgets to the hub (WebSockets); that output is what Kit 4 learners see and edit in the code view. Pages are compressed and stored on the hub's flash or microSD. The same editor powers the screen designer, exporting LVGL code for the round screen and touch screen. GrapesJS and MIT App Inventor were rejected.
- Stack 9, hub firmware:
  - Base: the Arduino framework for ESP32 (arduino-esp32 on ESP-IDF), with ESP-IDF APIs for ESP-NOW, OTA and FreeRTOS tasks.
  - Graphics: LovyanGFX (screen and touch driver, FreeBSD, verify) plus LVGL (MIT) for UI, animations and the screen designer's output; LVGL draws in partial buffers (no PSRAM).
  - Networking and storage: ESP-IDF HTTP server with WebSockets, ESP-IDF esp-mqtt client, PicoMQTT broker (verify licence), NimBLE-Arduino, ESP-IDF mDNS and OTA, LittleFS on flash, FAT32 on the microSD card.
  - ATmega helper: Arduino AVR firmware with our own versioned I²C "port protocol"; the ESP32 reprograms it by ISP over the shared SPI wires plus one reset pin.
  - Storage layout: web pages, faces, images, sounds and data live on the microSD card (FAT32), which also solves the 4 MB flash risk.
  - Program slots (like LEGO): each slot is a folder on the card, /slots/NN-name/ holding program.bin, info.json, web/, faces/, sounds/ and data/. A protected /system folder holds settings and default faces.
  - Launcher: a small permanent program in flash. It shows the slots on the round screen (left and right to scroll, OK to choose), copies the chosen slot's program into the app partition and restarts into it (about 5–15 s, verify). Holding OK returns to the Launcher; the same slot starts instantly if it is already loaded. The Launcher also runs live mode. Without a card, only the Launcher and live mode work ("Insert card").
  - Safe saving: write a new copy, then replace; warn before low-battery shutdown.
  - Early test: build a test firmware early to confirm the Launcher and slot programs fit in flash.
- File tree in the app (over USB or Wi-Fi): view, delete, upload, download and rename files and slots; format the card as FAT32. /system is protected.
- Stack 10, localization, project files and lessons:
  - Translation: use-intl (MIT, the core of next-intl) in the app, sharing translation files with the website; Blockly's message files connected to ours; the hub's screen messages come from a language file on the card (/system/lang/en.json), so a new language needs no firmware change. Icons wherever possible.
  - Project file: one .mihawkLab file per project (a zip; the ending was .mihawk until 2026-12-24) holding project.json (name, kit, mode, board, format version), blocks (Blockly JSON) and/or C++ code, web pages and screen designs (designer files plus generated HTML), images and sounds, the simulator circuit and snapshots. Its layout matches the card's slot folders, so "Send to hub" writes it straight into a slot. Saved locally in the user's Documents folder. The format version lets later apps open older projects.
  - Lessons: written once in MDX in the private lessons repository; shown on the website (behind teacher login) with Nextra. Screenshots are captured automatically with Playwright (MIT, which also drives Electron and is already used by the company site), so they can be regenerated after UI changes or for new languages. PDFs via Paged.js if needed. Delivery is locked in D-015: the website behind teacher login (corrected 2026-12-22).
Consequences:
- Expect a large installer (the ESP32 and AVR toolchains alone are hundreds of MB) that works fully offline.
- Every bundled tool's licence must allow redistribution inside our app, e.g. GPL tools need their source offered (licence register, D-002).

## D-015: Course structure and format
Status: LOCKED (2026-12-22)
Points: who teaches and where; lesson length and format; the parts of every lesson; teacher materials; assessment, badges and certificates; challenges and competitions; delivery (printed, in-app, video); languages (D-016).
Locked (2026-12-22):
- First target: classroom, teacher-led (schools and robotics centres). Lessons are written for a teacher leading a group.
- How kits are shared among students is left to the teacher; the courses don't prescribe it.
- Every lesson follows the same structure.
  - Student part, 10 parts: (1) Goal; (2) Story (a real-life hook); (3) What you need; (4) Build; (5) Connect (ports by colour and number); (6) Code (built up step by step); (7) Test and fix; (8) Understand (the idea behind it); (9) Challenges at 3 levels (easy, medium, hard); (10) Think and tidy up.
  - Teacher part: learning objectives, preparation, common mistakes and how to help, answers, support for different levels.
- No mascot character.
- Kit-level teacher materials: only a curriculum map per kit (which skills each project teaches). Not included: teacher handbook, lesson slides, printable worksheets, setup and inventory guide, teacher training videos, matching to official school standards.
- Assessment: (1) the 3 challenge levels in each lesson show how far a student got; (3) a simple rubric for each kit's final project (does it work, creativity, code clarity, presentation); (5) a printable kit certificate, filled in by hand by the teacher. Not included: short checks, badges.
- Competitions: our own formats, each with a one-page rules sheet, arena and track files, and a scoring method (using the final project rubric where it fits). Kit 1: robot sumo, line race. Kit 2: smart add-on show. Kit 3: walker race, sorting speed, mini factory. Kit 4: smart home showcase.
  - Official competitions (e.g. World Robot Olympiad, RoboCup Junior): later, after checking each competition's hardware rules.
- Lesson delivery (2026-12-22): on the Lab website only, behind a teacher authentication system, so only approved teachers can access the courses. Later: an option to download courses as PDF, generated with Paged.js. Not chosen: in-app lessons, printed booklets, videos.
  - How (2026-12-22): the site stays static; login and protected lessons use Supabase with Resend; lessons live in a private repository (see D-014). Teacher accounts follow the teacher-account exception in D-021.
- Session length and scheduling are left to the teacher. Lessons are organised by project and split into parts, so teachers can spread a project over as many sessions as they need.

## D-016: Course languages
Status: LOCKED (2026-12-22)
Decision:
- English first: all courses and software are written in English.
- Ready for other languages later, including right-to-left (RTL) languages such as Arabic. Arabic is not in version 1 (owner, 2026-12-24, D-029 point 25). Layouts, the block editor and lesson panels must support RTL from the start.
- A localization library is used across the software and lessons, so adding a language later means translation only (no code or layout changes).
Consequences:
- No hard-coded user-facing text: every string goes through the localization files.
- Code (C++, HTML, JavaScript) stays in English in every language; lesson layouts must handle mixed RTL text with LTR code.
- Fonts for future languages must have licences that allow our use (licence register, D-002).
- Hardware labels already use numbers, colours and icons, so the hardware is language-neutral.

## D-017: Kit architecture: common Core plus independent expansions
Status: LOCKED (2026-12-22)
Decision:
- Every learner starts with the same Core (starter) kit.
- Each later kit is an expansion that adds to the Core; it does not replace it.
- Nothing in the Core becomes useless in a later band: the same hub, cables and building parts carry through every band.
- Expansions are independent: each one needs only the Core, not the other expansions (e.g. Core plus Kit 3 is valid). Locked 2026-12-22.
- The hub is a standard ESP32 board on our open carrier board (see D-004). Locked 2026-12-22.
Consequences:
- The Core hub must already be capable enough for Band 4 (Wi-Fi, Arduino C++, web pages), while still being simple enough for Band 1.
- Courses for an expansion may only assume Core parts plus that expansion's own parts, plus the optional Circuit Basics Pack where stated (added 2026-12-22, see D-020).

## D-018: Kit 1 (Core starter) contents
Status: LOCKED (2026-12-22), except the items that wait for the brain decision.
Locked:
- Buttons on the hub: 3 (left, OK, right).
  - Parts (2026-12-23): OMRON through-hole tactile button, 12 × 12 × 7.3 mm, square top (Makers, 3.50 EGP each), with a snap-on round colour cap, 13 mm (Makers, 5.00 EGP for a pack of 5). The buttons solder onto the hub board.
  - Not decided yet: the cap colours.
  - Verify by testing: the caps stay on when children pull at them (a loose cap is a small part).
- Buzzer on the hub.
  - Type (2026-12-23): passive, because the melody blocks and the piano need different notes; an active buzzer makes only one fixed beep. Part: the Makers passive buzzer, 5 V, 12 mm, on a short wire with a plug (15.00 EGP). It plugs onto pins on the hub board and sits under the buzzer opening.
  - The ESP32 pin drives it through a transistor, not directly. The driver parts are chosen in the schematic.
  - Verify by testing: it plays clear notes and is loud enough through the case opening.
- Battery: 2 × 18650 (2S), charged outside the hub in a separate charger (see D-009; the in-hub charger was dropped on 2026-12-22).
- Servos: 2 × MG90S (metal gears).
- Sensors: HC-SR04 ultrasonic distance sensor (classic 5 V version) and a line sensor.
  - Line sensor (2026-12-23): one 1-channel TCRT5000 line sensor, replacing the 2-channel line follower (no Egyptian store sells a 2-channel module). The robot follows the edge of the line (edge following). It uses one signal of its sensor port. Listing (2026-12-23): Makers "TCRT5000 Tracking Line Follower Sensor", 30.00 EGP, https://makerselectronics.com/product/tcrt5000-ir-line-follower-sensor/ (digital output, LM393 comparator, multi-turn sensitivity knob, 3.3–5 V, board 3.2 × 1.4 cm). Later kits may add a 2- or 3-sensor line follower; which kit: Not decided yet.
  - Corrected (2026-12-22): the HC-SR04 connects directly to a 5 V sensor port on the ATmega, with no voltage divider or level shifter.
  - ~~Consequence: the 2-channel line follower needs 2 signals, so it fits one 2-signal sensor port.~~ (2-channel dropped 2026-12-23.) Corrected (2026-12-22): it connects directly to a 5 V sensor port on the ATmega, with no level shifting.
- No RGB LED module in Kit 1.
- Ports and cables: JST XH 4-pin sensor ports (was Grove-style, changed 2026-12-23), sensors in clip-on housings (see D-006).
- Building system: hybrid base chassis with a Technic-compatible grid, laser-cut and 3D-printed (see D-005).
- Robots for Kit 1 (10 builds, all on the same chassis):
  1. Hello Robot (hub only: faces, sounds, button games)
  2. Driver car (drive shapes with gyro turns)
  3. Obstacle avoider (ultrasonic)
  4. Line follower (one line sensor, edge following; was 2-channel, changed 2026-12-23)
  5. Robot pet (servo head, ultrasonic, MPU6050 pick-up and shake, face reactions)
  6. Radar scanner (servo sweeps the ultrasonic, radar on the screen)
  7. Gripper bot (2 servos: claw and lift)
  8. Dancing robot (servos, motors, buzzer and screen synced to music)
  9. Phone remote car (web creator mode)
  10. Final challenge: robot sumo or rescue
- Software: two-mode block editor (Picture and Block) with Live and Upload run modes (see D-011).
- Skills for Kit 1:
  - Coding: sequences, loops, events, conditions, simple variables, debugging, parallel actions.
  - Robotics: sense, think, act; motors and two-wheel steering; servo angles; distance, line and motion sensors; sensor calibration; gyro feedback.
  - Maths and science: cm and angles, shapes, speed, time and distance; how echoes and light reflection work.
  - Engineering: building on the grid, test and improve, grippers and levers.
  - Digital creativity: screen faces, phone controller design, buzzer melodies.
  - Life skills: teamwork, planning, battery and handling safety.
  - Includes a "what's inside" lesson: kids open a sensor housing to see the real module, as a teaser for the circuits kit.
- Tools: a small screwdriver for the line follower's sensitivity knob (added 2026-12-22).
- Memory card: an 8–16 GB microSD card, FAT32, in the Core kit, so every hub has program slots from Kit 1 (moved from Kit 4, 2026-12-22).
  - Sourcing (2026-12-23): the owner buys the cards later, in bulk, from a cheaper source; they may be small cards (1 or 2 GB). Nothing else in the plan changes. The cards are formatted FAT32, and the hub's files must fit on the card chosen.
- Wheels: 2 × 65 mm TT wheels with rubber tyres, plus a ball caster. Technic-compatible hub adapters published as printable files, not kit parts.
- No touch sensor in Kit 1: the hub buttons and the MPU6050's bump detection cover those lessons. A touch or limit switch may come in a later kit.
Also locked with Kit 1 (2026-12-22): 1.28″ round colour screen (GC9A01) in the face module (D-022), MPU6050 (GY-521), MX1508 motor driver, 2 TT motors without encoders, web creator remote-control mode.
Ports and connectors: locked in D-006 (2026-12-22).
Faces and melodies in the app (2026-12-22):
- Faces: for ages 6–8 (Kit 1), built-in faces only, with no face editor. The round screen can also show sensor readings and the battery level.
- Melodies: melody (note) blocks in the block editor, plus a small on-screen piano that records the notes you tap into a melody block.
Cables (2026-12-22): 2 × JST XH 4-pin cables (was Grove, changed 2026-12-23) (one per Kit 1 sensor, no spares). No USB-C cable in the kit: schools use their own, and the lessons say a data-capable USB-C cable is needed.

## D-019: Kit 2 (Circuits expansion) contents
Status: LOCKED (2026-12-22)
Context: Band 2 (ages 9–11). An independent expansion: it needs only the Core (D-017).
Locked (2026-12-22):
- Scope, in three stages: (1) electricity without code, on a breadboard with its own battery; (2) circuits controlled by the hub through a port-to-breadboard adapter, designed first in the simulator; (3) robot upgrades on a mini breadboard mounted on the chassis grid.
- Stage 1 power: a 9 V battery holder (snap clip with switch).
  - Risk: 9 V on the same breadboard as hub signals can damage a 3.3 V or 5 V brain. Lessons and the hardware must keep the 9 V supply away from hub pins (see the breadboard point).
  - LEDs at 9 V need larger resistors (about 470 Ω–1 kΩ) than at 3–5 V.
- Breadboards: 1 × 400-point (desk) and 1 × 170-point (mounts on the robot's chassis grid).
- Power on the breadboard: an MB102 power module fed by the 9 V battery holder, giving 5 V or 3.3 V per rail. This keeps raw 9 V off the breadboard and away from hub pins.
- Wires: a pre-cut solid-core jumper kit (about 140 pieces, colour-coded by length), plus about 20 male–male and 10 male–female Dupont jumpers.
- Connection to the hub: 2 × our own breakout boards per kit (Grove changed to JST XH, 2026-12-23). Each has a JST XH 4-pin socket, a labelled 4-pin breadboard header (5V, GND, S1, S2), series resistors on the signal lines and a resettable fuse on 5 V, so wiring mistakes can't damage the hub.
  - Corrected (2026-12-22): the ports are on the 5 V ATmega, so analog signals (0–5 V) are read directly, with no voltage divider or level shifter.
- Resistors: 220 Ω ×10, 330 Ω ×10, 1 kΩ ×10, 10 kΩ ×10, 100 kΩ ×5.
- Capacitors (all rated 25 V or more): 100 nF ceramic ×5, 10 µF electrolytic ×2, 100 µF electrolytic ×2, 1000 µF electrolytic ×1.
- Diodes: 2 × 1N4007.
- Inputs: 4 × 12 mm tactile push buttons with coloured caps, 2 × SPDT slide switches, 2 × 10 kΩ breadboard potentiometers with knobs, 2 × LDRs, 1 × ball tilt switch, 1 × reed switch with a small magnet. No joystick in Kit 2.
- Outputs: 21 × 5 mm LEDs (red 5, yellow 5, green 5, blue 3, white 3), 2 × 5 mm common-cathode RGB LEDs, 1 × passive buzzer, 1 × active buzzer, 1 × small 130-size DC motor with a fan blade.
  - Safety rule: the DC motor runs only from the MB102 or the battery (Stage 1), never from hub pins. Driving it from the hub needs a transistor (Kit 3).
  - The 7-segment display moves to Kit 3, with a 74HC595 shift register.
- Sensors: 1 × 10 kΩ NTC thermistor (bare), 1 × DHT11 module, 1 × sound sensor module (KY-038 type, digital and analog outputs), 1 × HC-SR501 PIR motion sensor.
  - Modules ship bare, with male–female Dupont jumpers. Clip-on housing files are published as printables for mounting on the robot in Stage 3.
- Measuring (option C): a basic digital multimeter (DT830B class) plus a "hub voltmeter" app that shows the voltage on a breakout pin on the hub screen (0–5 V, through the protected breakout).
  - Lesson rule: never measure household sockets.
- Other tools: a storage box with labelled compartments, a small screwdriver, and reference cards (resistor colour code, breadboard layout, LED and capacitor polarity).
- Projects (18, about one school term):
  - Stage 1, no code: 1 My first circuit (with multimeter); 2 Series and parallel lights; 3 Desk fan; 4 The fading light (1000 µF); 5 One-way street (diode); 6 Door and tilt alarm.
  - Stage 2, hub-controlled, simulated first: 7 Traffic light; 8 Reaction game; 9 Dimmer and hub voltmeter; 10 Automatic night lamp; 11 Colour mixer; 12 Mini piano; 13 Clap switch; 14 Weather station with a web creator page; 15 Burglar alarm with a phone alert page.
  - Stage 3, robot upgrades: 16 Automatic headlights; 17 Clap-controlled robot; 18 Final challenge, "My smart robot add-on".
- Software for Kit 2:
  - Block mode by default, with a read-only "Peek at the code" panel showing the generated Arduino C++ and highlighting the line for the selected block. Code editing starts in Kit 3. Live mode by default, upload to keep a program.
  - Simulator: breadboard view matching the real parts, an optional schematic view, a virtual hub and breakouts, interactive sensors (temperature and humidity sliders, wave-hand and clap buttons, a light knob), "safe mistakes" (a burnt LED without a resistor, short-circuit and reversed-capacitor warnings), and every Kit 2 part.
  - Web creator widgets: gauge, live value, chart over time, alert or notification.
- Skills for Kit 2:
  - Electricity and electronics: closed, open and short circuits; voltage, current, resistance and Ohm's law; series and parallel; polarity; capacitors storing energy; voltage dividers; switches as sensors; electricity into motion, light and sound.
  - Real tools: resistor colour code, neat breadboarding, multimeter use and safety, reading schematics.
  - Coding: digital I/O and pull-ups, analog input and PWM, variables, thresholds and maths, frequencies and notes, reading the generated C++.
  - Science: sensing light, temperature, humidity, sound and motion; comparing sensors; RGB colour mixing.
  - Engineering: simulate then build, debugging, designing and presenting an add-on.
  - Digital creativity: web creator dashboards and alert pages.
  - Safety: battery safety, never touch household mains, motor handling.
Second controller: none. Kit 2 stays hub-only (decided 2026-12-22; the Uno goes in Kit 3).

## D-020: Kit 3 (Motion and Maker expansion) contents
Status: LOCKED (2026-12-22), except the deferred mechanics point.
Context: Band 3 (ages 12–14). An independent expansion: it needs only the Core (D-017), so it cannot assume Kit 2's parts.
Locked (2026-12-22):
- Theme: from blocks to real code, and from simple robots to real mechanisms. Three parts run together: (1) text coding in Arduino C++; (2) mechanisms: servos, gears, levers and linkages, with an Otto-style walking robot, a robot arm and a sorting machine; (3) electronics for motion: transistors, motor drivers and shift registers, designed in the simulator.
- Basic circuit parts come from a separate "Circuit Basics Pack" add-on, not from inside Kit 3. Kit 2 owners skip it; Core + Kit 3 buyers add it. The same pack can serve Kit 4. Its contents are locked in D-023.
- Kit 3 lessons include a short "electronics basics" catch-up module for learners who skipped Kit 2.
- Text coding:
  - Editors: our own platform editor (plain-language errors for kids, Serial Monitor and Plotter, linked to blocks and the simulator), and the official Arduino IDE in the final lessons.
  - Path from blocks to code: (1) edit the code behind your blocks, one-way, with a warning; (2) pure code with a block-to-C++ reference card; (3) move a project into the Arduino IDE and install libraries.
  - Hub library in two layers: a friendly layer (e.g. robot.forward(30), face.show(HAPPY), sonar.distance()) and the raw Arduino layer (digitalWrite, analogRead, Servo). Lessons start friendly, then open it up.
    - Port names (owner, 2026-12-23): learners' code uses port names, never chip pin numbers, in both layers. The raw layer looks like normal Arduino code, for example `digitalWrite(PORT1_A, HIGH)`. The library knows which chip and pin each name means, so a pin change never changes the learner's code. The exact names are in D-028 (2026-12-24).
    - Exact timing on the sensor ports (such as `pulseIn`) is measured by the Nano, not the ESP32. Verify by testing on the sample boards before the PCB is ordered.
    - Support for more Arduino libraries on the sensor ports can be added later, through updates of our library and the Nano firmware (owner asked, 2026-12-23). Limit: the Nano's memory and pins.
  - Text code always runs by upload; live mode is for blocks only.
- Servos and the walking robot:
  - 4 × MG90S in Kit 3 (6 in total with the Core's 2): a walker with arms, or an arm with a gripper.
  - A PCA9685 16-channel I²C servo driver (no extra brain pins).
  - Walker base parts (hip brackets, legs, feet) for 3D printing and laser cutting; the hub mounts on top. Servo extension cables and spare horns included.
  - Power requirement (for D-009): about 2–3 A peak at 5 V for 6 servos, so a roughly 3 A 5 V regulator or a separate servo supply.
- Mechanics and structure: DEFERRED (2026-12-22). The owner will get advice from the 3D printing and mechanical team before this is decided. A ready-made multi-axis (DOF) robot arm chassis is one option. Check its servo type (MG90S-class vs MG996R-class) and how it mounts to the hub. Gears, axles, linkages and fasteners to be decided then.
- Electronics for motion: 5 × NPN transistors (2N2222 or BC547), 2 × logic-level MOSFETs (e.g. IRLZ44N; verify full switching at 3.3 V), 2 × 1N4007 diodes (flyback), 1 × L293D motor driver (DIP), 2 × 74HC595 shift registers.
  - No extra motor: experiments reuse a TT motor from the Core.
  - Breadboard, wires, resistors and breakout come from Kit 2 or the Circuit Basics Pack.
- Displays: 1 × 1-digit 7-segment (common cathode, driven by the 74HC595), 1 × TM1637 4-digit 7-segment module, 1 × 16×2 I²C character LCD (1602 + PCF8574), 1 × MAX7219 8×8 LED matrix module (SPI, 3 signals, uses both breakouts). No OLED.
- Sensors: 1 × TCS34725 I²C colour sensor, 2 × micro limit switches with lever, 2 × LM393 speed sensors with slotted encoder discs for the TT motors, 1 × KY-040 rotary encoder with push button, 1 × joystick module.
  - Corrected (2026-12-22): the joystick is wired to the Uno on the breadboard (project 5), so the hub needs no port with 2 analog signals. The speed sensors use the ATmega's pulse counting on sensor ports 1 and 2 (D-006).
- Tools: a storage box with labelled compartments, a precision screwdriver set (Phillips and flat), cable ties and velcro straps, reference cards (transistor, L293D and 74HC595 pinouts, I²C address list, block-to-C++ card). M3 fasteners wait for the deferred mechanics point.
  - The multimeter goes in the Circuit Basics Pack, not in Kit 3.
  - No soldering iron. Every module is ordered pre-soldered. Soldering may be an optional, supervised lesson using a school's or parent's equipment.
- Projects (18):
  - Part A, real code and displays: 1 Hello C++; 2 Electronic dice (7-segment, 74HC595); 3 Stopwatch and timer (TM1637); 4 I²C dashboard (LCD); 5 Pixel art and Snake (MAX7219, joystick).
  - Part B, electronics for motion: 6 Transistor motor switch; 7 NPN versus MOSFET; 8 Build your own motor driver (L293D); 9 Knob-controlled motor (KY-040, LCD).
  - Part C, motion and mechanisms: 10 Precise driving (speed sensors, gyro, P control); 11 Walking robot; 12 Walker with arms; 13 Homing machine (limit switches); 14 Robot arm control with a web creator slider page; 15 Record and replay arm; 16 Colour sorting machine; 17 Delivery robot; 18 Final challenge, "Mini factory".
  - Dependency: projects 14, 15, 16 and 18 depend on the deferred mechanics point (arm chassis, conveyor parts) and may change with it.
- Software for Kit 3 (all six groups required; implementation path and release order to be discussed later):
  1. Editor additions: code templates and autocomplete for the two-layer library, Serial Plotter, snapshots.
  2. Simulator parts: transistors, MOSFETs, L293D, 74HC595, 7-segment, TM1637, I²C LCD, MAX7219, animated servos, PCA9685, TT motors with speed sensors, and interactive TCS34725, KY-040, joystick and limit switches.
  3. Safe mistakes: missing flyback diode, motor wired to a hub pin, I²C address conflict, servo overload on the hub's 5 V.
  4. Step-by-step C++ debugging in the simulator, with a variable watch (corrected 2026-12-22: runs on the Uno engine, avr8js, with a GDB stub and source mapping, D-014 stack 7).
  5. 3D robot preview of the walker's gait and the arm's moves.
  6. Web creator widgets: slider, on-screen joystick, toggle switch, angle dial.
- Skills for Kit 3:
  - C++: setup and loop, functions, variables, types and arrays, millis() timing, libraries and objects, debugging (Serial Monitor, Plotter, step-by-step), moving to the Arduino IDE.
  - Electronics: transistors, MOSFETs and flyback diodes; H-bridges and PWM; shift registers; I²C; SPI displays; encoders and pulse counting; power budgets.
  - Control and robotics: closed-loop P control, servo calibration and gaits, homing, multi-axis motion and replay, colour sorting, sensor fusion for navigation.
  - Mechanics (details wait for the deferred mechanics point): gears, ratios, levers, linkages, grippers, stable structures.
  - Maths and science: angles and coordinates, speed, distance and wheel circumference, heat and efficiency.
  - Engineering: system design, teamwork, planning, presenting.
  - Digital creativity: web creator control panels, games and animations.
Arduino Uno LOCKED (2026-12-22): Kit 3 includes an Arduino Uno (or clone), programmed over a USB cable, for the breadboard projects and for combined projects with the hub. It goes inside Kit 3, not in the Circuit Basics Pack and not in Kit 2.
  - Project split (approved 2026-12-22): Uno on the breadboard for projects 1–9 and 13; hub for 10–12 and 17; Uno and hub together (UART or I²C over a hub port) for 14–16 and 18.
  - Lesson: the hub's plug-in helper board (Arduino Nano) uses the same ATmega328P as the Uno.
  - Link CLARIFIED (2026-12-22): I²C only. The Uno plugs into a yellow I²C port and acts as an I²C device, with the hub in charge. This replaces "UART or I²C" in the project split above.
  - The Uno connects to the hub through a yellow I²C port. Carrier requirement: level shifting on the I²C ports (5 V devices vs the 3.3 V ESP32).
  - Note (corrected 2026-12-22): every kit can upload code over a USB cable, through the main board's own USB-to-serial chip (since 2026-12-24 the CH343P on the ESP32-S3 board, D-004; not checked on a real board); live mode over Bluetooth or Wi-Fi is extra.

## D-021: Kit 4 (IoT expansion) contents
Status: LOCKED (2026-12-22)
Context: Band 4 (ages 15+). An independent expansion: it needs only the Core (D-017), plus the optional Circuit Basics Pack where stated.
Locked (2026-12-22):
- Theme: robots and devices that talk to each other, to phones and to the internet. Three parts: (1) connected devices (hub web pages, Bluetooth LE to phones, ESP-NOW robot-to-robot, MQTT); (2) data (logging, dashboards, alerts); (3) smart systems and automation (smart home model, plant watering, weather network).
- No AI in Kit 4 (no on-device machine learning, no image recognition).
- Principle, low voltage only: relays and pumps switch 5–12 V loads, never household mains. Mains topics are taught with safe models.
- Principle, local first: by default everything runs on the local network (the hub's own web server, a local message server). Cloud services are optional, never required, and never collect learners' personal data. (Narrowed on 2026-12-22 by the no-server decision below.)
- Connectivity (all 8): Wi-Fi hotspot (AP) mode; Wi-Fi station mode; web server on the hub (HTTP and WebSockets); Bluetooth LE (Chrome on Android; iPhone browsers fall back to Wi-Fi); ESP-NOW hub-to-hub; MQTT; web APIs (HTTP requests for public data); over-the-air (OTA) code updates (cable upload stays the default).
  - Where an OTA upload is written: DEFERRED (2026-12-22), to be decided before Kit 4 work starts. Options discussed: into a slot on the SD card (no extra flash), or a second program partition in flash (about 1.7 MB more flash). Note: the Kit 1 flash layout is set before this is decided; if the second-partition option is chosen later, hubs need a USB firmware update to change their flash layout.
  - One hub can act as the MQTT broker, so a classroom needs no laptop or Raspberry Pi. A laptop broker is also supported.
  - LoRa is out of scope.
- Data storage, in three places: on the hub (flash, small logs and settings), on a microSD card (long logs; slot and card decided in the displays and storage point), and on the learner's computer in our software (charts and analysis). None of these sends data to the internet.
- Data export: a "download as spreadsheet" button saves readings as a CSV file (opens in Excel, Google Sheets or LibreOffice) for charts and analysis lessons.
- No server (option A): the platform supports no cloud or online data storage, neither school-run servers nor online IoT services. Data stays on the hub, the memory card and the learner's computer. Still allowed: the local MQTT broker (a hub or a laptop on the same network) and reading public data from web APIs (e.g. a weather forecast), since neither stores learners' data elsewhere.
- Security defaults: every hub has a unique Wi-Fi name and password from the factory (e.g. "Mihawk-4F2A"), shown on the hub screen with a QR code to connect. This applies to the hub in every kit, starting with Kit 1.
- Security lessons: changing the default password and why; what a password protects; HTTP vs HTTPS; what others on the network can see; why devices need updates.
- Personal data rules (apply to the whole platform):
  1. The robot never collects personal data by default (no names, photos, voice, location or school names); only sensor readings.
  2. No accounts or sign-up for learners.
  3. A camera, if included, shows a live picture on the local network only; it records nothing unless the learner chooses, and sends nothing to the internet.
  4. One button wipes all saved data from the hub; projects can be deleted from the computer.
  5. The rules are published on one simple page for parents and teachers.
- Teacher-account exception (2026-12-22): the only data stored on a server is teacher accounts for lesson access (Supabase, D-014):
  1. Only name, email, school and approval status.
  2. Learners' data never touches the server; projects, logs and the camera stay local as above.
  3. A privacy page for teachers, following local data protection law (Egypt's Personal Data Protection Law; verify requirements).
  4. Teachers can delete their account and all its data.
- Programming languages: Arduino C++ as the main language; HTML, CSS and JavaScript for web pages through a code view in the web creator. MicroPython later, as an optional extra (needs separate hub firmware and a Python version of the hub library).
- Sensors (10): BME280 (temperature, humidity, pressure; I²C), BH1750 light sensor (lux; I²C), rain sensor, capacitive soil moisture sensor, water level sensor, HC-SR501 PIR, 2 × reed switches with magnets, RC522 RFID reader with 2 cards, INA219 current and power sensor (I²C), ENS160 air quality sensor (I²C). No MQ-series gas sensors (they run hot).
  - Carrier requirement (for D-004): the RC522 needs SPI (4–5 signals).
  - Using the touch screen and the RC522 at the same time (project 18): DEFERRED (2026-12-22), to be decided before Kit 4 work starts. Options discussed: a Y-adapter using the spare ESP32 pin (GPIO 2) as a third chip-select; one device at a time; an I²C RC522.
- Actuators and outputs: 1 × 2-channel 5 V relay module with optocouplers (switches 5–12 V loads only), 1 × mini submersible pump (3–6 V) with silicone tube, 1 × small 5 V fan, 1 × WS2812B RGB LED ring with 16 LEDs. Door and window movement reuses the Core's 2 MG90S servos (no solenoid locks).
  - Safety rule: electronics stay above and away from water, with a tray under the plant setup.
  - Power (changed 2026-12-22, supersedes "draw from the hub's 5 V supply"): the pump, fan, relay and LED ring use a separate Kit 4 power supply, not the hub. No hub port carries the 5 V power line, so the hub is unchanged.
    - A Kit 4 power board (our own, like the Kit 2 breakout): battery input, fuse, switch, 5 V outputs for the pump, fan, relay and LED ring, and a JST XH 4-pin socket (was Grove) that joins its ground to the hub's and passes the control signals from a sensor port.
    - The battery type is decided when Kit 4 work starts (options discussed: a 9 V battery holder with brightness-limited LED ring, a USB power bank, or a protected 18650). Kit 4 can't assume Kit 2's 9 V battery or MB102 (D-017, D-023).
- Displays and storage:
  - A microSD card slot built into the hub (carrier requirement for D-004; benefits every kit, e.g. sounds and faces in Kit 1). The card itself moved to the Core kit on 2026-12-22 (D-018), so Kit 4 no longer includes one.
    - Part (2026-12-23): the small 3.3 V microSD module from FUT (65.00 EGP), powered from the 3.3 V line (D-009). It has no regulator and no level shifter. Its 6-pin header comes loose and is soldered by us (through-hole).
    - Rejected: the larger 5 V modules (Makers 40.00, RAM 45.00, ElectroHub 60.00). The Makers and RAM pages ask for 4.5–5.5 V, and boards of this design are known to keep holding the shared MISO wire, which the Kit 4 touch screen and RC522 also need.
    - Verify by testing: the card and the screen work together on the shared SPI bus, and a child can reach the card through the case slot.
  - A DS3231 real-time clock module (I²C, coin-cell backup) so data logs have the correct time without internet.
  - A 2.8″ ILI9341 colour touch screen (SPI) for a smart home control panel.
- Camera: 1 × ESP32-CAM board (separate device with its own ESP32 and camera, streaming over Wi-Fi; uses no hub pins) with an ESP32-CAM-MB USB adapter for uploading code. No image recognition (no AI). The personal data rules apply: local live view only, nothing recorded unless the learner chooses, nothing sent to the internet.
- Tools and extras: a storage box; a smart home model house (walls, roof, hinged door and window), published for laser cutting and 3D printing and also included as pre-cut sheets in the kit; a plant watering set (small water tank and drip tray; the learner brings the plant); a micro-USB cable for the ESP32-CAM-MB adapter (verify connector); reference cards (ESP32-CAM pinout, Kit 4 I²C address list, network cheat sheet). The multimeter comes from the Circuit Basics Pack.
  - Carrier requirement (for D-004): wire the hub MPU6050's AD0 pin high so it uses I²C address 0x69, avoiding a clash with the DS3231 RTC at 0x68.
- Projects (18):
  - Part A, connected devices: 1 My robot's own website (HTML code view); 2 Weather forecast on the robot's face (station mode, web API); 3 Bluetooth phone controller; 4 Robot talk (ESP-NOW); 5 Class message board (MQTT, hub as broker); 6 Robot's-eye view car (ESP32-CAM); 7 Update by air (OTA); 8 Hacker lesson (passwords, HTTP vs HTTPS).
  - Part B, data: 9 Weather station logger (spreadsheet download); 10 Forecast vs my station; 11 Classroom air monitor; 12 Energy detective (INA219).
  - Part C, smart systems: 13 Smart plant (with tank-empty interlock); 14 Smart lights; 15 RFID door lock; 16 Home security with camera; 17 Touch screen control panel; 18 Final project, "My smart home".
  - Note: projects 4 and 5 need 2 or more hubs (pairs in class). At home, a phone or computer can act as the second device.
- Software for Kit 4 (all seven groups; implementation path and release order to be discussed later):
  1. Web creator, advanced: editable HTML/CSS/JS code view, starter templates (dashboard, remote control, smart home panel), camera view widget.
  2. Screen designer: drag-and-drop layouts for the hub's round screen and the 2.8″ touch screen, generating the code.
  3. Network tools: device finder, live MQTT message viewer, ESP-NOW pairing helper.
  4. Data tools: logging wizard (what to record and how often, no code), built-in chart viewer, spreadsheet download.
  5. Security tools: change the hub password, wipe all data.
  6. Over-the-air upload from inside the platform.
  7. Simulator: virtual Kit 4 parts (weather, soil and air sliders, virtual RFID card, clicking relay) and several virtual hubs exchanging ESP-NOW and MQTT messages, so projects 4 and 5 work with one real hub.
- Skills for Kit 4:
  - Networking: AP vs station mode, web servers, Bluetooth LE, ESP-NOW, MQTT (topics, brokers, messages), web APIs, video streaming, OTA updates.
  - Web development: HTML, CSS, JavaScript; phone and touch screen interfaces.
  - Data: timestamped logging, spreadsheets (charts, min, max, average), comparing sources, measuring energy.
  - Automation: sense, decide, act; safety interlocks; RFID access control; alarm systems; whole-system design.
  - Cybersecurity and privacy: passwords and defaults, HTTP vs HTTPS, what others can see, personal data.
  - Science: weather, air quality and health, plants and water, energy use.
  - Safety: low voltage only, water kept away from electronics.
  - Engineering: planning, building and presenting a complete project.

## D-022: Hub case design
Status: LOCKED (2026-12-22)
Context: The case protects the hub electronics. Constraints so far: a clear window over the round screen; the coin-screw battery door (D-009); colour-coded, labelled ports (D-006); clips onto the chassis grid (D-005); published for 3D printing and laser cutting.
Locked (2026-12-22):
- Face module: the round screen sits in its own small housing (clear window, grid mounting holes). It docks directly into a socket on the hub's front, or connects through a short keyed extension cable (about 15–20 cm) to the same socket, so it can be mounted anywhere on the robot.
  - Connector (first version, replaced below): a keyed, shrouded 2×4 pin header with a clip (8 wires: the screen's 6 signals, power, ground). A magnetic pogo version may come later.
  - Connector, updated (2026-12-23): a plain 2×4 pin connector, 2.54 mm, about 10 × 5 mm, inside our own 3D-printed shell. It replaces the header with a clip and the IDC FC-8 box header (two box headers can't plug into each other, so they can't dock).
    - One port on the hub serves both docking and the cable. The hub has the female header (holes); the face module has the male header (pins) and plugs straight into the hub with no cable.
    - The extension cable has pins at the hub end and holes at the face end: 8 male-to-female ribbon jumper wires, 20 cm, with a 2×4 plug housing at each end.
    - The printed shell makes it keyed (one cut-off corner, matching the hub's opening), puts a rim around the pins, and forms the grip of each cable plug.
    - Not decided yet: the exact shell shape; what holds the face and the cable in place (clips or magnets); straight or angled headers.
    - Rejected: D-sub 9 (too bulky for the face), RJ45 and JST XH (can't dock without a cable), two separate ports (the owner wants one).
  - Wires (2026-12-22): SCK, MOSI, CS, DC, backlight, detect, power, ground. The screen resets itself on the module when power arrives (plus a software reset command), so the RESET wire is freed to be the "face plugged in" detect wire.
  - Face detection on a spare ESP32 input pin; the hub reinitialises the screen when the module is plugged back in. Series protection resistors and the automatic power switch below make hot-plugging safe (was power-first contacts, changed 2026-12-23: all the pins of a plain header are the same length).
  - Automatic power switch for the face port (2026-12-23): the hub powers the port only while a face is plugged in.
    - The face joins the detect wire to ground. On the hub, that turns on an S8550 PNP transistor (through-hole), which feeds 3.3 V to the port after a short delay, and tells the ESP32 (pin 36; ESP32-S3 pin 5 since 2026-12-24, D-004) that a face is there. No extra ESP32 pin is used.
    - Parts on the hub board: 1 × S8550, 2 × 330 Ω (detect wire to the switch), 1 × 10 kΩ (keeps the switch off with no face), 1 × 100 µF (delay), and 5 × 100 Ω (one in series with each of SCK, MOSI, CS, DC and backlight).
    - The firmware sends nothing to the screen until the face is detected.
    - The values are starting values, confirmed in the schematic. Verify by testing: the screen's current, the voltage lost in the switch, and the length of the delay.
    - Rejected: longer power pins (fitted by hand, the difference may be too small) and switching the hub off first (children will forget).
  - The screen may run at a lower SPI clock over the cable (verify by testing).
  - A dust cover for the hub's front socket when the face is on a cable.
- Case materials (2026-12-22):
  - Laser-cut version: approved (stacked acrylic or plywood layers).
  - 3D-printed version: we create the models. The engineering team that prints them reviews, checks and fixes them, and chooses the printing method and material (e.g. PLA vs PETG).
- Face module window: 2 mm clear laser-cut acrylic.
- Kid-friendly details: rounded edges and corners, a recessed power switch, high-contrast colour backgrounds behind the port labels.
- Layout, updated (2026-12-23). It replaces the first layout below where they differ:
  - The face docks on the top, not the front, so the screen is visible while using the buttons. The face cable still lets it be mounted elsewhere.
  - The motor ports are all on one side and the sensor ports are all on the other side.
  - The USB-C, on/off switch and microSD openings can move to wherever the boards need them.
  - The hub can use several PCBs joined with pin headers, to make routing easier.
  - Version A chosen (2026-12-23), three stacked boards and these sides. LEFT and RIGHT are the robot's own, looking the way it drives (FRONT).
    - Board 1, power and ports (above the batteries): the 12 ports, both 5 V supplies, the motor driver, the fuse and the power parts.
    - Board 2, brains: ESP32, Nano, microSD, motion sensor, level converter.
    - Board 3, face and buttons: face socket, 3 buttons, buzzer opening.
    - LEFT: 5 sensor ports and 2 I²C ports. RIGHT: 2 motor ports, 2 servo ports and the wide port. BACK: USB-C, microSD, on/off switch. TOP: face, buttons, buzzer. BOTTOM: battery door. FRONT: empty.
    - Estimated hub size 101 × 65 × 62 mm without the face, from a rough fit check. Confirm it with the real samples.
    - The preview images are in `hardware/case/preview/`.
    - Rejected: version B (I²C ports on the right), 8 mm shorter but much tighter.
  - Side connectors (2026-12-23), all from Makers:
    - Motor ports: S2B-XH-A-1, JST XH 2-pin, side-entry (0.50 EGP each, https://makerselectronics.com/product/s2b-xh-a-1-jst-xh-2-pin-header-2-5mm/). It replaces the B2B-XH-A, which is top-entry.
    - Servo ports: angled male pin strip, 1 × 40, cut to 3 pins each (4.00 EGP, https://makerselectronics.com/product/pin-headers-male-2-54mm-40-pin-right/).
    - Wide port: angled male pin strip, 2 × 40, cut to 2 × 5 pins (10.00 EGP, https://makerselectronics.com/product/pin-headers-male-double-row-angle-2x40-pin/). It replaces the straight FC10-PCB box header, because no angled 10-pin box header was found in Makers, RAM, FUT or ElectroHub. The printed case must have a shaped opening, so the plug can't go in backwards (this keeps the port keyed, D-006). The shape: Not decided yet.
  - Pins between boards 2 and 3 (2026-12-23): straight male pin strip, 40-pin, 21 mm long (Makers, 6.00 EGP, https://makerselectronics.com/product/pin-headers-male-2-54mm-40-pin-straight-black-21mm/), for a gap of about 16 mm. Verify by testing on the samples: the pins reach far enough into the female header.
    - Rejected: 20 mm (6.50) and 19 mm (6.00), which leave less spare length.
  - Screen direction (2026-12-23): the screen on the top reads from the BACK, where the child stands behind the robot. The buttons are below the screen, towards the BACK, so the Left button is on the robot's LEFT and the Right button on its RIGHT.
    - Rejected: reading from the FRONT (the buttons would be opposite to the robot's own left and right).
- Layout, first version (hub upright, face docked on the front):
  - Front: face module socket (or a dust cover).
  - Top: the 3 buttons and the buzzer opening.
  - Left and right sides: 5 sensor ports (blue) and 2 I²C ports (yellow).
  - Back: the wide expansion port, 2 servo sockets, 2 motor sockets.
  - Back, lower edge: USB-C, the microSD slot, the recessed power switch.
  - Bottom: the coin-screw battery door, grid holes and snap pins for mounting.
  - Batteries (2026-12-23): the two cells sit under the hub board, next to the bottom battery door. The chassis has an opening under that door, so an adult can change the cells without taking the hub off the robot.
    - Rejected: batteries beside the board (a thinner but wider hub).
    - Not decided yet: the size of the chassis opening (set with the 3D models).

## D-023: Circuit Basics Pack contents
Status: LOCKED (2026-12-22)
Context: A separate add-on for owners of Kit 3 or Kit 4 who don't own Kit 2 (D-020). Kit 2 owners skip it. All parts are a subset of Kit 2.
Decision:
- 1 × 400-point breadboard.
- Pre-cut jumper kit, plus 20 male–male and 10 male–female Dupont jumpers.
- 2 × our protected breakout boards (JST XH 4-pin; was Grove).
- Resistors: 220 Ω, 1 kΩ, 10 kΩ (10 each).
- 11 × 5 mm LEDs: red, yellow and green (3 each), white (2).
- 4 × push buttons with caps (needed because Kit 3 projects 2 and 3 run on the Uno, which has no hub buttons).
- 1 × 10 kΩ potentiometer.
- Capacitors: 2 × 100 nF, 1 × 100 µF.
- 1 × multimeter.
- Resistor colour-code and breadboard reference cards.
Not included: MB102 and 9 V battery (the Uno supplies 5 V), diodes and transistors (in Kit 3), sensors (each kit has its own).

## D-024: Delivery roadmap: kit by kit
Status: LOCKED (2026-12-22)
Decision: The project is delivered one kit at a time, in order (Kit 1, then 2, 3, 4). For each kit:
1. Finish the kit (hardware).
2. Make the software features that support it ready in the desktop app.
3. Create that kit's lessons, with screenshots from the software.
Then start the next kit with the same approach.
Consequences:
- The software is built in modules that can ship kit by kit; features for later kits must not block earlier releases.
- Lessons use real screenshots, so the UI for a kit should be stable before its lessons are written. Later UI changes can make old screenshots outdated, so automated screenshot capture is worth planning (also for future languages).
- The software roadmap (D-014) follows the kit order.
- Clarification (2026-12-22): only delivery is kit by kit. The tech stack is decided once, up front, for all four kits' features, because it can't be changed later. Features are then built and released kit by kit on that stack.
- App order CHANGED (owner, 2026-12-24): the app features of all four kits are finished before the Windows installer is made. The owner chooses which features are urgent, from a list. **Not decided yet:** that order.

## D-025: Repository structure (stage 0)
Status: LOCKED (2026-12-22).
Context: D-014 fixes apps/desktop, apps/website, packages/ui, packages/blocks, packages/simulator and packages/i18n, plus a private lessons repository. Firmware, hardware files, generated files and the lessons repository layout still need a place. This becomes stage 0 of the plan, before Kit 1.
Locked (2026-12-22):
- Firmware lives in one top-level firmware/ folder in the public monorepo: firmware/hub (Launcher and system services), firmware/atmega (helper firmware), firmware/camera (ESP32-CAM, Kit 4) and firmware/libraries/Mihawk (the two-layer hub library). It is built with the same arduino-cli that the desktop app bundles.
- Hardware design files live in one top-level hardware/ folder in the public monorepo, one subfolder per part: hardware/carrier, hardware/face-module, hardware/breakout, hardware/case, hardware/chassis, hardware/housings, hardware/kit3-walker, hardware/kit4-house. Each part has laser/ and print/ subfolders.
- PCB design tool: KiCad (carrier, face module and breakout boards).
- Mechanical design tool: Sculta (open-source, script-based 3D modelling engine for AI agents; GPL-3.0-or-later; GitHub: wrong-nebula). Models are written as scripts and exported for 3D printing and laser cutting; the engineering team reviews the exports (D-005, D-022). Add it to the licence register (D-002). Verify which export formats it supports (STEP, STL, DXF, SVG) before relying on it.
- Generated and bundled files (2026-12-22):
  - Bundled tools are not committed. A tools/bundle/ folder holds only the scripts and a version list that pins exact versions and checksums of arduino-cli, the ESP32 and AVR cores, esptool, avrdude, clangd and ngspice.
  - Releases are built on GitHub with a GitHub Actions workflow. It runs the tools/bundle/ scripts, puts the pinned tools in apps/desktop/resources/ (cached between builds), builds the installers and attaches them to a GitHub Release. Build output (dist/, out/) is never committed.
  - The same workflow compiles the firmware images (Launcher, ATmega helper, ESP32-CAM) and attaches them to the same release, so app and firmware versions match.
  - CI does not run Playwright. Lesson screenshots are generated only on the owner's machine, from the Windows build of the app, and stored in the private lessons repository.
  - Exported web pages live inside each .mihawkLab project on the learner's computer, not in the repository.
  - Small libraries APPROVED (2026-12-22), each added to the licence register with its licence checked before use: electron-builder (MIT, installers), serialport (MIT, USB serial), bonjour-service (MIT, mDNS), Aedes (MIT, laptop MQTT broker), Electron's built-in Web Bluetooth (no extra library), uPlot (MIT, charts), Papa Parse (MIT, CSV), Zustand (MIT, app state), QRCode by ricmoo (replaced 2026-12-24, D-028 point 11; MIT; QR code on the hub screen).
  - Installers (2026-12-22): Windows, macOS (Apple Silicon and Intel) and Linux (.deb and .rpm). No code signing at first; the lessons explain how to allow the app past the Windows and macOS warnings. Updates by manual download: the app or the website shows that a new version exists, and the teacher downloads and installs it by hand.
  - Release notes carry no AI attribution.
- Lessons (2026-12-22, supersedes the separate private lessons repository in D-014 and D-015): there is no separate lessons repository. Lessons live in this repository in a courses/ folder, with one folder per kit (courses/kit-1/ …) and one folder per lesson inside each kit folder. The whole courses/ folder is listed in .gitignore, so no lesson content is ever committed to the public repository. A script in package.json uploads all the courses to Supabase (the private Storage bucket, D-014). Screenshots are generated on the owner's machine (see above) and stored with the lessons.
  - Backup of courses/ is handled by the owner; the project does nothing for it.
- Nextra is dropped (2026-12-22, supersedes "Nextra for lesson pages" in D-014): the website uses plain Next.js for all public pages; lessons are downloaded from Supabase after login and shown by our own lesson viewer.
- Lesson folder contents (2026-12-22), e.g. courses/kit-1/01-hello-robot/:
  - index.mdx: one file with the 10 class sections and the teacher notes (D-015). Only approved teachers can read lessons.
  - starter.mihawkLab and solution.mihawkLab project files.
  - media/: photos and build-step images.
  - screenshots/: made on the owner's machine from the Windows build.
  - Each kit folder also holds curriculum-map.mdx, rubric.mdx, the certificate, and competitions/ (rules sheets, arena and track files).

## D-026: Compiler files downloaded on first use
Status: LOCKED (2026-12-22). Supersedes, in D-014, "every tool ... ships inside the app" for the compiler files and "Expect a large installer ... that works fully offline"; and, in D-025, "puts the pinned tools in apps/desktop/resources/" (that folder is removed) and "built with the same arduino-cli that the desktop app bundles" (it is the arduino-cli of the compiler pack). In D-014 stack 5, "pre-installed with ... all our libraries" now means our libraries ship inside the app.
Context: the ESP32 board core 4.0.0 installs compilers and libraries for every ESP32 chip, about 8 GB on disk (measured in stage 0). A Windows installer holds at most about 2 GB, so the compiler files cannot ship inside the app.
Locked (2026-12-22):
- The installer does not include the compiler files (board cores, compilers, upload tools). The app works without them; only compiling and uploading need them.
- At every launch the app checks for the compiler files and uses them if they are there and complete. If they are missing, it opens a dialog with two choices:
  - Download: the app downloads the pinned files, checks every checksum and free disk space, and can resume an interrupted download.
  - Install from file: the app installs a compiler pack file, for example from a USB stick, with no internet. A teacher downloads the pack once and installs it on every computer in the lab.
- Closing the dialog (owner, 2026-12-24): the learner can close it and still use Run. It opens again at the next launch, when they press "Save to robot" while the files are missing, and from a "Get the compiler files" button in Settings, under "Compiler files folder". Rejected: only when they press "Save to robot".
- Settings has a "Compiler files folder" option for advanced users and teachers. When it is set, the app checks and uses that folder every time; when it is not set, the app uses its default folder.
- The files are stored per version, so an app update that needs newer compiler files does not break the older ones.
- The app still never depends on tools the user installed themselves (for example an Arduino IDE install): it uses only files it downloaded or installed itself, checked against our pinned checksums.
- What the compiler files hold (2026-12-22): arduino-cli, clangd, and the ESP32 and AVR cores trimmed to the chips our boards use (classic ESP32 for the hub and the ESP32-CAM, ATmega328P; since 2026-12-24 the ESP32-S3 for the hub and the classic ESP32 for the ESP32-CAM, D-004). Nothing ships in the installer. The parts for other ESP32 chips (RISC-V compiler, debuggers, per-chip libraries) are removed. Measured in stage 0: about 2 GB on disk, a 699 MB pack for Windows.
- Matter taken out (auto-approved, 2026-12-24), D-029 point 15: the header files of Matter (smart home) and two very long mbedtls files are not in the pack. With them, some paths go over the 260 letters that Windows allows; without them the longest path inside the pack has 175 letters. Our builds use none of them. Matter's library file stays, because the ESP32 tools always name it when they link. Learners can't write Matter programs.
- Hosting (2026-12-22): GitHub Releases. The packs, one file per platform, go in their own release named after the pack version (compiler-v1, compiler-v2, …), separate from the app release, so an app update downloads a new pack only when the pack version changes. A pack version is never overwritten.
- Default folders (2026-12-22):
  - Windows: C:\Users\<name>\AppData\Local\Mihawk Lab\compiler\<pack version>
  - macOS: ~/Library/Application Support/Mihawk Lab/compiler/<pack version>
  - Linux: ~/.local/share/mihawk-lab/compiler/<pack version>, or $XDG_DATA_HOME/mihawk-lab/compiler/<pack version> when XDG_DATA_HOME is set
- Shipped inside the app, never downloaded (2026-12-22): our own Arduino libraries (firmware/libraries, including the Mihawk hub library) and our compiled firmware images (hub Launcher, ATmega helper, ESP32-CAM). The app passes its own libraries folder to arduino-cli when it compiles. The same firmware images are also attached to the GitHub Release (D-025).
- The pre-compiled hub core files (D-014 stack 5) ship inside the app, never downloaded (2026-12-22).
- ngspice, compiled to WebAssembly (D-014 stack 7), ships inside the app, never downloaded, so the simulator works offline (2026-12-22). Its version is still pinned in tools/bundle/versions.json (D-025), outside the compiler pack.
- ngspice version: DEFERRED (2026-12-22). When Kit 2 work starts, check the newest ngspice release and pin it then.
- Build downloads (2026-12-22): everything downloaded for building (archives, compiler files, packs) goes into a downloaded-sources/ folder in the repository, listed in .gitignore. It is reused, so nothing is downloaded again until a pinned version changes. A new release is used only after the owner confirms switching to it; a script lists new releases and changes nothing unless told to switch.
Consequences:
- Each computer needs internet once, or the compiler pack file.
- The licence rules still apply: GPL tools we distribute need their source offered (D-002, D-014).
- Custom folders can fail: folders that need admin rights, USB or network drives that are not connected, Arabic letters in the path, Windows' 260-character path limit. The app checks the folder and explains the problem.
- Antivirus software may flag downloaded compiler programs.
- The pre-compiled hub core only works with the compiler it was built with, so each app version is built for one compiler pack version.

## D-027: Kit 1 hardware workflow
Status: LOCKED (2026-12-22).
Context: the Kit 1 hardware step needed an order of work, and D-025 fixed the tools (KiCad, Sculta) but not who does what.
Locked (2026-12-22):
1. Parts list: Claude checks local stores for every component Kit 1 needs and writes `docs/plan/kit-1/parts.md`, with each part's name, store, link and price. The owner confirms the list.
   - Stores (2026-12-22): only stores in Egypt, preferably in Alexandria rather than Cairo. No stores in other countries, even ones that ship to Egypt. Makers Electronics (makerselectronics.com, 158 El Horreya St., Ibrahimia, Alexandria) is the first store checked; other Egyptian stores, Alexandria first, are checked for parts it does not stock.
   - Stores, updated (2026-12-23): for now, a store in Alexandria or in Cairo is equally fine. When a needed part is found in an Egyptian store, it can be used. Stores in other countries are still not used.
   - Face window acrylic (2026-12-23): the owner sources the 2 mm clear acrylic for the face window from a shop they know, so it is not searched in the stores.
   - No surface-mount parts (2026-12-23): the owner doesn't want any surface-mount (SMD) components; parts soldered on our boards are through-hole. Ready-made modules that already carry SMD parts are fine (2026-12-23): the owner chose the Arduino Nano and a ready-made protection module.
2. Schematics: after the list is confirmed, Claude creates the schematics in KiCad. The owner checks and reviews them.
   - Approved (2026-12-23): the owner approved the hub schematic (`hardware/carrier/`) and the face module schematic (`hardware/face-module/`). Still to check on real parts: whether the protection board gives power as soon as the cells go in (D-009), and the module pin orders that were read from store photos. Any change these checks need comes back to the owner.
   - Small parts (2026-12-23): the values in the first draft schematics are approved as starting values (through-hole, all from Makers, about 37 EGP per kit). The list, with links, is in `docs/plan/kit-1/parts.md`, section 5a. If a bench test shows a value must change, it comes back to the owner.
     - Battery reading: 4 × 100 kΩ. Hub power check on ESP32 pin 34 (ESP32-S3 pin 6 since 2026-12-24): 2 × 100 kΩ. Buttons: 2.2 kΩ (left), 4.7 kΩ (OK), 10 kΩ (right), and 10 kΩ to 3.3 V.
     - Buzzer: S8050, 1N4148, 1 kΩ, and 10 kΩ holding pin 12 low. Nano answer wire: 1.8 kΩ and 3.3 kΩ. Reverse-battery part: 10 kΩ.
     - Capacitors: 1000 µF (servo 5 V), 470 µF (battery line), 470 µF (logic 5 V), 100 µF (ESP32 supply), 100 µF (microSD), 10 µF (3.3 V), and 10 × 100 nF on the hub.
     - Face module: 10 kΩ and 10 µF (screen reset), 10 µF and 100 nF (power).
   - Three-board version approved (2026-12-23): the same hub circuit split over three stacked boards (D-022), in `hardware/carrier/board-1-power-ports/`, `board-2-brains/` and `board-3-face-buttons/`. It replaces the one-board hub schematic, which stays in the git history.
     - Links X and Y (18 pins each) join boards 1 and 2. Link Z (14 pins, the 21 mm strip) joins boards 2 and 3. Their pin order is approved as drawn.
     - The links are cut from pin strips already on the parts list. The battery and servo power stay on board 1.
   - Samples first (2026-12-23; replaced on 2026-12-24, everything is ordered together with the boards, D-004): the owner buys one sample of each main module before the PCB layout, to measure sizes and pin positions and run the first checks. Samples: ESP32 board, Arduino Nano, protection board, 2 battery holders, one MINI560, level converter, MX1508, MPU6050, microSD module and round screen. For testing, the owner uses their own 18650 cells, charger and multimeter. The cell and charger models for the kits are still open (D-009).
3. PCB layout: after the schematics are approved, the owner and Claude discuss the layout and try different versions to find the best size and shape. The owner reviews them.
   - First draft drawn (2026-12-23), **not approved yet**: three two-sided boards, in the approved link pin order. Boards 1 and 2 are 60 × 95 mm, board 3 is 60 × 50 mm. Files: the `.kicad_pcb` in each board folder, picture `hardware/carrier/preview/pcb-draft.png`. The part sizes it uses are in `hardware/part-sizes.md`; several come from store photos and must be checked on the samples before any board is made.
   - Pins for links X and Y (2026-12-23): approved, the same 21 mm strip as link Z (D-022). The three links need 50 pins, so two 40-pin strips per hub instead of one.
   - Two-layer draft kept for now (2026-12-23): the owner checks it later in KiCad. Meanwhile a single-layer version is explored, and it may use more than three boards.
     - Issue found (2026-12-23): the ESP32 antenna is in the middle of board 2, above the servo MINI560 and the ground copper of board 1, and board 3 covers it from above. Only 23 × 8 mm of board 2 is kept free of copper. How it is fixed: Not decided yet.
   - Four-board single-layer draft (2026-12-23): **rejected** by the owner. The hub is too tall seen from the front and back, and the order of the left ports is not accepted. Its new pin map is not used; the approved map (D-004) stays.
   - New single-layer design (2026-12-23, the owner's idea, approved to start). From bottom to top:
     - Batteries.
     - Jumper boards: one or more small single-layer boards under the carrier, with only tracks and pins. They act as jumper wires where tracks have to cross.
     - Carrier: one wider single-layer board with all the components, the ports, and pin headers for the ready-made modules.
     - The ready-made modules (ESP32, Nano and the others), plugged in on top of the carrier.
     - Top board: a small single-layer board fixed inside the lid, with the 3 buttons, their resistors and the 2×4 face socket. A 10-wire cable joins it to the carrier: soldered at the top board, with a plug onto a 2×5 pin header on the carrier (8 face wires, 1 wire for the buttons, 1 second ground).
     - Left ports in order: sensor 1, 2, 3, 4, 5, then I²C 1, I²C 2. The other sides keep their jobs from version A (D-022).
     - An insulating sheet goes between the jumper boards and the batteries.
     - Rejected: the face socket and buttons on the carrier (a raised socket and printed button extenders), a face cable fixed in a printed pocket, and a top board on stacked pins.
     - Draft drawn (2026-12-23), **not approved yet**: carrier 116 × 101 mm, one jumper board of the same size with 89 pins, top board 50 × 40 mm. Approved pin map unchanged. Estimated hub size 122 × 107 × 52 mm without the face. Files and pictures: `hardware/carrier/single-layer/`.
     - The number of jumper links is not a concern, because the jumper board carries them (owner, 2026-12-23).
     - Version 1 kept (owner, 2026-12-23): this 116 × 101 mm draft is saved as a working version and must not be lost or overwritten. Git tag `hub-wide-v1`. A new, smaller version is made separately, because 116 × 101 mm is too big. In it, the 2 I²C ports move to the right side, after the wide port.
     - Version 2 target (owner, 2026-12-23): about the size of the LEGO EV3 brick, 120 × 76 × 50 mm, with the ESP32 antenna at an edge of the hub. A simple sketch comes before any layout work.
       - Rejected: a MINI560 module under the ESP32 (it would weaken the antenna signal).
       - Arrangement approved (owner, 2026-12-23), as in `hardware/carrier/single-layer-v2/sketch/`: flat parts on the lower board, ESP32 sideways at the back with its antenna in an empty back-left corner, USB-C on the right side near the back, height about 56 mm (estimate).
       - Battery (owner, 2026-12-23): the two 18650 cells stay (D-009). Rejected: flat 3000 mAh cells (Makers, out of stock) and flat 1200 mAh cells (Makers, 0.5 A maximum, too weak for the hub).
       - Dropped for now (owner, 2026-12-23): any board or module beside the batteries.
       - The two plastic 1-cell battery holders stay (owner, 2026-12-23; D-009). Height stays about 56 mm (estimate). The layout starts only when the owner says so.
       - Version 2 uses single-layer boards (owner, 2026-12-23): the first batch is only 2 or 3 kits, and two-layer fabrication costs much more at that quantity.
       - Pins between the carrier and the lower board (owner, 2026-12-23): grouped in neat strips, not spread out. To check in the layout: whether every pin can be in a strip, and whether all the tracks fit in the EV3 size.
       - ESP32 and Nano pins may change in version 2 to make the wiring simpler (owner, 2026-12-23), because the library uses port names (D-020). The ports keep their approved places and jobs, and ports 1–4 each keep one analog signal. The new pin map is shown to the owner with the layout. Approved with the layout (2026-12-24): it replaces the first map (D-004).
       - Version 2 layout APPROVED (owner, 2026-12-24), with its new pin map, in `hardware/carrier/single-layer-v2/`: carrier and lower board, 70 × 114 mm each, tracks on one side only, with the back-left corner cut away for the ESP32 antenna. All tracks fit. 81 pins join the two boards: 78 sit in strip positions (12 short groups, with gaps), 3 stand alone. The pin map is in `pin-map.md` there.
       - Version 2 schematic drawn (2026-12-24), **waiting for the owner's review**: `hardware/carrier/single-layer-v2/schematic/` (with a PDF). Same approved circuit, with the new pin map and the part names of the boards. The top board is the version 1 one (50 × 40 mm), with only its part names changed.
       - Joining the two boards (owner, 2026-12-24): pins on the carrier and sockets on the lower board, so the boards pull apart for repair. Rejected: pins soldered on both boards.
       - Correction (2026-12-24): the "12 short groups" above are not real strips. Cut as socket strips, the 81 pins give 15 strips and 30 single sockets.
       - Pin places redone (owner, 2026-12-24): as few and as long straight strips as possible, with as few single sockets as possible. Ports, circuit and hub arrangement stay; small parts, tracks and some ESP32 or Nano pins may move. The result is shown to the owner before it is final. Rejected: keeping the 30 single sockets.
         - Result APPROVED (owner, 2026-12-24): 73 pins in 17 real strips and 1 single socket. 37 places inside the strips stay empty. Six small parts and three pairs of chip pins change: ESP32 hub power check 36 → 34 and face detect 34 → 36; Nano port 5 signal 1 D8 → D9 and "new event" D9 → D8; the two motor B inputs (and outputs) of the MX1508 swap. The pin map (D-004) and `pin-map.md` are updated to match.
       - Distance between the two boards (owner, 2026-12-24): the full 21 mm pins stay, not cut. The boards sit about 14 mm apart, so the hub is about 61 mm high instead of 56 mm (estimate; measure on samples). Rejected: cutting the pins shorter, which is extra work on every hub.
       - The case is not started yet; it waits for the owner (2026-12-24).
     - Not decided yet: which pin and socket strips join the two version 2 boards; the exact place of the top board in version 2, the shape of the guide that stops the cable plug going in backwards, and how the wires are held on the top board. To test on samples: the screen speed over the longer wires.
   - Version to build (owner, 2026-12-24): the single-layer version 2. The two-layer draft and version 1 are kept for reference only.
4. 3D models: after the owner approves the PCB layout, Claude starts on the 3D models (Sculta, D-025).
Not decided yet:
- Who makes the PCB, and how the first prototype is built.
- Whether the same workflow applies to Kits 2–4.

## D-028: Kit 1 firmware gaps
Status: LOCKED (2026-12-24, owner approved points 1–10, then points 11–68)

The firmware plan was checked against these decisions and the version 2 boards. These points were missing.

1. Program size (D-014 stack 9): the Launcher and a slot program share the 4 MB flash (16 MB since 2026-12-24, D-004). The size is tested first, on the computer. If it doesn't fit, slot programs draw faces in a lighter way, without LVGL, and only the Launcher keeps the full animations. Result (2026-12-24): both fit with full animations; details in `docs/plan/kit-1/2-firmware.md`.
2. Flash order (D-020): slot programs sit at the place in flash where the Arduino IDE writes, and the Launcher sits after them, so an upload from the Arduino IDE doesn't erase the Launcher. The app has a "Restore hub" button that puts the Launcher back.
3. Switching on: the hub always starts in the Launcher, with the last program already selected. OK runs it. A program that crashes also returns to the Launcher.
4. Port names (D-020): `PORT1_A`, `PORT1_B` up to `PORT5_A`, `PORT5_B`, then `SERVO1`, `SERVO2`, `MOTOR_A` and `MOTOR_B`. A is signal 1 and B is signal 2. On ports 1–4, A can also read analog values.
5. Driving (D-007): `robot.forward(30)` means 30 cm. Motor A is the left motor, motor B the right. The motors have no distance sensors, so the learner does one short test drive and types in the measured cm. Distances are approximate.
6. Messages: Claude writes two message lists for the owner's approval: app to hub, and hub to Nano (the port protocol). USB, Bluetooth and Wi-Fi use the same app messages. Both lists have a version number. Both APPROVED (owner, 2026-12-24): `docs/protocol/app-to-hub.md` and `docs/protocol/hub-to-nano.md`.
7. First Bluetooth connection: the hub asks "Connect?" and the learner presses OK on the hub, so nobody controls another learner's robot by mistake.
8. Wi-Fi name and password (D-021): the hub creates them at its first start and keeps them in its own memory, not on the card. Changing the card loses nothing.
9. Updates: the app offers hub firmware updates over USB. The hub then updates the Nano by itself; nobody programs the Nano by hand.
10. Low battery (D-009): the hub warns at 3.4 V and stops at 3.2 V on the weakest cell, not on the total. The hub can't switch itself fully off, so after stopping it beeps now and then until someone switches it off. The final values still come from bench testing.
11. QR code library (owner, 2026-12-24): the hub uses the QR code library inside the ESP32 tools (Espressif, Apache-2.0), not ricmoo's QRCode (D-025). Reason: both have a file named `qrcode.h`, so ricmoo's doesn't compile as it is. Rejected: keeping ricmoo's library in a renamed copy of our own.
12. Launcher screens (owner, 2026-12-24): the drawings in `docs/design/launcher/` are approved. Colours and font (Manrope) are the company website's. Choosing a program: version B, with the neighbouring programs peeking in from the sides. Rejected: A, one program at a time with arrows. The last item, "Phone", opens the Wi-Fi QR code. On "Connect?", the left button means no and OK means yes.
13. Program icons (owner, 2026-12-24): the learner picks an icon in the app when saving a program.
14. The program icons (owner, 2026-12-24): ten, one for each Kit 1 robot (D-018), approved as drawn in `docs/design/launcher/4-icons.png`. Their names in a program's `info.json`: `hello`, `car`, `obstacle`, `line`, `pet`, `radar`, `gripper`, `dance`, `remote` and `trophy`. An unknown name shows the car.
15. Broken program file (owner, 2026-12-24), for example when the card was pulled out while saving: the hub shows "Send it again", with the same warning triangle and OK button as "Program stopped". Rejected: showing "Program stopped", because the child may keep trying the same broken program.
16. Long program names (owner, 2026-12-24): the app allows up to 24 letters. About 15 fit on the hub's choosing screen. A longer name slides slowly to its end and back; a name that fits stays still. Rejected: a limit of 15 letters (two of our own robot names are longer), and smaller letters (harder for young children to read).

Live mode (owner approved points 17–26, 2026-12-24):

17. A program is already running when blocks start in the app: the app first stops it and brings the hub back to the Launcher.
18. USB speed: 115,200, the usual Arduino speed, because a learner's `Serial.print` uses the same cable. The app switches to 921,600 only for sending files. This replaces "921,600" in the first message list.
19. When the blocks end by themselves, motors and sound stop, and the servos hold their position. Stop also releases the servos.
20. Holding OK on the hub stops everything and disconnects the app.
21. A new action for a part that is still busy replaces the old one. Different parts work at the same time.
22. Half speed when the learner doesn't choose one. The test drive measures at that speed; distances at other speeds are estimated and less exact.
23. If the motion sensor doesn't work, driving still works but less straight. Turning gives an error, and the app explains it.
24. A robot that is stuck while turning gives up after a few seconds, and the app says the turn didn't finish.
25. Sensor values: the distance sensor reports 400 cm when nothing is in range, so blocks like "distance less than 20" work. The `motion` value is how many degrees the robot has turned.
26. The screen in live mode shows "Connected" until a block shows a face. The face stays until the blocks end or are stopped.
27. The line sensor uses signal 1 (A) of its sensor port (owner, 2026-12-24).

Faces and sensor screens:

28. Face style (owner, 2026-12-24): eyes and a mouth, version B in `docs/design/faces/1-style.png`. Rejected: eyes only, because some feelings are harder to tell apart.
29. The faces (owner, 2026-12-24): ten, approved as drawn in `docs/design/faces/2-faces.png`. Their names in messages: `calm`, `happy`, `laughing`, `sad`, `angry`, `surprised`, `sleepy`, `love`, `dizzy` and `wink`. They move a little: the eyes blink now and then, and the "z" floats on `sleepy`.
30. The radar and the sensor screens (owner, 2026-12-24), approved as drawn in `docs/design/faces/3-radar-values.png`. The limits are start values, to tune on a real robot.
    - Radar: half a circle up to 1 metre; things farther away aren't drawn. Dots nearer than 50 cm are red, others green, and old dots fade. The number is the distance measured right now.
    - Distance: a big number in cm and a ring that is full at 1 metre; "Nothing near" when nothing is in range.
    - Line sensor: a picture of the line, with "Line" or "No line". Motion: how many degrees the robot turned, and to which side. Battery: the level in percent.
    - A blue square shows the port number.

Bluetooth:

31. Bluetooth stays in Kit 1 (owner, 2026-12-24), for live mode without a cable: the robot drives freely, and the computer keeps its own Wi-Fi and internet. Rejected: leaving it for Kit 4 and using only USB and Wi-Fi in Kit 1.

Points 32–39 approved by the owner (2026-12-24). The numbers are start values.

32. Choosing the hub: the app lists the hubs nearby by name, for example "Mihawk-4F2A". Hubs this computer already knows come first, then the others, sorted by name. "Connect?" appears on the chosen hub. Changed the same day (owner): it was "strongest signal first", but Electron gives only the hubs' names, not their signal strength. Rejected: another Bluetooth library in the app that can read the signal (more work, and tests on Windows, macOS and Linux).
33. Recognising a computer: after OK, the hub gives the app a secret key, and the app shows it next time. The computer's own Bluetooth pairing is not used. The messages aren't encrypted; they hold robot actions and the computer's name, no other personal data.
34. Holding OK on the hub disconnects, and the hub also forgets that computer. It must ask "Connect?" again.
35. The hub remembers the last 8 computers. A ninth replaces the oldest.
36. "Connect?" goes away after 30 seconds without an answer, and that counts as no.
37. The name on the hub: the app sends the computer's own name. A teacher can change it in the app, for example to "Laptop 3".
38. Lost link: the blocks stop. The app tries to reconnect for 30 seconds without asking again, but the blocks don't restart by themselves. The app never connects by itself in any other case, because kits move between children.
39. Bluetooth is on whenever the hub is switched on and in the Launcher. Other computers can't see the hub while an app is connected. Programs on the card get Bluetooth later, when that part is built.

Saving programs to the card. Points 40–47 approved by the owner (2026-12-24):

40. Sending: the app packs the program, and the hub unpacks it while saving. Expected time for a 1.2 MB program at 921,600 baud: about 16 s instead of 27 s (estimated, to measure on a real hub). If the fast speed fails, the app uses 115,200.
41. Which slot: each project has a hidden ID. Sending it again replaces the program in its own slot. A new project gets the next free number, up to 99. So two projects can have the same name.
42. The data a program saved (its `data/` folder) stays when the program is replaced.
43. A saved program doesn't start by itself, because the robot could drive off the table. The hub shows the new program, and the child presses OK.
44. Hub screen while saving: the program's name, a progress ring and "Don't unplug". Holding OK cancels the save.
45. Cable pulled or power lost: the old program still works. The hub cleans up the unfinished copy at the next start.
46. Saving needs the hub switched on, because the card isn't used on USB power alone. It is allowed during the low-battery warning and refused at the stop level.
47. A card the hub can't read: the hub shows "Can't read card" (it was "Insert card"). The app offers to format it, after a warning that everything on it is erased.

Wi-Fi in the Launcher. Points 48–55 approved by the owner (2026-12-24):

48. Wi-Fi turns on when the child opens "Phone". It turns off when a program starts, or after 10 minutes (start value) with nobody joined. This saves battery and avoids a full class of networks.
49. Bluetooth is off while Wi-Fi is on, because the hub may not have enough memory for both. It comes back when Wi-Fi turns off.
50. After a phone has joined, the hub shows a second QR code, which opens the page. Rejected: a page that pops up by itself, because it behaves differently on each phone and can close by itself.
51. The hub has a small built-in page that lists the programs with their own web page. If only one has a page, it opens directly.
52. Up to 4 phones can join. The first one drives; the others see "Someone else is driving" until it leaves.
53. The phone's "No internet" message is accepted, because the hub has no internet. The lesson tells the child to tap "Stay connected". To test on real Android phones and iPhones.
54. The app has a "New Wi-Fi password" button. It works only over USB.
55. Wi-Fi inside programs on the card comes later, with the program library. Until then Wi-Fi works only in the Launcher.

Room in the hub's flash (the Launcher is 97% full):

56. All the hub's pictures move to the card: the faces, the program icons and the pictures of the hub's own screens (owner, 2026-12-24). This frees about 150 KB. Rejected: packing them inside the firmware, keeping some of them in the hub, and leaving it as it is.
57. When the hub can't read the card, its screens show words only, for example "Insert card" and "Switch me on". A face block then shows "Insert card" on the hub, and the app shows a friendly message. Everything else in live mode still works.
58. The app checks the pictures on the card when it connects over USB, and puts them back when they are missing or old. This also covers a new or formatted card.

The hub library, for programs on the card. Points 59–66 approved by the owner (2026-12-24):

59. The port number: the learner names the sensor once at the top of the program, `DistanceSensor sonar(2);`, then uses `sonar.distance()`. This fits both D-006 (the learner chooses the port in code) and D-020. Rejected: `sonar.distance(2)` every time.
60. Command names:
    - driving: `robot.forward(30)`, `robot.backward(30)`, `robot.turnRight(90)`, `robot.turnLeft(90)`, `robot.drive(50, 50)` and `robot.stop()`;
    - speed is optional, for example `robot.forward(30, 80)`;
    - other parts: `servo1.move(90)`, `face.show(HAPPY)`, `sound.note("C4", 500)` and `line.seen()`.
61. `robot.forward(30)` finishes before the next line starts, like the blocks.
62. Two things at once: `together(dance, sing)` runs both. `whenPressed(BUTTON_OK, dance)` runs one when a button is pressed.
63. When the blocks end, motors and sound stop, the servos hold and the last face stays. Holding OK goes back to the Launcher.
64. When something is wrong in a program: a missing distance sensor stops the robot, and the hub shows "Check port 2", because the robot could otherwise drive into a wall. Without a working motion sensor, turns are skipped and the hub shows a warning.
65. The normal Arduino commands are built now, not in Kit 3, because sensor timing must be tested before the board is ordered (D-020). `analogRead` gives 0–1023, like the Arduino Uno.
66. The first version of the library has no Wi-Fi and no Bluetooth inside programs, until the memory is measured on a real hub (points 39 and 55). The phone car works from the Launcher.
67. More command names (owner, 2026-12-24), for the blocks that had none (D-029 point 3):
    - when the robot is moved: `whenPickedUp(dance)`, `whenShaken(dance)` and `whenBumped(dance)`;
    - a held button: `held(BUTTON_LEFT)`;
    - degrees turned since the start, right is plus: `robot.turned()`;
    - a value on the screen: `face.show(sonar)`, `face.show(line)`, `face.showTurned()` and `face.showBattery()`;
    - the radar: `face.radar(servo1, sonar)`.
68. The radar when the blocks end (owner, 2026-12-24): it keeps moving until Stop, or until OK is held on the hub, so one "show radar" block is enough for the Radar scanner robot. Motors and sound still stop (point 63). Rejected: ending it with the blocks, so the learner must add "repeat forever".

## D-029: Kit 1 application gaps
Status: LOCKED (2026-12-24, owner approved points 1–12, then points 13 to 15; points 16 to 23 are auto-approved under point 15)

The app plan was checked against these decisions. These points were missing.

1. Look: Claude draws pictures of the main screens first, and the owner approves them before they are built. Colours and font (Manrope) are the company website's, as on the hub (D-028 point 12). The style of the screens is approved (owner, 2026-12-24). The blocks were redrawn in Scratch style, as D-011 and D-014 say, and the owner approved that style for both modes the same day: Block mode with Blockly's Zelos renderer and coloured categories on the left; Picture mode with picture blocks that join side by side. The blocks and categories shown are samples; the block list is approved separately (point 3).
2. Picture mode or Block mode (D-011): the learner chooses for each new project. A project can change from Picture to Block mode, but not back. Where (owner, 2026-12-24): tapping the project's name at the top opens a small menu with "Rename" and "Change to Block mode". The app asks "Are you sure?" before it changes the mode. Rejected: a button that is always visible next to "Save to robot".
3. Kit 1 blocks: Claude writes the full list, for both modes, and the owner approves it. Approved (owner, 2026-12-24): the list in `docs/design/app/blocks.md` and its pictures 12, 13a and 13b, with all its recommendations:
   - Limits: 500 cm, 360 degrees, 100 repeats, 60 seconds.
   - Speed: a "set speed" block, only in Block mode. Picture mode always drives at 50 %.
   - Picture mode: "wait until" is the only condition ("near" is closer than 20 cm); no if and no variables. One "start driving" block with forward, back, curve left and curve right. To test on a real robot: the curve values.
   - The small piano: 13 keys, C4 to C5, with the black keys.
   - Only in Block mode: write in the Serial Monitor, degrees turned, random numbers.
   - Phone buttons: "when pressed" and "when let go". If nothing is under "when let go", the driving stops by itself.
   - A program ends after its last block. With a button or motion start block, or while the radar is on (D-028 point 68), it goes on until Stop, or until OK is held on the hub.
   - A new sensor block starts with the last port chosen for that sensor in the project.
   - Categories: Start, Move, Servo, Face, Sound, Control, and in Block mode also Sense, Numbers, Variables.
   - Left out of Kit 1: slow servo moves, releasing a servo, stopping a sound, the battery as a number, own blocks.
   - The commands for robot moved, button held, degrees turned, a value on the screen and the radar: D-028 point 67.
4. Running: a big "Run" button (live mode) and a separate "Save to robot" button (upload mode). Step-by-step and the Serial Monitor appear only in Block mode.
5. Connecting by USB: a "Connect" button that shows only our hubs. If there is just one, it connects at once. How the app recognises our hubs depends on the USB chip of the ESP32-S3 board (D-004): check it with the sample.
6. Cancelling a save: the app has a Cancel button, and it deletes the unfinished program. Holding OK on the hub also cancels (D-028 point 44).
7. Program names may be in Arabic or any other language. The folder on the card then gets a simple name (`NN-program`), and the hub shows the typed name. To check: the hub's font has no Arabic letters yet.
8. Projects are saved in `Documents/Mihawk Lab`, automatically.
9. Repairing a hub: the tool that writes the hub's firmware (esptool) ships inside the app, so "Restore hub" and hub updates work without the compiler pack and without internet. This changes D-026 for this one tool. Its source is offered (GPL, D-002).
10. Hub updates: the app compares the hub's firmware version with its own copy. If the hub is newer, the app asks to update the app.
11. Connecting the computer by Wi-Fi: the learner joins the hub's network in the computer's settings, then presses "Connect by Wi-Fi". The computer has no internet meanwhile.
12. Phone page builder in Kit 1: buttons only (D-018).
13. Project files (owner, 2026-12-24): the app packs and opens them with the fflate library (MIT, no dependencies). Their names end in `.mihawkLab`.
14. Project names (owner, 2026-12-24): the app names a new project by itself, "My robot 1", "My robot 2" and so on, and the learner can rename it at any time. Young children can start without typing.

15. Auto-approval (owner, 2026-12-24): "Go with auto approved for you and the application agent and coordinate both your work." Claude takes the option it recommends, without waiting, and writes it here as "auto-approved", so the owner can review it and change it. Pushing, buying parts and ordering boards still need the owner's own word.
16. Phone page (auto-approved, 2026-12-24): a third choice in "New project", next to Picture mode and Block mode. Its buttons can use the Block mode blocks for moving, servos, faces, sound, control, sensors, numbers and variables, but not the start blocks (a button has "when pressed" and "when let go") or the Serial Monitor. The page works from the Launcher (D-028 point 66).
17. Projects (auto-approved, 2026-12-24): renaming a project also renames its file. A project can be copied, and deleted after "Are you sure?"; a deleted project goes to the computer's recycle bin. The project's `board` value is `mihawk-hub`.
18. Pause (auto-approved, 2026-12-24): no extra button. Pressing Step while the blocks run stops them after the current block, and each press then does one more.
19. Hub updates (auto-approved, 2026-12-24): "Later" is possible, unless the app and the hub no longer understand each other. "Restore hub" is in Settings. The notice about a new app version is a bar at the top of the projects screen that can be closed.
20. Arabic font in the app (auto-approved, 2026-12-24): Cairo (SIL Open Font License 1.1), shipped inside the app, for Arabic letters only. Its licence is checked before it is added (D-002).
21. Drawn and written by the app agent (auto-approved, 2026-12-24): the ten small face pictures and four value pictures in Picture mode, the message bar at the top, the window with "Disconnect", and that melodies also record the silence between notes. The English and Arabic sentences are used as they are; the owner can still change any of them.
22. First save (auto-approved, 2026-12-24): right after the compiler files are installed, the app compiles a small program in the background, with the small text "Getting ready…", so the learner's first save is as fast as later ones.
23. The hub's language files (auto-approved, 2026-12-24): the app puts them on the card together with the pictures, when it connects over USB (D-028 point 58).
24. The small face pictures in Picture mode (point 21) are approved (owner, 2026-12-24).
25. No Arabic in version 1 (owner, 2026-12-24). The English version is finished first, with all its features, and no more time goes into Arabic until then. The Arabic text and the mirrored screens made so far stay in the repository as drafts, and learners can't choose them. New features get English text only. Layouts stay ready for right-to-left languages (D-016). Points 20 and 21 stay for later.
26. Restore hub and hub updates (auto-approved, 2026-12-24): they write the start program, the partition table, the start choice and the Launcher. They keep the learner's program, the hub's settings and the card, so "Restore hub" starts without "Are you sure?". The app's window can't be closed while the hub is being written.
27. Programs and files on the hub (auto-approved, 2026-12-24): the screen opens from the window behind the hub's name, over USB or Wi-Fi, not Bluetooth. Over USB it ends a program that is running on the hub. `slots` and `system` can be opened but not renamed or deleted, and nothing in `system` can be changed. A whole program can be downloaded as one zip and put back. It replaces the same project's program without asking, like "Save to robot". A zip that isn't a program is refused before the hub is touched.
28. Test drive (auto-approved, 2026-12-24): a card in Settings, over every connection. The robot drives for 2 seconds, and the learner types 5 to 500 cm.
29. New app version (auto-approved, 2026-12-24): the app asks GitHub once at each start and says nothing without internet. App releases must be tagged like `v1.2.0`. The bar says "Ask a grown-up to download it", and its button opens the release page.
30. Licences in the app (auto-approved, 2026-12-24): a "Licences" button in Settings shows the licence texts of our libraries and fonts, and where the source of the GPL tools is (D-002). It must be built before the first installer.
31. The project file is not copied to the card (auto-approved, 2026-12-24). The card gets only the finished program or page.

**Not decided yet:** the app's icon.

**Not decided yet:** whether the installer needs a USB driver on Windows; it depends on the ESP32-S3 board (D-004).
