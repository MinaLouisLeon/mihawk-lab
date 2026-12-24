# Firmware

Built with the same arduino-cli that the desktop app bundles (D-025).

- `hub/`: Launcher and system services (ESP32)
- `atmega/`: Nano (ATmega328P) helper firmware: ports, servos, battery reading
- `camera/`: ESP32-CAM firmware (Kit 4)
- `libraries/Mihawk/`: the two-layer hub library
- `libraries/MihawkPort/`: the hub-to-Nano messages, shared by both firmwares
- `tests/`: the Nano tests on a simulated Nano (`pnpm firmware:test`) and the flash size test (`bash firmware/tests/size-test.sh`)
- `boards.json`: the board (FQBN) for each image, read by the release workflow

The hub and camera sketches are stage 0 stubs that only compile.
