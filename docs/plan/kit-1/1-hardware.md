# Kit 1, Step 1: Hardware

Kit 1 is the Core kit (ages 6–8), and every learner starts with it (D-017, D-003). The hub built here is the same hub used in every later kit. It must already be capable enough for Kit 4, while staying simple enough for Kit 1 (D-017).

## 0. Order of work (D-027)

- [ ] Parts list: check local stores and write `parts.md` in this folder, with each part's name, store, link and price. Only stores in Egypt, Alexandria first (Makers Electronics), never foreign stores. The owner confirms it.
- [ ] Schematics in KiCad, after the parts list is confirmed. The owner reviews them. Approved by the owner (D-027, 2026-12-23): the hub in `hardware/carrier/` (three boards) and the face module in `hardware/face-module/`, each with a PDF. Left: the protection board wake-up question (D-009), and the module footprints.
- [ ] Order all the parts and the hub boards together, at one time, and test on them (D-004, owner, 2026-12-24; this replaces buying samples first). Nothing is ordered until the owner says so. When they arrive, measure each main module's size and pin positions and check its pin order before soldering (D-027). Testing uses the owner's own cells, charger and multimeter.
- [ ] PCB layout: try different versions for the best size and shape, after the schematics are approved. The owner reviews them. First draft drawn (2026-12-23): boards 1 and 2 at 60 × 95 mm, board 3 at 60 × 50 mm, two-sided, picture in `hardware/carrier/preview/pcb-draft.png`. Left: the owner's review, and checking the part sizes in `hardware/part-sizes.md` on the samples (D-027).
- [ ] Single-layer version (D-027, 2026-12-23): jumper boards under one wide carrier, the modules plugged in on top, and a small top board in the lid (3 buttons, face socket) on a 10-wire cable. The four-board draft is rejected. Layout draft drawn (2026-12-23) in `hardware/carrier/single-layer/`: carrier and one jumper board of 116 × 101 mm, top board 50 × 40 mm. The owner keeps it as version 1 (git tag `hub-wide-v1`) and wants a smaller version 2, with the I²C ports on the right side after the wide port. Left: version 2, the owner's review, the schematic, and the sizes on samples.
- [ ] Hub version 2 layout (D-027, 2026-12-23): about 120 × 76 × 56 mm, single-layer carrier and lower board with the pins between them in strips, a small top board, the ESP32 antenna in an empty corner, and two 18650 cells in plastic holders with no board or module beside them. Draft drawn (2026-12-24) in `hardware/carrier/single-layer-v2/`: two boards of 70 × 114 mm, all tracks fit, circuit checked in the copper. Approved by the owner (2026-12-24); this is the version to build. Schematic drawn (2026-12-24) in the `schematic/` folder there: every connection matches the boards. Left: the owner's review of the schematic, the top board's place, and the part sizes on samples.
  - [x] New ESP32 and Nano pin map to simplify the wiring; the ports keep their places and jobs. Approved by the owner (D-027, D-004, 2026-12-24): `hardware/carrier/single-layer-v2/pin-map.md`.
  - [ ] Test the screen and microSD speed on the new SPI pins *(verify by testing)* (D-004, 2026-12-24).
- [ ] The carrier has pins and the lower board has sockets, so the boards pull apart for repair (D-027, 2026-12-24). Check that the sockets fit around the parts, and the hub height with them. Pin places for the ESP32-S3 board: 86 pins in 20 strips and 3 single pins, approved (D-004, 2026-12-24). Left: test the fit on samples.
  - The full 21 mm pins stay, not cut: the boards sit about 14 mm apart and the hub is about 61 mm high (D-027, owner, 2026-12-24). Left: measure it on samples.
  - [ ] Tight places on the version 2 boards *(verify by testing the fit, before soldering)*. Checked in KiCad (2026-12-24): no short circuits and no tracks too close together. KiCad still warns that parts stand close to each other. Measured with the drawn part sizes and 2.54 mm pin sockets, on the lower board:
    - the sockets beside R23 and R31 have only 0.04 to 0.07 mm of space, so put these two resistors in first and flat;
    - the battery wire P+ (WP) is beside the ground pin P4: 0.61 mm between their metal pads, which KiCad's rules allow. Keep the wire insulated down to the board, and check with a multimeter that solder doesn't join the two before a battery goes in;
    - the screw at hole H2 has 3.28 mm from its middle to the nearest socket, so its head can be 6 mm wide at most, with no washer.
- **Not decided yet:** which pin and socket strips join the carrier and the lower board; the exact place of the top board, the cable plug guide and how the cable is held (D-027).
- [ ] Links X and Y use the same 21 mm pin strip as link Z: 50 pins in total, so two strips per hub (D-027, 2026-12-23). Test that they reach far enough into the sockets on board 1, and that the tall capacitors on board 1 fit under board 2 *(verify by testing)*.
- [ ] 3D models in Sculta, after the owner approves the PCB layout. The case waits for the owner's word (D-027, 2026-12-24).
- **Not decided yet:** who makes the PCB, and how the first prototype is built.

## 1. Hub brain

- [ ] Main board: an ESP32-S3 board with 16 MB flash and 8 MB PSRAM (N16R8), 475–490 EGP (D-004, changed 2026-12-24; was the classic ESP32 30-pin board, 325 EGP).
  - [ ] Check its chip, memory, size and pins when it arrives with the full order (D-004, 2026-12-24). **Not decided yet:** which store.
  - [x] New pin map for the S3 and the hub board for it, approved by the owner (2026-12-24): in `hardware/carrier/single-layer-v2/pin-map.md`, with the circuit and both boards (2026-12-24). KiCad finds no short circuits and no gaps that are too small. Every signal line is complete. 86 pins join the two boards, in 20 strips and 3 single pins (73 pins, 17 strips and 1 single pin before). The check on a real board is a separate item.
  - [x] Change the schematic and the hub version 2 boards to the new board and pins (2026-12-24).
  - [x] The ground is complete on our own boards (D-004, 2026-12-24). It was in five pieces, joined only inside the plug-in modules. Four short insulated wires on the parts side now join them: 1 and 2 on the upper board, 3 and 4 on the lower board (`preview/10-ground-wires.png`). Checked in KiCad on the final files: one ground piece, no short circuits, no gaps that are too small.
  - [ ] When the first boards are built: solder the four ground wires before the modules, and check that wires 2, 3 and 4 fit beside and under the parts next to them.
  - [ ] Check the pins, size and USB ports on a real ESP32-S3 board. Don't order the hub boards before this (D-004).
- [ ] Carrier board: our own open-source carrier, with the ESP32 board plugged into it. The carrier provides the keyed ports, power, buttons and feedback. A fully custom PCB may come later (D-004).
- [ ] Helper board: an Arduino Nano (ATmega328P, 5 V, 16 MHz), plugged into header sockets on the carrier, so it can be swapped if a wiring mistake damages it (D-006, 2026-12-23; was a DIP chip in a socket). Listing: ElectroHub Nano, CH340, USB-C, 195.00 EGP; confirm the chip is an ATmega328P before buying in bulk. The case covers its USB port; take the Nano out of its socket before using that port (D-006, 2026-12-23). **Not decided yet:** the firmware board setting and the bootloader. It runs our own fixed firmware, and kids never program it (D-004, D-006).
- [ ] Job split (D-004):
  - **The ESP32 runs:** the round screen, the microSD card, Wi-Fi, Bluetooth, web pages, the kid's program and live mode, the MPU6050, the MX1508 motors and the buzzer. The buttons use an ESP32-S3 pin that measures voltage while Wi-Fi is on.
  - **The ATmega runs:** the 5 V sensor ports, the servo sockets and the Kit 3 speed sensors (hardware interrupts). It also protects the ESP32 from kids' wiring mistakes.
- [ ] The ESP32 must be able to reprogram the ATmega by ISP, over the shared SPI wires plus one reset pin (D-014 stack 9).
- [ ] Two resistors on the Nano's answer wire (D12, MISO) lower its 5 V to about 3.3 V for ESP32-S3 pin 10; values from the schematic (D-006, 2026-12-23).
- [ ] One 330 Ω resistor on each of the other two update wires (MOSI, SCK), to protect the ESP32 if a new Nano sends 5 V on them (D-006, 2026-12-23).
- [ ] Test the Nano update: the ESP32 updates it reliably, and the voltage on ESP32-S3 pin 10 stays at or below 3.3 V *(verify by testing)* (D-006).
- [ ] Check the approved pin map (D-004, changed 2026-12-24 with hub version 2) against the real board's pinout image and datasheet, when the full order arrives and before soldering. Bring any change back to the owner.
  - ESP32-S3:
    - SPI: SCK 18, MOSI 9, MISO 10.
    - Screen: CS 8, DC 40, backlight 42. microSD: CS 13.
    - Wide port: CS 21, DC 11, second CS 47.
    - Nano reset 16, "new event" line 15. I²C: SDA 1, SCL 2.
    - Motor A: 17, 38. Motor B: 41, 39. Buzzer: 12.
    - Hub power check 6, buttons 7, face detect 5. Spare: 4, 14.
  - ATmega328P:
    - Port signal 1: port 1 = A1, port 2 = A3, port 3 = A2, port 4 = A0.
    - Port signal 2: D2 (software PWM), D3, D5, D6.
    - Port 5: D9, D10.
    - Servos: servo 1 = D4, servo 2 = D7.
    - I²C: A4, A5.
    - Event line: D8.
    - ISP: D11–D13.
    - 16 MHz crystal (on the Nano board).
    - Battery cells: A7 = the point between the cells, A6 = the total (D-009).

## 2. Ports and connectors (D-006)

- [ ] **5 sensor ports** (JST XH 4-pin, side-entry S4B-XH-A-1: VCC, GND, signal 1, signal 2; was Grove, D-006 2026-12-23), at 5 V, on the ATmega:
  - Ports 1–4: signal 1 is analog or digital; signal 2 is digital with PWM.
  - Ports 1 and 2 can also count fast pulses on signal 2 (hardware interrupts).
  - Port 5 is digital only (no analog), using the ATmega's spare pins.
- [ ] **2 I²C ports** (JST XH 4-pin, side-entry S4B-XH-A-1) on the shared I²C bus, for Kit 3 and Kit 4 I²C devices and the Uno link. They need level shifting (5 V devices vs the 3.3 V ESP32) (D-020).
- [ ] Level shifting between the ESP32 (3.3 V) and the 5 V side: one 4-channel converter module from FUT for SDA, SCL, the event line and the Nano reset (D-006, 2026-12-23).
- [ ] Check on a sample that the converter has 4 two-way channels *(verify by testing)* (D-006).
- [ ] **1 wide expansion port** (10-pin, keyed by the case opening, 3.3 V and 5 V) on the ESP32's SPI bus, for the touch screen and the RC522. The MAX7219 uses the sensor ports instead (D-006, 2026-12-23). Pin order: 1 = 3.3 V, 2 = 5 V, 3 = ground, 4 = ground, 5 = SCK, 6 = MOSI, 7 = MISO, 8 = CS, 9 = DC, 10 = CS2 (D-006, 2026-12-23).
- [ ] **2 servo sockets** (standard 3-pin, in a keyed holder), on the ATmega.
- [ ] **2 motor sockets** (JST-XH 2-pin, side-entry S2B-XH-A-1), from the MX1508.
- [ ] **USB-C** (code upload only) and the **microSD slot**, on the ESP32 (D-006, D-009).
- [ ] Port identification:
  - colour-coded sockets (sensor ports blue, I²C ports yellow);
  - matching colour dots on device housings;
  - icon labels on the case (numbers 1–5, a chain icon for I²C).
- [ ] Port rules: ports 1–4 take every sensor module; the speed sensors need port 1 or 2; port 5 has no analog.

## 3. Built into the hub

- [ ] 3 buttons: left, OK, right (D-018). OMRON 12 × 12 × 7.3 mm through-hole buttons with 13 mm snap-on colour caps (2026-12-23). Cap colours: **Not decided yet**.
- [ ] Test that the button caps stay on when children pull at them *(verify by testing)* (D-018).
- [ ] Buzzer (D-018), on the ESP32 (D-004): passive, 5 V, 12 mm, on a short wire that plugs onto pins on the hub board (D-018, 2026-12-23).
- [ ] Buzzer driver: a transistor between the ESP32 pin and the buzzer; parts chosen in the schematic (D-018). A resistor holds pin 12 low while the ESP32 starts (D-004, 2026-12-23).
- [ ] Test that the buzzer plays clear notes and is loud enough through the case opening *(verify by testing)* (D-018).
- [ ] MPU6050 (GY-521), read by the ESP32 (D-004, D-018). Wire its AD0 pin high so it uses I²C address 0x69, avoiding a clash with the Kit 4 DS3231 at 0x68 (D-021).
- [ ] MX1508 motor driver, running from the battery (D-018, D-009).
  - [ ] Test that the wheels stay still while the hub starts *(verify by testing)*. ESP32-S3 pin 39 (right motor) is pulled up weakly until the firmware runs. By the datasheets the MX1508's own 12 kΩ pull-down keeps it at about 0.7 V, just below its 0.8 V limit for "off" (2026-12-24).
- [ ] microSD card slot (D-021, D-006): the small 3.3 V module from FUT, on the 3.3 V line, with its 6-pin header soldered on (D-021, 2026-12-23).
- [ ] Test the card and the screen together on the shared SPI bus, and check that a child can reach the card through the case slot *(verify by testing)* (D-021).

## 4. Power (D-009)

- [ ] 2 × ordinary (unprotected) 18650 cells in series (2S) (D-009, 2026-12-23).
- [ ] Battery protection on the hub board: each cell watched on its own (over-discharge, short circuit), with no surface-mount parts (D-027). Two 1-cell holders, whose wires give the connection between the two cells (D-009, 2026-12-23), for now: this may change when the 3D case is designed. Listing: the Makers 18650 Battery Holder 1-Slot, 8.00 EGP each. The current its wires can carry isn't stated; how to check it: **Not decided yet**. Cell model: chosen by the owner before kit assembly. Part: the Makers BMS 2S 8 A module, 30.00 EGP (B−, BM, B+ to the cells; P+, P− to the hub). Its over-discharge voltage is checked on the bench.
- [ ] Find out whether the protection board gives power as soon as the cells go in, or stays off until a charger wakes it (the hub has no charger). How to check it, and what to do if it locks: **Not decided yet** (D-009).
- [ ] Battery door: a coin-screw door, opened by an adult with a coin or the kit screwdriver.
- [ ] Charging happens outside the hub, in an external 2-slot USB Li-ion charger with separate charging per slot. The charger is included in the Core kit. **Not decided yet:** the charger model. The owner chooses the model when making the contract with the kit provider (D-009, 2026-12-24).
- [ ] No USB desk power: the hub always runs from its battery. A 1N5817 diode between the 5 V logic line and the ESP32 board's 5 V pin stops the board's USB 5 V from back-feeding the carrier's 5 V rail (D-009, 2026-12-23).
- [ ] Test the diode: the ESP32 board's current stays well below 1 A, and its voltage stays steady with Wi-Fi on *(verify by testing)* (D-009).
- [ ] Hub power check: two 100 kΩ resistors from the 5 V logic line to ESP32-S3 pin 6, so the ESP32-S3 knows when the hub is switched off and it runs from USB only (D-009, 2026-12-23).
- [ ] Test the hub power check: with USB connected and the hub off, measure the leakage into the Nano and the voltage on the 5 V line, with the screen and card idle and in use; ESP32-S3 pin 6 still tells on from off *(verify by testing)* (D-009).
- [ ] Built-in safety parts:
  - reverse-battery protection: one SUP75P05-08 MOSFET between the protection module's output and the rest of the hub, plus one resistor (value from the schematic) (D-009, 2026-12-23);
  - a resettable fuse: one RUEF500, 5 A (D-009, 2026-12-23);
  - a main on/off switch: the red 3-pin rocker switch, 6 A, recessed in the case wall (D-009, D-022, 2026-12-23);
  - a low-battery warning on screen;
  - automatic shutdown before the cells are too empty.
- [ ] Protection must cover over-discharge, short circuit and reverse insertion. No balancing BMS is needed, because each cell is charged on its own.
- [ ] The battery holders physically stop a cell going in backwards, because the MOSFET doesn't protect the protection module or the wires that read each cell (D-009, 2026-12-23). The chosen holder doesn't do this by itself. How it is done: **Not decided yet** (proposed: a 3D-printed ring at the + contact, with button-top cells only).
- [ ] Test the fuse and the switch: run the hub at full load for a while and measure the battery current; the fuse doesn't cut off and the switch stays cool *(verify by testing)* (D-009).
- [ ] Test reversed cells: one cell reversed, then both, using a current-limited supply instead of real batteries *(verify by testing)* (D-009).
- [ ] Per-cell reading on the ATmega: the point between the cells and the total, each through a voltage divider, on the Nano's A6 and A7, so the firmware acts on the weakest cell (D-009, 2026-12-23). These two pins are the only battery reading; the ESP32-S3's pin 6 is not used for the battery (D-009, 2026-12-23).
- [ ] No hardware cut-off circuit: the automatic shutdown is done by the firmware (D-009).
- [ ] Voltage supplies:
  - a 5 V power line for the servos: its own MINI560 fixed 5 V, 5 A module from RAM (D-009, 2026-12-23);
  - a separate small 5 V logic line for the ESP32, ATmega and sensors, so motor and servo surges can't reset the brain: the MINI560 fixed 5 V module from RAM (D-009, 2026-12-23);
  - 3.3 V from the ESP32 board's own regulator, for the screen, microSD and MPU6050 (and later the RC522 and touch screen);
  - the MX1508 runs straight from the battery, with motor speed limited in software so the TT motors average no more than about 6 V.
- [ ] Test the 5 V servo supply: a steady 5 V at 3 A with 6.4 V input, and the module's heat *(verify by testing)* (D-009).
- [ ] Test the 5 V logic supply: a steady 5 V at 6.4 V input with Wi-Fi, the screen and the sensors running, and measure the total current *(verify by testing)* (D-009).
- [ ] Power requirements from later kits, to cover now (the hub is shared):
  - Kit 3: about 2–3 A peak at 5 V for 6 servos (D-020);
  - The Kit 4 pump, fan and LED ring do not use the hub's power: they have a separate Kit 4 power supply (D-021).
- [ ] Battery safety extras: a plastic storage case for spare cells, and a battery safety card for parents.

## 5. Face module (D-022)

- [ ] 1.28″ round colour screen (GC9A01) in its own small housing, with a clear window and grid mounting holes (D-018, D-022).
- [ ] It docks directly into a socket on the hub's front, or connects through a short keyed extension cable (about 15–20 cm) to the same socket.
- [ ] Connector: a plain 2×4 pin connector, 2.54 mm, one port for both docking and the cable. Female header on the hub, male header on the face module (D-022, 2026-12-23). A magnetic pogo version may come later.
- [ ] 3D-printed shell around the connector: one cut-off corner so it fits one way only, a rim that protects the pins, and a grip on each cable plug. Exact shape: **Not decided yet**; test it with a printed sample.
- [ ] Extension cable: 8 male-to-female ribbon jumper wires, 20 cm, with a 2×4 plug housing at each end (pins at the hub end, holes at the face end).
- [ ] What holds the face and the cable in place (clips or magnets): **Not decided yet**. Straight or angled headers: **Not decided yet**.
- [ ] The 8 wires: SCK, MOSI, CS, DC, backlight, detect, power and ground. The screen resets itself on the module when power arrives, so the old RESET wire becomes the detect wire (D-022).
- [ ] Face detection on ESP32-S3 pin 5. The face module joins the detect wire to ground (D-022).
- [ ] Automatic power switch on the hub board: the face port gets 3.3 V only while a face is plugged in, after a short delay. Parts: S8550, 2 × 330 Ω, 10 kΩ, 100 µF (D-022, 2026-12-23).
- [ ] A 100 Ω series protection resistor on each of SCK, MOSI, CS, DC and backlight (D-022).
- [ ] Test the switch on a breadboard: the screen's current, the voltage lost in the switch, and the length of the delay. Then confirm the part values in the schematic *(verify by testing)*.
- [ ] Test the screen's SPI clock over the cable; it may need to run slower *(verify by testing)*.
- [ ] A dust cover for the hub's front socket, for when the face is on a cable.
- [ ] Window: 2 mm clear laser-cut acrylic. The owner sources the acrylic from a shop they know (D-027).

## 6. Hub case (D-022)

- [ ] A laser-cut version (stacked acrylic or plywood layers).
- [ ] A 3D-printed version: we create the models, and the engineering team reviews them, fixes them and chooses the method and material.
- [ ] Kid-friendly details: rounded edges and corners, a recessed power switch, and high-contrast colour backgrounds behind the port labels.
- [ ] The case covers the Nano's USB port (D-006).
- [ ] Layout, updated (D-022, 2026-12-23); it replaces the first layout below where they differ:
  - the face docks on the top;
  - all motor ports on one side, all sensor ports on the other side;
  - the USB-C, on/off switch and microSD openings go where the boards need them;
  - several PCBs joined with pin headers are allowed;
  - three stacked boards: 1 power and ports, 2 brains, 3 face and buttons;
  - LEFT: 5 sensor and 2 I²C ports. RIGHT: 2 motor ports, 2 servo ports, wide port. BACK: USB-C, microSD, on/off switch. TOP: face, buttons, buzzer. BOTTOM: battery door. FRONT: empty. LEFT and RIGHT are the robot's own;
  - the screen on the top reads from the BACK, with the buttons below it, towards the BACK (left, OK, right from the robot's LEFT to its RIGHT).
- [ ] Side connectors: S2B-XH-A-1 for the motors, angled 1-row pins for the servos, angled 2 × 5 pins for the wide port (D-022, 2026-12-23).
- [ ] The case opening for the wide port stops the plug going in backwards (D-022, D-006). Its shape: **Not decided yet**.
- [ ] Test the 21 mm pins between boards 2 and 3: they reach far enough into the female header across the gap of about 16 mm *(verify by testing)* (D-022).
- [x] Split the approved schematic over the three boards and add the board-to-board pin headers. The owner reviews it (D-022, D-027). Drawn (2026-12-23) in `hardware/carrier/board-1-power-ports/`, `board-2-brains/` and `board-3-face-buttons/`, each with a PDF. Approved by the owner (2026-12-23), including the pin order of the three links (X and Y, 18 pins each, between boards 1 and 2; Z, 14 pins, between boards 2 and 3).
- [ ] Layout, first version (hub upright, face docked on the front):
  - **Front:** the face module socket (or the dust cover).
  - **Top:** the 3 buttons and the buzzer opening.
  - **Left and right sides:** the 5 blue sensor ports and the 2 yellow I²C ports.
  - **Back:** the wide expansion port, 2 servo sockets and 2 motor sockets.
  - **Back, lower edge:** USB-C, the microSD slot and the recessed power switch.
  - **Bottom:** the coin-screw battery door, grid holes and snap pins for mounting.
  - **Batteries:** the two cells sit under the hub board, next to the bottom battery door (D-022, 2026-12-23).

## 7. Building system (D-005)

- [ ] A hybrid base chassis that holds the hub, battery and motors.
- [ ] An opening in the chassis under the hub's battery door, so the cells can be changed without taking the hub off (D-022, 2026-12-23). Its size: **Not decided yet**.
- [ ] A Technic-compatible hole grid on its top and sides (8 mm pitch, cross axles, snap pins), so no screws are needed for ages 6–8.
- [ ] Every part is published for laser cutting (flat parts) and 3D printing (joints, brackets, housings).
- [ ] Printed parts need tight tolerances to fit brick parts. We say "compatible with popular brick systems" and never use the LEGO name.
- [ ] Wheels: 2 × 65 mm TT wheels with rubber tyres, plus a ball caster. Technic-compatible hub adapters are published as printable files, not kit parts (D-018).
- [ ] All 10 Kit 1 robots build on the same chassis (D-018).

## 8. Sensor housings and cables (D-006)

- [ ] Each sensor module sits in our own clip-on housing (3D-printed or laser-cut), with a JST XH 4-pin socket built in (side- or top-entry: **Not decided yet**).
- [ ] Kids can open the housing to see the real module (this is used in the "what's inside" lesson, D-018).
- [ ] 2 × JST XH 4-pin cables, female to female, 30 cm, one per Kit 1 sensor (D-018, D-006).
- [ ] No USB-C cable in the kit. The lessons say a data-capable USB-C cable is needed (D-018).

## 9. Kit 1 contents (D-018, D-009)

- [ ] Hub with the face module, 3 buttons, buzzer, MPU6050 and MX1508.
- [ ] 2 × TT gear motors without encoders (D-007).
- [ ] 2 × MG90S servos (metal gears).
- [ ] HC-SR04 ultrasonic distance sensor (classic 5 V version).
- [ ] One 1-channel TCRT5000 line sensor (edge following; was 2-channel, D-018 2026-12-23). It uses signal 1 (A) of its sensor port (D-028) and connects directly at 5 V with no level shifting. Part: Makers TCRT5000 line follower sensor, 30.00 EGP (digital output, sensitivity knob).
- [ ] 2 × JST XH 4-pin cables, with sensors in clip-on housings.
- [ ] Hybrid base chassis, 2 × 65 mm TT wheels and a ball caster.
- [ ] 2 × 18650 cells, the external 2-slot charger, the storage case and the battery safety card.
- [ ] A microSD card, formatted FAT32. The owner buys the cards later, in bulk; they may be 1–2 GB (D-018, 2026-12-23).
- [ ] A small screwdriver, for the line follower's sensitivity knob.
- [ ] Not in Kit 1: an RGB LED module or a touch sensor.
- [ ] **Not decided yet:** prices and the bill of materials (owner, D-010).
