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

Resistors, capacitors and other small parts are listed after the schematic, because their values come from it.

Each part is marked:
- **Found**: the part named in the decisions is in stock.
- **Choose**: the decisions don't fix the exact model or rating, so the owner picks one of the options.
- **Not found**: none of the stores checked has it in stock.

## 1. Hub brain (D-004, D-006)

The DIP ATmega328P, its socket, the 16 MHz crystal and its two 22 pF capacitors were dropped on 2026-12-23: the Arduino Nano replaces them (D-006).

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| ESP32 dev board, 30-pin, CP2102, USB-C | 1 | Makers | 325.00 | In stock | https://makerselectronics.com/product/esp32-development-board-wifi-and-blu/ | Found |
| Arduino Nano, option A: CH340, USB-C | 1 | ElectroHub | 195.00 | In stock | https://electrohub-eg.com/product/arduino-nano-with-ch340-uploader-usb-type-c/ | Choose (D-006, 2026-12-23: the Nano replaces the DIP chip). The page does not name the chip, so it must be checked to be an ATmega328P with A6 and A7 |
| Arduino Nano, option B: ATmega328P, CH340G, Micro USB | 1 | Makers | 215.00 | In stock | https://makerselectronics.com/product/arduino-nano-atmega328pu-th-with-ch340g-uploader-micro-usb/ | Choose |
| Arduino Nano, option C: ATmega328P, CH340G, USB-C | 1 | Makers | 235.00 | In stock | https://makerselectronics.com/product/arduino-nano-atmega328pu-th-ch340g/ | Choose. Also Ampere (235.00) and Free Electronic (235.00) |
| Female header sockets for the Nano (2 × 15-pin) | 2 | — | — | — | — | To be listed with the schematic |

## 2. Face module (D-022)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| 1.28″ round TFT, GC9A01, 240×240, SPI, 8-pin | 1 | Makers | 300.00 | In stock | https://makerselectronics.com/product/tft-spi-interface-lcd-module-1-28-in/ | Found (the page states the GC9A01 driver) |
| Face connector: 2×4 shrouded box header (IDC FC-8, PCB) | 1 per hub + 1 per cable | Makers | 2.50 | In stock | https://makerselectronics.com/product/idc-fc-8-male-connector-8-pin/ | Choose: the decisions ask for "keyed, shrouded 2×4 with a clip". This header is keyed and shrouded but has no clip |
| Face cable plug: IDC FC-8 female | 2 per cable | Makers | 2.00 | In stock | https://makerselectronics.com/product/idc-fc-8-female-connector/ | Choose (goes with the header above) |

## 3. Built into the hub (D-018, D-004)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| MPU6050 module, GY-521 | 1 | ElectroHub | 110.00 | In stock | https://electrohub-eg.com/product/gy-521-mpu6050-6-axis-gyroscope-accelerometer-module/ | Found (Makers: 115.00, out of stock; RAM: 175.00; FUT: 180.00) |
| MX1508 dual motor driver module | 1 | Makers | 45.00 | In stock | https://makerselectronics.com/product/mx1508-dual-channel-dc-motor-driver/ | Found |
| microSD slot | 1 | Makers | 40.00 | In stock | https://makerselectronics.com/product/micro-sd-card-reader-module/ | Choose: this is a module (slot on a small board). A bare slot would be surface-mount, so the module is used (D-027) |
| Buzzer, option A: magnetic 3 V, 12 mm | 1 | Makers | 6.50 | In stock | https://makerselectronics.com/product/magnetic-buzzer-3v-12mm-2-pin/ | Choose: the decisions don't say which buzzer type |
| Buzzer, option B: mini electromagnetic 3 V | 1 | ElectroHub | 10.00 | In stock | https://electrohub-eg.com/product/mini-electromagnetic-alarm-buzzer-3v-black/ | Choose |
| Buttons, option A: tactile 12×12 mm | 3 | ElectroHub | 10.00 | In stock | https://electrohub-eg.com/product/tactile-push-button-switch-12x12mm-4-pin-tht/ | Choose: the decisions don't say the button size |
| Buttons, option B: tactile 6×6 mm | 3 | Makers | 0.75 | In stock | https://makerselectronics.com/product/mini-push-button-4-pin-6x6x4-3mm/ | Choose |

## 4. Power (D-009)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| 18650 cells | 2 | — | — | — | — | The owner chooses the model before kit assembly; protection: the BMS 2S 8 A module in 4a (D-009) |
| 18650 holder, 1 cell, option A | 2 | Makers | 8.00 | In stock | https://makerselectronics.com/product/18650-battery-holder-1-slot/ | Choose (D-009, 2026-12-23: two 1-cell holders for now; may change with the 3D case) |
| 18650 holder, 1 cell, option B | 2 | RAM | 8.00 | In stock | https://www.ram-e-shop.com/shop/battery-holder-18650x1-battery-holder-1x18650-7380 | Choose |
| 18650 holder, 1 cell, with wire leads, option C | 2 | ElectroHub | 10.00 | In stock | https://electrohub-eg.com/product/18650-battery-holder-single-cell-1-slot-with-wire-leads/ | Choose |
| 2-slot USB charger, option A: GENPRO G86C2, USB-C cable, separate slots | 1 | Makers | 99.00 | In stock | https://makerselectronics.com/product/genpro-g86c2-2-slot-smart-18650-li-i/ | Choose (owner's item, D-009). The page says the two slots charge independently |
| 2-slot USB charger, option B: GENPRO G86U2, built-in USB cable | 1 | Makers | 119.00 | In stock | https://makerselectronics.com/product/genpro-g86u2-2-slot-smart-18650-li-i/ | Choose |
| 5 V servo line, about 5 A, option A: XL4016 buck module 8 A | 1 | Makers | 145.00 | In stock | https://makerselectronics.com/product/xl4016-dc-dc-buck-converter-8a-step/ | Choose: D-009 says "about 5 A buck" but not the model |
| 5 V servo line, option B: XL4015 buck module 5 A with display | 1 | ElectroHub | 138.00 | In stock | https://electrohub-eg.com/product/xl4015-adjustable-dc-dc-step-down-converter-module-with-led-display-5a/ | Choose |
| 5 V logic line (small): LM2596T-5.0, 5 V 3 A, TO-220 | 1 | Makers | 40.00 | In stock | https://makerselectronics.com/product/lm2596t-5-0-step-down-voltage-regula/ | Choose: D-009 says "a separate small 5 V logic line" but not the part |
| Resettable fuse (PTC), for example RUEF185 30 V 1.85 A | 1 | Makers | 3.00 | In stock | https://makerselectronics.com/product/ruef185-ptc-resettable-fuse-30v-1-85a/ | Choose: the fuse rating isn't decided. Makers has a range from 0.1 A to 1.85 A |
| Reverse-battery protection | 1 | — | — | — | — | Choose: the method (diode or MOSFET) isn't decided, so the part comes after that choice |
| USB back-feed diode, option A: 1N5819 Schottky 40 V 1 A, DO-41 (through-hole) | 1 | Ampere | 1.50 | In stock | https://ampere-electronics.com/product/1n5819-schottky-barrier-plastic-rectifier-1a-40v/ | Choose: D-009 allows "a diode or a switch". Also Flux Electronix (1.50). Replaces the SS24, which is surface-mount (D-027) |
| USB back-feed diode, option B: SR360 Schottky 60 V 3 A (through-hole) | 1 | RAM | 3.00 | In stock | https://www.ram-e-shop.com/shop/sr360-sr360-schottky-barrier-rectifier-diode-3a-60v-5983 | Choose |
| Main on/off switch, option A: slide switch SPDT | 1 | Makers | 2.50 | In stock | https://makerselectronics.com/product/slide-switch-3-pin-on-off-spdt/ | Choose: must be recessed in the case (D-022). The current rating isn't decided |
| Main on/off switch, option B: rocker switch 6 A | 1 | Makers | 3.75 | In stock | https://makerselectronics.com/product/rocker-switch-spdt-2-position-on-off/ | Choose |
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
| Motor socket: JST XH 2-pin header | 2 | Makers | 0.40 | In stock | https://makerselectronics.com/product/b2b-xh-a-jst-xh-2-pin-header-2-5mm/ | Found |
| Wide expansion port: 10-pin polarised box header (FC10-PCB) | 1 | Makers | 2.00 | In stock | https://makerselectronics.com/product/idc-10-pin-mounting-male/ | Found |
| Servo sockets (3-pin, in a keyed holder) | 2 | — | — | — | — | To be listed with the schematic (plain pin headers) |
| Level shifting for I²C and SPI | — | — | — | — | — | Waiting: gaps 4 and 5 (5 V ATmega vs 3.3 V ESP32) are not answered yet |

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
| Line sensor, 1-channel TCRT5000, option A | 1 | Makers | 30.00 | In stock | https://makerselectronics.com/product/tcrt5000-ir-line-follower-sensor/ | Choose (D-018, 2026-12-23: one line sensor, edge following) |
| Line sensor, 1-channel TCRT5000, option B: HW-511, 3-pin | 1 | Makers | 30.00 | In stock | https://makerselectronics.com/product/tcrt5000-tracking-line-follower-3-pin/ | Choose |
| Line sensor, 1-channel TCRT5000, option C: FC-123 | 1 | Ampere | 35.00 | In stock | https://ampere-electronics.com/product/tcrt5000-ir-line-follower-sensor-module-fc-123/ | Choose. Also ElectroHub (30.00), RAM (35.00), Flux Electronix (35.00), Free Electronic (35.00) |
| microSD card, 8–16 GB | 1 | — | — | — | — | **Not found**: the smallest is RAM's 32 GB (450.00, https://www.ram-e-shop.com/shop/micro-sd-32gb-micro-sd-card-32gb-hc10-6298). Spark lists a Kingston 16 GB card (80.00) but it is out of stock. FUT sells no cards |
| Small flat screwdriver, 3 mm (line follower knob, battery door) | 1 | Makers | 7.50 | In stock | https://makerselectronics.com/product/magnetic-screwdriver-flat-tip/ | Found |
| Clear acrylic, 2 mm (face window) | — | Owner's shop | — | — | — | The owner sources it from a shop they know (D-027, 2026-12-23) |

## Questions for the owner

1. **Not found:**
   - the microSD card.

   Ten stores have been checked. For each part still missing: change the part, or get it another way?
2. **Choose:** for each "Choose" line, which option, or which rating?
