# Part sizes used in the hub PCB draft

Sizes in mm. Footprints are in `lib/mihawk.pretty/`. Check every row marked "sample" on the real part before a board is made (D-027).

| Part | Size | Pins | Where the numbers come from | Check |
|---|---|---|---|---|
| ESP32-S3 board (YD-ESP32-S3 type) | 63.5 × 28, with the antenna sticking out 6 | 2 × 22, rows 25.4 apart | RAM page and photos, the maker's public files (D-004) | real board, before the hub boards are ordered |
| Arduino Nano | KiCad footprint | 2 × 15, rows 15.24 apart | KiCad library | sample |
| MINI560 5 V | 30.4 × 18 | Pads at the corners | Measured from the RAM photo; listings disagree on the size | sample, important |
| MX1508 | 21 × 24.6 | Not on a 2.54 grid | Makers size; pin positions measured from a picture | sample, important |
| Level converter, 4-channel | 13.4 × 15.9 | 2 × 6, rows 10.16 apart | Estimated from the FUT photo | sample, important |
| MPU6050 GY-521 | 20 × 15.4 | 1 × 8 | Web search | sample |
| microSD module, 3.3 V | 18.6 × 18.7, slot sticks out 3.2 | 1 × 6 | Estimated from the FUT photo | sample, important |
| RUEF500 fuse, lying flat | 14 × 24.1 × 3 | Leads 10.2 apart | Source not recorded | datasheet or sample, important |
| Protection board 2S 8A | 47 × 8 × 2 | Wires to board 1 | Owner | sample |
| JST XH, pin strips, resistors, capacitors, TO-220, buttons | KiCad footprints | | KiCad library | buttons and capacitor heights on samples |
