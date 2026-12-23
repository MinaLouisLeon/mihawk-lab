# Single-layer hub (draft, not approved)

The same hub circuit on four stacked boards with copper on the bottom side only: no vias and no wire bridges. Each board is 60 × 95 mm. The two-layer draft in the folders beside this one is kept (D-027).

| Board | On it |
|---|---|
| `single-1-power` | Both MINI560, MX1508, fuse, reverse-battery part, motor and servo ports |
| `single-2-ports` | 5 sensor ports, 2 I²C ports, Arduino Nano |
| `single-3-brain` | ESP32, microSD, level converter, MPU6050 |
| `single-4-face` | Face socket, 3 buttons, buzzer pins, wide port |

Pictures: `preview/`. The boards are linked by single-row pin strips (three rows between each pair, plus one single ground pin between boards 1 and 2).

## What makes it work

- Single-row strips between boards, so tracks can reach each pin from both sides.
- Some nets use a neighbouring board to get past a crossing (for example GND, 5 V and the signals of ports 1, 2 and 4).
- Pins already joined inside a module (Nano GND and RST, ESP32 GND, MINI560 minus, level converter GND, the two sides of each button) are used as joins.
- ESP32 and Nano pins are swapped only where the hub keeps the same abilities: ports 1 and 2 still count pulses (D2, D3), ports 3 and 4 still have PWM (D5, D6), motors and buses stay off pins that pulse at start-up, and the buzzer stays on pin 12.

## Pin map this version needs (proposal, the approved map in D-004 is unchanged)

ESP32:

| Signal | Approved pin | Single-layer pin | |
|---|---|---|---|
| BUTTONS | 34 | 34 |  |
| BUZZER | 12 | 12 |  |
| EVENT_3V3 | 39 | 36 | changed |
| FACE_DETECT | 36 | 39 | changed |
| HUB_ON | 35 | 35 |  |
| MOTOR_A1 | 25 | 25 |  |
| MOTOR_A2 | 26 | 26 |  |
| MOTOR_B1 | 32 | 13 | changed |
| MOTOR_B2 | 33 | 27 | changed |
| NANO_RST_3V3 | 17 | 17 |  |
| SCL_3V3 | 22 | 22 |  |
| SCREEN_CS | 5 | 14 | changed |
| SCREEN_DC | 27 | 32 | changed |
| SCREEN_LIGHT | 4 | 33 | changed |
| SDA_3V3 | 21 | 23 | changed |
| SD_CS | 13 | 15 | changed |
| SPI_MISO | 19 | 4 | changed |
| SPI_MOSI | 23 | 21 | changed |
| SPI_SCK | 18 | 19 | changed |
| WIDE_CS | 15 | 18 | changed |
| WIDE_CS2 | 16 | 16 |  |
| WIDE_DC | 14 | 5 | changed |

The SPI bus moves off its native pins, which limits it to 40 MHz (80 MHz on the native pins). Check that the screen and microSD are fast enough *(verify by testing)*.

Arduino Nano:

| Signal | Approved pin | Single-layer pin | |
|---|---|---|---|
| EVENT | D8 | D4 | changed |
| P1_SIG1 | A0 | A2 | changed |
| P1_SIG2 | D2 | D2 |  |
| P2_SIG1 | A1 | A1 |  |
| P2_SIG2 | D3 | D3 |  |
| P3_SIG1 | A2 | A0 | changed |
| P3_SIG2 | D5 | D6 | changed |
| P4_SIG1 | A3 | A3 |  |
| P4_SIG2 | D6 | D5 | changed |
| P5_SIG1 | D4 | D10 | changed |
| P5_SIG2 | D7 | D9 | changed |
| SENSE_MID | A6 | A7 | changed |
| SENSE_PACK | A7 | A6 | changed |
| SERVO1 | D9 | D8 | changed |
| SERVO2 | D10 | D7 | changed |

Ports on the LEFT side, from BACK to FRONT: I²C 1, sensor 1, sensor 2, I²C 2, sensor 4, sensor 3, sensor 5.

## Checked

- KiCad: no short circuits, no spacing errors, no copper on the top, no vias. KiCad lists some pins as unconnected because it checks one board at a time; they join through a module or a neighbouring board.
- A separate check of the whole stack: all 71 nets complete, none touching another, link pins and screw holes aligned.

## Left to do

- No KiCad schematic for this version yet. The boards carry the nets of the approved circuit; the schematic follows if the owner approves the version.
- Part sizes on real samples (`../../part-sizes.md`), height of the stack, and the current in the narrow 5 V tracks (0.35 mm on boards 2 to 4).
- Smallest track 0.35 mm, smallest gap 0.25 mm.
