# Kit 1 parts list

Status: **draft, waiting for the owner to confirm** (D-027).

Every part comes from a store in Egypt, Alexandria first, never a foreign store (D-027). Prices are in EGP and were checked on 2026-12-22 (RAM and FUT added the same day), so they may have changed. "In stock" is what the store's site showed that day.

Stores used:
- **Makers**: Makers Electronics, 158 El Horreya St., Ibrahimia, Alexandria. https://makerselectronics.com
- **ElectroHub**: ElectroHub, an online store based in Alexandria. https://electrohub-eg.com
- **RAM**: RAM Electronics, 32 El Falaky St., Bab El Louk, Cairo. https://www.ram-e-shop.com
- **FUT**: Future Electronics Egypt, Abbaseya, Cairo. https://store.fut-electronics.com
- RAM, FUT and Free Electronic are in Cairo, so they are used only where the Alexandria stores don't have the part. Where they are cheaper, the price is noted but not chosen; the owner decides.
- **Free Electronic**: 21 Youssef El-Gendy St., Bab El Louk, Cairo. https://free-electronic.com
- Also checked, with none of the missing parts found: Adel Elsamman Electronics (Raml, Alexandria, https://www.adel-elsamman.com, 409 products, mostly programmers and car-computer parts), Spark (https://spark-e-shop.com), Ampere Electronics (Cairo, https://ampere-electronics.com), Baymax (https://www.baymax-estore.com), Flux Electronix (Cairo, https://fluxelectronix.com).
- Not checked: Lampatronics (Cairo, https://lampatronics.com) blocks automated reading. Foreign marketplaces that ship to Egypt (for example Fruugo, Ubuy) are not used (D-027).
- No other Alexandria store with an online shop was found.

Resistors, capacitors and other small parts are listed after the schematic, because their values come from it.

Each part is marked:
- **Found**: the part named in the decisions is in stock.
- **Choose**: the decisions don't fix the exact model or rating, so the owner picks one of the options.
- **Not found**: none of the stores checked has it in stock.

## 1. Hub brain (D-004)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| ESP32 dev board, 30-pin, CP2102, USB-C | 1 | Makers | 325.00 | In stock | https://makerselectronics.com/product/esp32-development-board-wifi-and-blu/ | Found |
| ATmega328P-PU, DIP-28 (no bootloader) | 1 | Makers | 250.00 | In stock | https://makerselectronics.com/product/atmega328p-pu-avr-microcontroller-ic/ | Found (ElectroHub: 288.00; FUT: 220.00) |
| 28-pin socket, narrow (0.3″), for the ATmega | 1 | RAM | 3.00 | In stock | https://www.ram-e-shop.com/shop/n14-14-narrow-ic-socket-n14-14-narrow-base-28-pin-5619 | Found (Cairo). Makers only has the wide (0.6″) socket. FUT has a 28-pin socket (3.00) but doesn't say narrow or wide |
| Crystal 16.000 MHz, HC-49S | 1 | Makers | 4.00 | In stock | https://makerselectronics.com/product/crystal-16-000mhz-49s-20ppm-20pf-40%cf%89/ | Found |
| Ceramic capacitor 22 pF 50 V (crystal) | 2 | Makers | 0.75 | In stock | https://makerselectronics.com/product/ceramic-capacitor-22pf-50v/ | Found |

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
| microSD slot | 1 | Makers | 40.00 | In stock | https://makerselectronics.com/product/micro-sd-card-reader-module/ | Choose: this is a module (slot on a small board). Free Electronic sells a "Micro SD Card Slot" (25.00, in stock, https://free-electronic.com/product/micro-sd-card-slot/), which may be a bare slot, but its page has no details or photo text to confirm |
| Buzzer, option A: magnetic 3 V, 12 mm | 1 | Makers | 6.50 | In stock | https://makerselectronics.com/product/magnetic-buzzer-3v-12mm-2-pin/ | Choose: the decisions don't say which buzzer type |
| Buzzer, option B: mini electromagnetic 3 V | 1 | ElectroHub | 10.00 | In stock | https://electrohub-eg.com/product/mini-electromagnetic-alarm-buzzer-3v-black/ | Choose |
| Buttons, option A: tactile 12×12 mm | 3 | ElectroHub | 10.00 | In stock | https://electrohub-eg.com/product/tactile-push-button-switch-12x12mm-4-pin-tht/ | Choose: the decisions don't say the button size |
| Buttons, option B: tactile 6×6 mm | 3 | Makers | 0.75 | In stock | https://makerselectronics.com/product/mini-push-button-4-pin-6x6x4-3mm/ | Choose |

## 4. Power (D-009)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| 18650 cells, **protected** | 2 | — | — | — | — | **Not found**: no listing in the stores checked says the cells are protected, which D-009 requires. RAM's LG MH1 3200 mAh (285.00) says "unprotected". RAM's 2000 mAh (95.00), FUT's 1200 mAh (50.00 and 85.00), Makers', Ampere's and Flux Electronix's cells don't say |
| 18650 holder, 2 cells | 1 | Makers | 12.00 | In stock | https://makerselectronics.com/product/18650-battery-holder-2-slot/ | Choose: it must fit protected cells, which are 2–3 mm longer (D-009). Check the length before choosing |
| 2-slot USB charger, option A: GENPRO G86C2, USB-C cable, separate slots | 1 | Makers | 99.00 | In stock | https://makerselectronics.com/product/genpro-g86c2-2-slot-smart-18650-li-i/ | Choose (owner's item, D-009). The page says the two slots charge independently |
| 2-slot USB charger, option B: GENPRO G86U2, built-in USB cable | 1 | Makers | 119.00 | In stock | https://makerselectronics.com/product/genpro-g86u2-2-slot-smart-18650-li-i/ | Choose |
| 5 V servo line, about 5 A, option A: XL4016 buck module 8 A | 1 | Makers | 145.00 | In stock | https://makerselectronics.com/product/xl4016-dc-dc-buck-converter-8a-step/ | Choose: D-009 says "about 5 A buck" but not the model |
| 5 V servo line, option B: XL4015 buck module 5 A with display | 1 | ElectroHub | 138.00 | In stock | https://electrohub-eg.com/product/xl4015-adjustable-dc-dc-step-down-converter-module-with-led-display-5a/ | Choose |
| 5 V logic line (small): LM2596T-5.0, 5 V 3 A, TO-220 | 1 | Makers | 40.00 | In stock | https://makerselectronics.com/product/lm2596t-5-0-step-down-voltage-regula/ | Choose: D-009 says "a separate small 5 V logic line" but not the part |
| Resettable fuse (PTC), for example RUEF185 30 V 1.85 A | 1 | Makers | 3.00 | In stock | https://makerselectronics.com/product/ruef185-ptc-resettable-fuse-30v-1-85a/ | Choose: the fuse rating isn't decided. Makers has a range from 0.1 A to 1.85 A |
| Reverse-battery protection | 1 | — | — | — | — | Choose: the method (diode or MOSFET) isn't decided, so the part comes after that choice |
| USB back-feed diode: SS24 Schottky 40 V 2 A | 1 | Makers | 2.00 | In stock | https://makerselectronics.com/product/ss24-sma-schottky-barrier-diodes-sbd-smd-40v-0-55v2a-2a/ | Choose: D-009 allows "a diode or a switch" |
| Main on/off switch, option A: slide switch SPDT | 1 | Makers | 2.50 | In stock | https://makerselectronics.com/product/slide-switch-3-pin-on-off-spdt/ | Choose: must be recessed in the case (D-022). The current rating isn't decided |
| Main on/off switch, option B: rocker switch 6 A | 1 | Makers | 3.75 | In stock | https://makerselectronics.com/product/rocker-switch-spdt-2-position-on-off/ | Choose |
| Spare cell storage case, transparent | 1 | Makers | 10.00 | In stock | https://makerselectronics.com/product/protective-storage-box-case-for-18650-battery-transparent/ | Found |

## 5. Ports and connectors (D-006)

| Part | Qty | Store | Price | Stock | Link | Status |
|---|---|---|---|---|---|---|
| Grove 4-pin socket (HY2.0-4P) on the carrier | 7 (5 sensor + 2 I²C) | — | — | — | — | **Not found** in any store checked |
| Grove 4-pin socket in each sensor housing | 1 per housing | — | — | — | — | **Not found** |
| Grove 4-pin cable, both ends Grove | 2 | — | — | — | — | **Not found**: Makers only has a Grove-to-jumper-wire cable (WR-GROVE-2561, 25.00). No other store checked has Grove parts. Makers has a JST PH 2 mm 4-pin housing with wires (PHR-4, 5.00, in stock, https://makerselectronics.com/product/phr-4-jst-ph-housing-4-2mm-20cm-cable/), the same pitch as Grove but not stated as Grove-compatible. RAM and FUT have other 4-pin cables (JST XH 2.54 mm, JST SM 2.54 mm, JST 1.0 mm), which would be a change to D-006 |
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
| 2-channel TCRT5000 line follower | 1 | — | — | — | — | **Not found**: Makers has 1-channel (30.00) and 4-channel (80.00) modules, ElectroHub has 1-channel (30.00), RAM has 1-channel (35.00) and 3-channel (150.00), FUT has 3-channel (90.00), Free Electronic has 3-channel (100.00) and 5-channel (120.00), Flux Electronix has 5-channel (170.00). No store has a 2-channel module |
| microSD card, 8–16 GB | 1 | — | — | — | — | **Not found**: the smallest is RAM's 32 GB (450.00, https://www.ram-e-shop.com/shop/micro-sd-32gb-micro-sd-card-32gb-hc10-6298). Spark lists a Kingston 16 GB card (80.00) but it is out of stock. FUT sells no cards |
| Small flat screwdriver, 3 mm (line follower knob, battery door) | 1 | Makers | 7.50 | In stock | https://makerselectronics.com/product/magnetic-screwdriver-flat-tip/ | Found |
| Clear acrylic, 2 mm (face window) | — | — | — | — | — | **Not found**: no plain acrylic sheet in any store checked (only cases and robot chassis plates) |

## Questions for the owner

1. **Not found:**
   - protected 18650 cells;
   - Grove sockets and cables;
   - the 2-channel line follower;
   - the microSD card;
   - 2 mm acrylic.

   The narrow 28-pin socket is now found at RAM (Cairo). Ten stores have been checked. For each part still missing: change the part, or look elsewhere (for example a local acrylic cutting shop for the window)?
2. **Choose:** for each "Choose" line, which option, or which rating?
3. Where RAM (Cairo) is cheaper or in stock (MG90S 150.00), should it replace the Alexandria choice?
