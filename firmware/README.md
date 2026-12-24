# Firmware

Built with the same arduino-cli that the desktop app bundles (D-025).

- `hub/`: Launcher and system services (ESP32). So far: the hub power check, the link to the Nano, and the Nano's updates. Build it with `pnpm firmware:build`, which first makes the Nano's image (`hub/nano_image.h`)
- `atmega/`: Nano (ATmega328P) helper firmware: ports, servos, battery reading
- `camera/`: ESP32-CAM firmware (Kit 4)
- `libraries/Mihawk/`: the two-layer hub library
- `libraries/MihawkPort/`: the hub-to-Nano messages and the Nano update, tested without hardware
- `tests/`: the Nano tests on a simulated Nano (`pnpm firmware:test`) and the flash size test (`bash firmware/tests/size-test.sh`)
- `boards.json`: the board (FQBN) for each image, read by the release workflow

The camera sketch is a stage 0 stub that only compiles.
