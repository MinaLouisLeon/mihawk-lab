# Wide single-layer hub (draft, not approved)

The same hub circuit on three single-layer boards (D-027, 2026-12-23). Copper is on the bottom side only. The two-layer draft in the folders beside this one is kept. The earlier four-board single-layer draft was rejected and is only in the git history.

| Board | Size | On it |
|---|---|---|
| `wide-1-jumper-board` | 116 × 101 mm | Tracks and 89 pins only, no components. Sits under the carrier and acts as the jumper wires |
| `wide-2-carrier` | 116 × 101 mm | All components, all ports, and the ready-made modules |
| `wide-3-top-board` | 50 × 40 mm | 3 buttons, their resistors, the 2×4 face socket. Fixed in the lid, 10 soldered wires to the carrier |

Pictures: `preview/`. Estimated hub size: 122 × 107 × 52 mm, plus about 11 mm for the face.

- One jumper board, not several small ones: its tracks overlap over the whole area, so they can't be split into separate pieces.
- The ESP32 and Nano pins are the approved map (D-004).
- Left side, front to back: sensor 1, 2, 3, 4, 5, I²C 1, I²C 2. Right side, front to back: servo 2, servo 1, motor B, motor A, wide port.
- Battery, motor and servo supply tracks stay on the carrier. The jumper board carries signals, 5 V, 3.3 V and ground.
- Changed from the approved schematic, with no effect on the pin map: which channels of the level converter and the motor driver are used, and the wire order of the 10-wire cable.

Cable order. Carrier header J20, pins 1 to 10: FACE_MOSI, FACE_SCK, GND, GND, FACE_DETECT, FACE_LIGHT, FACE_3V3, FACE_CS, FACE_DC, BUTTONS. Top board pads W1 to W10: FACE_DETECT, FACE_DC, FACE_MOSI, FACE_3V3, GND, FACE_SCK, FACE_CS, FACE_LIGHT, BUTTONS, GND. The order is different at the two ends, so the wires cross in the cable.

## Checked

- KiCad, carrier and jumper board joined together: no short circuits. One pair is listed as open, the two reset pins of the Nano, which are joined inside the Nano.
- A separate check of the copper: all 68 nets of the carrier and jumper board complete, none touching another.
- KiCad checks one board at a time, so in each board alone it lists links as open that go through another board or a module.

## Left to do

- The owner's review.
- The schematic for this version.
- Transistor pins (S8550, S8050): the pads are about 0.22 mm apart, tight for a simple board maker.
- KiCad's courtyard warnings: many are parts and pins placed on purpose under the ESP32 and Nano; the others are close neighbours to check by hand (for example screw hole H2 and capacitor C4).
- Check on samples: the sizes in `../../part-sizes.md`, the heights under the ESP32, Nano and top board, the gap between the carrier and the jumper board, and the screen speed over the longer wires.
