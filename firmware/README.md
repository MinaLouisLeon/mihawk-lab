# Firmware

Built with the same arduino-cli that the desktop app bundles (D-025).

- `hub/`: Launcher and system services (ESP32)
- `atmega/`: ATmega328P helper firmware
- `camera/`: ESP32-CAM firmware (Kit 4)
- `libraries/Mihawk/`: the two-layer hub library
- `tests/`: the flash size test (`bash firmware/tests/size-test.sh`)
- `boards.json`: the board (FQBN) for each image, read by the release workflow

All three sketches are stage 0 stubs that only compile.
