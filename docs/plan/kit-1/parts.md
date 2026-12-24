# Kit 1 parts list

Status: **draft, waiting for the owner to confirm** (D-027).

Every part comes from a store in Egypt, never a foreign store. For now a store in Alexandria or in Cairo is equally fine (D-027, 2026-12-23). Prices are in EGP and were checked on 2026-12-22 (RAM and FUT added the same day), so they may have changed. "In stock" is what the store's site showed that day.

Stores used:
- **Makers**: Makers Electronics, 158 El Horreya St., Ibrahimia, Alexandria. https://makerselectronics.com
- **ElectroHub**: ElectroHub, an online store based in Alexandria. https://electrohub-eg.com
- **RAM**: RAM Electronics, 32 El Falaky St., Bab El Louk, Cairo. https://www.ram-e-shop.com
- **FUT**: Future Electronics Egypt, Abbaseya, Cairo. https://store.fut-electronics.com
- Where another store is cheaper, its price is noted next to the current pick.
- **Free Electronic**: 21 Youssef El-Gendy St., Bab El Louk, Cairo. https://free-electronic.com
- Also checked, with none of the missing parts found: Adel Elsamman Electronics (Raml, Alexandria, https://www.adel-elsamman.com, 409 products, mostly programmers and car-computer parts), Spark (https://spark-e-shop.com), Ampere Electronics (Cairo, https://ampere-electronics.com), Baymax (https://www.baymax-estore.com), Flux Electronix (Cairo, https://fluxelectronix.com).
- Not checked: Lampatronics (Cairo, https://lampatronics.com) blocks automated reading. Foreign marketplaces that ship to Egypt (for example Fruugo, Ubuy) are not used (D-027).
- No other Alexandria store with an online shop was found.

Except for the face port (section 2), resistors, capacitors and other small parts are listed after the schematic, because their values come from it.

Each part is marked:
- **Found**: the part named in the decisions is in stock.
- **Choose**: the decisions don't fix the exact model or rating, so the owner picks one of the options.
- **Not found**: none of the stores checked has it in stock.

## 1. Hub brain (D-004, D-006)

The DIP ATmega328P, its socket, the 16 MHz crystal and its two 22 pF capacitors were dropped on 2026-12-23: the Arduino Nano replaces them (D-006).

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| ESP32-S3 board, N16R8 (16 MB flash, 8 MB PSRAM), USB-C | 1 | RAM | 475.00 | To confirm | https://www.ram-e-shop.com/shop/kit-esp32-s3-1n16r8-wroom-1-esp32-s3-1n16r8-wifi-bluetooth-5-0-ble-mesh-development-board-9280 | Found (D-004, 2026-12-24). Ordered together with all parts and the hub boards. Store: Not decided yet. Other: Future Electronics, 490.00, https://store.fut-electronics.com/products/esp32-s3-devkitc-1-copy |
| ~~ESP32 dev board, 30-pin, CP2102, USB-C~~ | — | Makers | 325.00 | In stock | https://makerselectronics.com/product/esp32-development-board-wifi-and-blu/ | Replaced by the ESP32-S3 (D-004, 2026-12-24) |
| Arduino Nano, CH340, USB-C | 1 | ElectroHub | 195.00 | In stock | https://electrohub-eg.com/product/arduino-nano-with-ch340-uploader-usb-type-c/ | Found (owner's choice, D-006 2026-12-23). The page does not name the chip: confirm it is an ATmega328P with A6 and A7 before buying in bulk |
| Nano update wire: resistors that lower 5 V to 3.3 V | 2 | — | — | — | — | Listed in section 5a (D-006, 2026-12-23) |
| Female header sockets for the Nano (2 × 15-pin) | 2 | — | — | — | — | Listed in section 5a |

## 2. Face module (D-022)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| 1.28″ round TFT, GC9A01, 240×240, SPI, 8-pin | 1 | Makers | 300.00 | In stock | https://makerselectronics.com/product/tft-spi-interface-lcd-module-1-28-in/ | Found (the page states the GC9A01 driver) |
| Face port on the hub: female pin header, 2×4, cut from a 2×40 strip | 1 (about 8 per strip) | Makers | 10.00 per strip | In stock | https://makerselectronics.com/product/pin-headers-female-2-54mm-2x40-pin-straight-black-11mm/ | Found (owner's choice, D-022 2026-12-23). Straight or angled: **Not decided yet** |
| Face module connector: male pin header, 2×5, cut to 2×4 | 1 | Makers | 1.25 | In stock | https://makerselectronics.com/product/pin-headers-male-2-54mm-2x5pin-straight-black-11mm/ | Found (owner's choice, D-022 2026-12-23) |
| Face cable plug housing, 2×4, 2.54 mm | 2 | Makers | 1.00 | In stock | https://makerselectronics.com/product/2-54mm-crimp-connector-housing-2x4pin/ | Found (owner's choice, D-022 2026-12-23). Test one with both male and female wire ends before buying in bulk. RAM: 2.00 |
| Face cable wires: male-to-female ribbon jumpers, 20 cm | 8 of a 40-wire set | ElectroHub | 30.00 per set | In stock | https://electrohub-eg.com/product/40-pin-female-to-male-dupont-jumper-wire-ribbon-cable-20cm/ | Found (owner's choice, D-022 2026-12-23). One set makes 5 cables. RAM: 35.00 |
| Printed shell for the hub port, the face module and both cable plugs | 1 set | Our own 3D print | — | — | — | Shape: **Not decided yet** (D-022) |
| Face power switch: S8550 PNP transistor, TO-92 | 1 | Makers | 1.50 | In stock | https://makerselectronics.com/product/s8550-pnp-transistor/ | Found (owner's choice, D-022 2026-12-23). On the hub board |
| Face power switch: 330 Ω resistor, 0.5 W | 2 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-330%cf%89-0-5w-through-hol/ | Found (owner's choice, D-022 2026-12-23). Starting value, confirmed in the schematic |
| Face power switch: 10 kΩ resistor, 0.5 W | 1 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-10k%cf%89-0-5w-through-hol/ | Found (owner's choice, D-022 2026-12-23). Starting value, confirmed in the schematic |
| Face power switch: 100 µF 10 V capacitor | 1 | Makers | 0.50 | In stock | https://makerselectronics.com/product/capacitor-100uf-10v/ | Found (owner's choice, D-022 2026-12-23). Sets the delay. Starting value, confirmed in the schematic |
| Face signal protection: 100 Ω resistor, 0.5 W | 5 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-100%cf%89-0-5w-through/ | Found (owner's choice, D-022 2026-12-23). Starting value, confirmed in the schematic |

## 3. Built into the hub (D-018, D-004)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| MPU6050 module, GY-521 | 1 | ElectroHub | 110.00 | In stock | https://electrohub-eg.com/product/gy-521-mpu6050-6-axis-gyroscope-accelerometer-module/ | Found (Makers: 115.00, out of stock; RAM: 175.00; FUT: 180.00) |
| MX1508 dual motor driver module | 1 | Makers | 45.00 | In stock | https://makerselectronics.com/product/mx1508-dual-channel-dc-motor-driver/ | Found |
| microSD slot: small 3.3 V SPI module, 6-pin header included (not soldered) | 1 | FUT | 65.00 | In stock | https://store.fut-electronics.com/products/micro-sd-card-module-3-3v-spi-interface | Found (owner's choice, D-021 2026-12-23) |
| Buzzer: passive, 5 V, 12 mm, on a short wire with a 4-pin plug | 1 | Makers | 15.00 | In stock | https://makerselectronics.com/product/passive-buzzer-for-pc-motherboard-5v/ | Found (owner's choice, D-018 2026-12-23). Its driver transistor and small parts are listed with the schematic |
| Buzzer pin: resistor that holds ESP32 pin 12 low at start-up | 1 | — | — | — | — | Listed in section 5a (D-004, 2026-12-23) |
| Hub button: OMRON tactile, 12 × 12 × 7.3 mm, 4-pin, through-hole, square top | 3 | Makers | 3.50 | In stock | https://makerselectronics.com/product/omron-tact-button-switch-12x12x7-3mm/ | Found (owner's choice, D-018 2026-12-23). |
| Hub button cap: round, 13 mm, snap-on, for a square top | 3 of a 5-pack | Makers | 5.00 per pack | In stock | https://makerselectronics.com/product/push-button-cap-for-square-top-5-pcs/ | Found (owner's choice, D-018 2026-12-23). 3 packs cover 5 kits. Colours: **Not decided yet** |

## 4. Power (D-009)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| 18650 cells | 2 | — | — | — | — | The owner chooses the model before kit assembly; protection: the BMS 2S 8 A module in 4a (D-009) |
| 18650 holder, 1 cell, 75 × 21 × 18 mm, 15 cm wires | 2 | Makers | 8.00 | In stock | https://makerselectronics.com/product/18650-battery-holder-1-slot/ | Found (owner's choice, D-009 2026-12-23), for now: may change with the 3D case. It doesn't stop a backwards cell; how that is done: **Not decided yet** |
| 2-slot USB charger, option A: GENPRO G86C2, USB-C cable, separate slots | 1 | Makers | 99.00 | In stock | https://makerselectronics.com/product/genpro-g86c2-2-slot-smart-18650-li-i/ | Choose (owner's item, D-009). The page says the two slots charge independently |
| 2-slot USB charger, option B: GENPRO G86U2, built-in USB cable | 1 | Makers | 119.00 | In stock | https://makerselectronics.com/product/genpro-g86u2-2-slot-smart-18650-li-i/ | Choose |
| 5 V servo supply: a second MINI560 step-down module, fixed 5 V, up to 5 A, 30 × 18 mm | 1 | RAM | 55.00 | In stock | https://www.ram-e-shop.com/shop/dc-dc-110-5v-dc-dc-5v-5a-step-down-voltage-converter-5a-mini560-5v-20vdc-to-fixed-output-5v-5a-sku-dc110-9206 | Found (owner's choice, D-009 2026-12-23). Only for the servos |
| 5 V logic supply: MINI560 step-down module, fixed 5 V, up to 5 A, 30 × 18 mm | 1 | RAM | 55.00 | In stock | https://www.ram-e-shop.com/shop/dc-dc-110-5v-dc-dc-5v-5a-step-down-voltage-converter-5a-mini560-5v-20vdc-to-fixed-output-5v-5a-sku-dc110-9206 | Found (owner's choice, D-009 2026-12-23) |
| Resettable fuse: RUEF500, 30 V 5 A, through-hole | 1 | Makers | 7.50 | In stock | https://makerselectronics.com/product/ruef500-ptc-resettable-fuse-30v-5a/ | Found (owner's choice, D-009 2026-12-23) |
| Reverse-battery protection: SUP75P05-08 P-channel MOSFET, 55 V 75 A, through-hole | 1 | Makers | 30.00 | In stock | https://makerselectronics.com/product/sup75p05-08-p-ch-mosfet-transistor-55v-75a/ | Found (owner's choice, D-009 2026-12-23). Its resistor is listed with the schematic |
| USB back-feed diode: 1N5817 Schottky, 20 V 1 A, through-hole | 1 | RAM | 1.00 | In stock | https://www.ram-e-shop.com/shop/1n5817-1n5817-schottky-rectifier-diode-1a-6472 | Found (owner's choice, D-009 2026-12-23). For the ESP32 board only. Backup: SR360, RAM, 3.00 |
| Main on/off switch: red rocker, 3-pin, 6 A at 250 V AC, 17 × 11.6 mm | 1 | Makers | 3.75 | In stock | https://makerselectronics.com/product/rocker-switch-spdt-2-position-on-off/ | Found (owner's choice, D-009 2026-12-23). Recessed in the case wall (D-022) |
| Spare cell storage case, transparent | 1 | Makers | 10.00 | In stock | https://makerselectronics.com/product/protective-storage-box-case-for-18650-battery-transparent/ | Found |


## 4a. Cells and battery protection (D-009, 2026-12-23)

Ordinary (unprotected) 18650 cells, with the protection on the hub board, each cell watched on its own. Prices checked 2026-12-23.

**Cells** (2 per kit): the owner chooses the model later, before kit assembly (D-009, 2026-12-23). The options found so far:

| Cell | Store | Price | Stock | Link | Notes |
|---|---|---|---|---|---|
| LG INR18650 M29, 2850 mAh, 10 A | Flux Electronix | 85.00 | In stock | https://fluxelectronix.com/shop/inr18650m29-rechargeable-18650-li-ion-battery-high-drain-10a-2850mah-lg/ | Cheapest; lowest current of the list |
| EVE ICR18650, 2550 mAh, 14.3 A | Makers | 95.00 | In stock | https://makerselectronics.com/product/eve-icr18650-li-ion-rechargeable-186/ | |
| Samsung INR18650-25R, 2500 mAh, 20 A | Makers | 110.00 | In stock | https://makerselectronics.com/product/samsung-inr18650-25r-li-ion-recharge/ | |
| Panasonic NCR18650B, 3350 mAh, 15 A pulse | Makers | 150.00 | In stock | https://makerselectronics.com/product/panasonic-ncr18650b-3-6v-15a-3350mah/ | Most capacity. ElectroHub: 180.00 |
| Samsung INR18650-30Q, 3000 mAh, 15 A | Makers | 160.00 | In stock | https://makerselectronics.com/product/samsung-inr18650-30q-3-6v-3000mah/ | Page says unprotected, flat top. ElectroHub and Flux: 200.00 |
| Sony/Murata US18650VTC6, 3000 mAh, 30 A | Makers | 165.00 | In stock | https://makerselectronics.com/product/sony-murata-us18650vtc6-3-6v-3000mah/ | Page says unprotected, flat top |

**Protection circuit** (D-009, 2026-12-23): the surface-mount chip options were dropped (D-027); a ready-made module is used.

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| BMS 2S 8 A, 7.4 V, with nickel strip (47 × 8 × 2 mm) | 1 | Makers | 30.00 | In stock | https://makerselectronics.com/product/lithium-bat-bms-2s-8a-nickel-strip/ | Found (owner's choice). B− battery negative, BM point between the cells, B+ battery positive, P+ / P− to the hub. Over-discharge voltage not stated: check on the bench |


## 5. Ports and connectors (D-006)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| Port socket: JST XH 4-pin, side-entry, S4B-XH-A-1 | 7 (5 sensor + 2 I²C) | Makers | 0.85 | In stock | https://makerselectronics.com/product/s4b-xh-a-1-jst-xh-4-pin-header-2-5mm/ | Found (owner's choice, D-006 2026-12-23; replaces Grove). The title says "Angle" but the description says "top-entry": check the photo or ask the store before buying in bulk |
| JST XH 4-pin socket in each sensor housing | 1 per housing | — | — | — | — | Side- or top-entry: **Not decided yet** (D-006) |
| Port cable: JST XH female to female, 4-pin, 30 cm, 3 A | 2 | Makers | 8.00 | In stock | https://makerselectronics.com/product/jst-xh-female-to-female-data-cable-3/ | Found (owner's choice, D-006 2026-12-23). RAM: 6.50 |
| Motor socket: JST XH 2-pin, side-entry, S2B-XH-A-1 | 2 | Makers | 0.50 | In stock | https://makerselectronics.com/product/s2b-xh-a-1-jst-xh-2-pin-header-2-5mm/ | Found (owner's choice, D-022 2026-12-23). Replaces the top-entry B2B-XH-A |
| Wide expansion port: angled male pin strip, 2 × 40, cut to 2 × 5 | 1 (8 per strip) | Makers | 10.00 per strip | In stock | https://makerselectronics.com/product/pin-headers-male-double-row-angle-2x40-pin/ | Found (owner's choice, D-022 2026-12-23). Replaces the straight FC10-PCB box header. The case opening keys it |
| Servo sockets: angled male pin strip, 1 × 40, cut to 3 pins each | 2 (13 per strip) | Makers | 4.00 per strip | In stock | https://makerselectronics.com/product/pin-headers-male-2-54mm-40-pin-right/ | Found (owner's choice, D-022 2026-12-23) |
| Pins between the boards (links X, Y and Z, 50 pins): straight male pin strip, 40-pin, 21 mm | 2 | Makers | 6.00 | In stock | https://makerselectronics.com/product/pin-headers-male-2-54mm-40-pin-straight-black-21mm/ | Found (owner's choice, D-022 and D-027 2026-12-23). X and Y need 18 pins each, Z needs 14. That was hub version 1. Version 2 needs 86 pins between its two boards (D-004, 2026-12-24), so the count here is too low for it. Which strips: **Not decided yet** (D-027) |
| Ground wires on the hub boards: insulated single-core wire, about 0.5 to 0.6 mm thick, 4 short pieces (about 5 to 15 mm each) | 1 hub | — | — | — | — | To find (D-004, 2026-12-24). The holes are 0.8 mm. |
| Level converter module, 4-channel, 3.3 V / 5 V, two-way | 1 | FUT | 45.00 | In stock | https://store.fut-electronics.com/products/logic-level-converter-1 | Found (owner's choice, D-006 2026-12-23). For SDA, SCL, the event line and the Nano reset. Confirm the 4 two-way channels on a sample before buying in bulk |

## 5a. Small parts from the schematic

Values from the schematics in `hardware/carrier/` and `hardware/face-module/`, approved as starting values (D-027, 2026-12-23). Bench tests confirm them. The face port's own small parts are in section 2.

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| 330 Ω resistor (Nano update wires) | 2 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-330%cf%89-0-5w-through-hol/ | Found (owner's choice, D-006 2026-12-23) |
| 1 kΩ resistor (buzzer driver) | 1 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-1k%cf%89-0-5w-through-hole/ | Found (starting value, D-027 2026-12-23) |
| 1.8 kΩ resistor (Nano answer wire) | 1 | Makers | 0.15 | In stock | https://makerselectronics.com/product/carbon-resistor1-8k%cf%89-0-25w-through-hole/ | Found (starting value, D-027 2026-12-23) |
| 3.3 kΩ resistor (Nano answer wire) | 1 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-3-3k%cf%89-0-5w-through-ho/ | Found (starting value, D-027 2026-12-23) |
| 2.2 kΩ resistor (left button) | 1 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-2-2k%cf%89-0-5w-through-hole/ | Found (starting value, D-027 2026-12-23) |
| 4.7 kΩ resistor (OK button) | 1 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-4-7k%cf%89-0-5w-through-hole/ | Found (starting value, D-027 2026-12-23) |
| 10 kΩ resistor (reverse-battery part, buzzer pin 12, buttons × 2; face reset) | 4 hub + 1 face | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-10k%cf%89-0-5w-through-hol/ | Found (starting value, D-027 2026-12-23) |
| 100 kΩ resistor (battery reading × 4, hub power check × 2) | 6 | Makers | 0.25 | In stock | https://makerselectronics.com/product/carbon-resistor-100k%cf%89-0-5w-through-hole/ | Found (starting value, D-027 2026-12-23) |
| 100 nF capacitor | 10 hub + 1 face | Makers | 1.00 | In stock | https://makerselectronics.com/product/polyester-capacitor-100nf-100v-2/ | Found (starting value, D-027 2026-12-23) |
| 10 µF 25 V capacitor | 1 hub + 2 face | Makers | 0.75 | In stock | https://makerselectronics.com/product/jakec-aluminum-electrolytic-capacitor-10uf-25v-5x11mm/ | Found (starting value, D-027 2026-12-23) |
| 100 µF 10 V capacitor (ESP32 supply, microSD) | 2 | Makers | 0.50 | In stock | https://makerselectronics.com/product/capacitor-100uf-10v/ | Found (starting value, D-027 2026-12-23) |
| 470 µF 16 V capacitor (battery line) | 1 | Makers | 1.50 | In stock | https://makerselectronics.com/product/capacitor-470uf-16v-10x18mm/ | Found (starting value, D-027 2026-12-23) |
| 470 µF 10 V capacitor (5 V logic) | 1 | Makers | 1.00 | In stock | https://makerselectronics.com/product/capacitor-470uf-10v-611mm/ | Found (starting value, D-027 2026-12-23) |
| 1000 µF 10 V capacitor (5 V servos) | 1 | Makers | 1.50 | In stock | https://makerselectronics.com/product/samwha-aluminum-electrolytic-capacitor-1000uf-10v-8x12-5mm-made-in-korea/ | Found (starting value, D-027 2026-12-23) |
| S8050 NPN transistor (buzzer driver) | 1 | Makers | 1.25 | In stock | https://makerselectronics.com/product/s8050-npn-transistor-25v-625mw-500ma-to-92/ | Found (starting value, D-027 2026-12-23) |
| 1N4148 diode (buzzer driver) | 1 | Makers | 0.50 | In stock | https://makerselectronics.com/product/1n4148-fast-switching-diode-100v-200ma-do-35/ | Found (starting value, D-027 2026-12-23) |
| Female header strip, 40-pin (ESP32-S3 sockets, 2 × 22 pins, and Nano sockets, 2 × 15 pins) | 2 | Makers | 5.00 | In stock | https://makerselectronics.com/product/pin-headers-female-2-54mm-40-pin/ | Found (starting value, D-027 2026-12-23) |
| Male header strip, 40-pin (buzzer) | 1 | Makers | 3.50 | In stock | https://makerselectronics.com/product/pin-headers-male-2-54mm-40-pin-strai/ | Found (starting value, D-027 2026-12-23) |

## 6. Kit contents (D-018)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| TT gear motor with 65 mm wheel, option A: set (title says "Pair") | 1 set | ElectroHub | 45.00 | In stock | https://electrohub-eg.com/product/tt-gear-motor-with-wheel-set-yellow-65mm-pair/ | Choose: confirm that 45.00 is for 2 motors. The speed (RPM) isn't stated |
| TT gear motor with 65 mm wheel, option B: 3–12 V, dual shaft | 2 | ElectroHub | 50.00 | In stock | https://electrohub-eg.com/product/tt-gear-motor-with-65mm-yellow-wheel-3-12vdc-dual-shaft/ | Choose |
| TT gear motor with 65 mm wheel, option C: 600 RPM, dual shaft | 2 | Makers | 50.00 | In stock | https://makerselectronics.com/product/dc-geared-motor-dual-shaft-312vdc-2/ | Choose: the decisions don't fix the motor speed |
| Ball caster, option A: metal | 1 | Makers | 30.00 | In stock | https://makerselectronics.com/product/metal-caster-wheel-for-robot/ | Choose |
| Ball caster, option B: nylon 30 mm | 1 | Makers | 25.00 | In stock | https://makerselectronics.com/product/nylon-caster-wheel-robotic-car-30mm/ | Choose |
| MG90S micro servo, 180°, metal gears | 2 | ElectroHub | 175.00 | In stock | https://electrohub-eg.com/product/mg90s-micro-servo-motor-180-metal-gear/ | Found (Makers: 135.00, out of stock; RAM: 150.00, in stock) |
| HC-SR04 ultrasonic sensor | 1 | Makers | 40.00 | In stock | https://makerselectronics.com/product/hc-sr04-ultrasonic-sensor-detector/ | Found |
| Line sensor, 1-channel TCRT5000 (digital output, sensitivity knob, 3.2 × 1.4 cm) | 1 | Makers | 30.00 | In stock | https://makerselectronics.com/product/tcrt5000-ir-line-follower-sensor/ | Found (owner's choice, D-018 2026-12-23) |
| microSD card | 1 | Owner's source | — | — | — | The owner buys the cards later, in bulk, from a cheaper source; they may be 1–2 GB (D-018, 2026-12-23). Formatted FAT32 |
| Small flat screwdriver, 3 mm (line follower knob, battery door) | 1 | Makers | 7.50 | In stock | https://makerselectronics.com/product/magnetic-screwdriver-flat-tip/ | Found |
| Clear acrylic, 2 mm (face window) | — | Owner's shop | — | — | — | The owner sources it from a shop they know (D-027, 2026-12-23) |

## Questions for the owner

1. **Not found:** none left. The acrylic and the microSD cards come from the owner's own sources (D-027, D-018).
2. **Choose:** for each "Choose" line, which option, or which rating?
