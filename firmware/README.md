# Firmware

Built with the same arduino-cli that the desktop app bundles (D-025).

- `hub/`: Launcher and system services (ESP32-S3). So far: choosing and starting programs from the card, the hub power check, the battery, the link to the Nano, the Nano's updates, live mode over USB, Bluetooth and Wi-Fi, and saving programs to the card. Build it with `pnpm firmware:build`, which first makes the Nano's image (`hub/nano_image.h`)
- `atmega/`: Nano (ATmega328P) helper firmware: ports, servos, battery reading
- `camera/`: ESP32-CAM firmware (Kit 4)
- `libraries/Mihawk/`: the hub library for programs: friendly commands, and the Arduino commands with port names
- `libraries/MihawkHub/`: the hub's real parts: pins, screen, buttons, motors, card, battery and the link to the Nano
- `libraries/MihawkRobot/`: driving, sensors, sounds, live mode and files, tested without hardware
- `libraries/MihawkPort/`: the hub-to-Nano messages and the Nano update, tested without hardware
- `libraries/MihawkScreens/`: the hub's own screens and their words, drawn with LVGL
- `art/`: the drawings of the icons and screens. After a change, run `pnpm firmware:art`
- `lvgl/`: our LVGL settings
- `tests/`: the Nano tests on a simulated Nano and the Launcher tests on this computer (`pnpm firmware:test`; the Launcher tests need a C++ compiler), learner programs on a pretend robot, a small program and a web page for the bench test (`slot-program/`, `test-page/`) and the flash size test (`bash firmware/tests/size-test.sh`)
- A program for the card: `pnpm firmware:build --program firmware/tests/slot-program`; the result is in `build/program/`
- `boards.json`: the board (FQBN) for each image, read by the release workflow

The camera sketch is a stage 0 stub that only compiles.

## Where the hub's files go in flash

| Address | File in `build/images/` |
|---|---|
| `0x0` | `hub-hub.ino.bootloader.bin` |
| `0x8000` | `hub-hub.ino.partitions.bin` |
| `0xE000` | `hub-otadata.bin` (start in the Launcher) |
| `0x310000` | `hub-hub.ino.bin` (the Launcher) |

Programs go to `0x10000`, where the Arduino IDE writes. Don't upload the `hub` sketch from the Arduino IDE: it would put the Launcher in the programs' place.
