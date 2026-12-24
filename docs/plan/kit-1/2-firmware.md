# Kit 1, Step 2: Firmware

There are two firmwares: the hub firmware on the ESP32 and the helper firmware on the ATmega328P (D-004, D-014 stack 9).

## 1. Early test (do this first)

- [x] Build a test firmware early, to confirm that the Launcher and the slot programs fit in the ESP32's 4 MB flash (D-014 stack 9; the ESP32-S3 has 16 MB since 2026-12-24, D-004). If they don't fit, slot programs draw faces without LVGL, and only the Launcher keeps the full animations (D-028).
  - Result (2026-12-24, compiled only, not run on a hub): both fit, with full animations. Each has a 1,920 KB space, and 192 KB is left for small files. Test files: `firmware/tests/`.

    | Version | Size | Free |
    |---|---|---|
    | Launcher | 1,761 KB | 159 KB |
    | Slot program, full animations | 1,718 KB | 202 KB |
    | Slot program, lighter faces | 1,458 KB | 462 KB |

  - The real Launcher (2026-12-24), with live mode, Bluetooth, Wi-Fi and saving: 1,869 KB of 1,920 KB, 51 KB free (97% full). All pictures moved to the card to make room (D-028 points 56–58): `firmware/card/system/pictures.bin`. New size: 1,714 KB of 1,920 KB, 206 KB free (89% full). Tested on the computer, also every screen without the card. Left: loading speed, memory, and pulling the card out on a real hub.
  - The free space must hold our own code, the learner's code and the Kit 4 additions, so check the size again as the firmware grows.
- [ ] Check on a real ESP32 that the working memory (RAM) is enough with Wi-Fi and Bluetooth both on *(verify by testing)*.

- [ ] Move the hub firmware to the ESP32-S3 (D-004, 2026-12-24), after the new pin map: pins, flash layout, build settings and the size check again. Done (2026-12-24): it builds for the S3 with the new pins and fills 54% of its program space, and all tests pass on the computer. The pin map and the flash layout are approved. The firmware's 22 pins match the KiCad boards, and one program with every Kit 1 block builds for the S3 and fills 24% of its program space (2026-12-24). Checked again on the final files (2026-12-24): the 22 ESP32-S3 pins and all the Nano pins match the boards, the circuit drawing and the copper agree on all 248 pins compared, all three firmwares build, and 146 of 146 tests pass. Left: tests on a real board.

## 2. ATmega helper firmware (D-004, D-006, D-014 stack 9)

- [ ] Arduino AVR firmware, with our own versioned I²C "port protocol" to the ESP32. Message list approved (2026-12-24): `docs/protocol/hub-to-nano.md` (D-028).
  - Nano side written (2026-12-24): `firmware/atmega/`. It covers the messages, the 5 ports, the 2 servos, software PWM, the HC-SR04, exact pulse timing and the two battery cells. 12 tests pass on a simulated Nano (`pnpm firmware:test`).
  - Hub side written (2026-12-24): `firmware/libraries/MihawkPort/` and `HubNano` in the Mihawk library. It repeats damaged messages, restarts a Nano that hangs, and sets the ports up again after a restart. 8 tests pass against the real Nano firmware, both simulated.
  - Left for this section: tests on a real ESP32 and Nano with real sensors and servos.
  - HC-SR04 cable: trigger on signal 1 (A), echo on signal 2 (B) (D-006).
  - Board setting: "Arduino Nano", no bootloader (D-006).
- [ ] It runs the 5 sensor ports (5 V) and the 2 servo sockets.
- [ ] It offers software PWM on any port pin, for LEDs (D-006).
- [ ] It protects the ESP32 from kids' wiring mistakes (D-004).
- [ ] Kids never program it (D-004).
- [ ] Kit 1 devices it must support:
  - the HC-SR04;
  - the line sensor (one channel, edge following, D-018);
  - the 2 MG90S servos (D-018).

## 3. Hub firmware base (D-014 stack 9)

- [ ] The Arduino framework for ESP32 (arduino-esp32 on ESP-IDF), with ESP-IDF APIs for FreeRTOS tasks.
- [ ] Graphics:
  - LovyanGFX as the screen driver (FreeBSD licence, checked 2026-12-24; check the licence of each bundled font we use);
  - LVGL (MIT) for the UI and animations;
  - LVGL draws in partial buffers, because there is no PSRAM.
  - Written (2026-12-24): `HubScreen` in the Mihawk library, and our LVGL settings in `firmware/lvgl/`. Left: colours, direction and speed on a real screen.
- [ ] Networking: the ESP-IDF HTTP server with WebSockets, NimBLE-Arduino for Bluetooth LE, and ESP-IDF mDNS.
- [ ] Storage: LittleFS on flash, and FAT32 on the microSD card.
- [ ] The ESP32 reprograms the ATmega by ISP, over the shared SPI wires plus one reset pin. After a hub update, the hub updates the ATmega by itself (D-028).
  - Written (2026-12-24): `firmware/hub/nano_update.cpp`. The Nano's image is inside the hub firmware. It updates an empty, old or broken Nano, reads everything back, and repeats a broken update. Simulated time: about 3 seconds.
  - Left: test on a real hub, with the voltage on ESP32-S3 pin 10 (D-006).

## 4. Storage, slots and Launcher (D-014 stack 9)

- [ ] Web pages, faces, images, sounds and data live on the microSD card.
- [ ] Program slots: each slot is a folder `/slots/NN-name/` holding `program.bin`, `info.json`, `web/`, `faces/`, `sounds/` and `data/`.
- [ ] A protected `/system` folder holds the settings and the default faces.
- [ ] Launcher: a small permanent program in flash.
  - It shows the slots on the round screen. Left and right scroll, OK chooses.
  - It copies the chosen slot's program into the app partition and restarts into it. Measure the time; about 5–15 s is expected *(verify)*.
  - The same slot starts instantly if it is already loaded.
  - Holding OK returns to the Launcher.
  - The hub always starts in the Launcher, with the last program already selected; OK runs it (D-028).
  - A program that crashes returns to the Launcher (D-028).
  - The Launcher also runs live mode.
  - Screen drawings: `docs/design/launcher/`, approved with version B for choosing (D-028).
  - Without a card, only the Launcher and live mode work, and the screen shows "Insert card". A card that can't be read shows "Can't read card" (D-028 point 47).
  - Written (2026-12-24): choosing, starting and leaving programs, and all the approved screens (`firmware/hub/`, `firmware/libraries/MihawkScreens/`). 16 tests run the real screens on the computer (`pnpm firmware:test`); pictures: `docs/design/launcher/real-1.png` and `real-2.png`.
  - A program never stays the "good" firmware, so the ESP32's own start-up code returns to the Launcher after a crash, a switch-off or OK held for 1.5 s (start value). Compiled only, not run on a hub.
  - The "Updating" ring stays still: during a Nano update the Nano listens on the screen's wires, so nothing may be drawn.
  - Left: tests on a real hub: crash and return (`firmware/tests/slot-program/`), copying time, screen and card on the same wires.
  - Program icons: ten, one for each Kit 1 robot, in the hub (2026-12-24) (D-028). Drawings: `firmware/art/programs/`.
  - A broken program file shows "Send it again" (written and tested on the computer, 2026-12-24) (D-028).
  - A name longer than about 15 letters slides slowly to its end and back (written and tested on the computer, 2026-12-24) (D-028). The hub's font has English and Western European letters only.
- [ ] Flash order: slot programs sit where the Arduino IDE writes, and the Launcher after them, so an Arduino IDE upload doesn't erase the Launcher (D-028).
  - Written (2026-12-24): `firmware/hub/partitions.csv`, and `hub-otadata.bin`, which makes a new or restored hub start in the Launcher. Left: test an Arduino IDE upload on a real hub.
- [ ] Safe saving: write a new copy, then replace the old one. Warn before a low-battery shutdown.
- [ ] Saving programs from the app, and the file messages (D-028 points 40–47).
  - Written (2026-12-24): `Files`, `FileJobs` and `Unpack` in `firmware/libraries/MihawkRobot/`, and `firmware/hub/card_files.cpp` and `card.cpp`. Packed programs, slots, the file tree, formatting, safe saving and clean-up after a power loss, and the new screens (`docs/design/launcher/real-saving.png`). Tested on the computer with a folder in place of the card (`firmware/tests/card.test.mjs`), also with the power going at every step of a save.
  - Left: tests on a real hub: sending time at 921,600 baud, formatting, a card that can't be read, pulling the cable and the power, and enough memory to unpack (43 KB) with Bluetooth on. The messages `settings.get` and `settings.set` (the hub's language) are written and tested on the computer.

## 5. System services (D-014 stack 6)

These run in the background (FreeRTOS tasks) in every program, including uploaded ones:

- [ ] face;
- [ ] battery warnings;
- [ ] wrong-port warnings;
- [ ] Wi-Fi network and QR code;
- [ ] the live-mode command listener.

Switching back to live mode needs no re-flashing.

## 6. Live mode on the hub (D-011, D-014 stack 6)

- [ ] The hub receives each action as a command from the app, over USB, Bluetooth LE or Wi-Fi.
- [ ] Message list between the app and the hub, with a version number, the same over USB, Bluetooth and Wi-Fi. Approved (2026-12-24): `docs/protocol/app-to-hub.md` (D-028).
- [ ] First Bluetooth connection: the hub asks "Connect?" and the learner presses OK on the hub (D-028).
  - Bluetooth stays in Kit 1 (D-028).
  - How connecting works: D-028 points 32–39 (2026-12-24).
  - Written (2026-12-24): `firmware/hub/bluetooth.cpp` and the connecting part of `Live.cpp`. 7 tests on the computer cover asking, the key, forgetting, 8 computers, and one app at a time. Left: the radio itself has never run; test it on a real hub with a real computer.
- [ ] The hub stops the motors if the link drops.
- [ ] How live mode behaves: D-028 points 17–27 (2026-12-24).
  - Written (2026-12-24), over USB and Bluetooth: connecting, driving, turning, servos, sounds, ports, pins, faces, the radar, sensor values, motion events, losing contact, and holding OK to disconnect (`firmware/libraries/MihawkRobot/`, `firmware/hub/live_mode.cpp`). 33 tests run the real message code with a pretend robot on the computer (`pnpm firmware:test`).
  - Left: everything on a real hub: motor directions, turning, bump, pick-up and shake limits, and USB speeds.
- [ ] The line sensor uses signal 1 (A) of its port (D-028). Written; left: test with a real sensor.

## 7. Wi-Fi and identity (D-013, D-021)

- [ ] Every hub has a unique Wi-Fi name and password from the factory (for example "Mihawk-4F2A"). The hub creates them at its first start and keeps them in its own memory, not on the card (D-028).
- [ ] The name and password are shown on the hub screen, with a QR code to connect. The QR code uses the library inside the ESP32 tools (Apache-2.0) (D-028).
  - Name, password and QR screen written (2026-12-24): `firmware/hub/identity.cpp`. Wi-Fi may be switched off and on again, and the password changed from the app over USB (D-028 point 54).
- [ ] The Wi-Fi network in the Launcher (D-028 points 48–55).
  - Written (2026-12-24): the network, the web server, the second QR code, the hub's own page and `/ws` for the messages (`firmware/hub/hub_wifi.cpp`, `hub_page.h`). Pictures: `docs/design/launcher/real-wifi.png`. Who drives, the page addresses, the list and the screens are tested on the computer; the network and the web server are only compiled.
  - Left: tests on a real hub with `firmware/tests/test-page/`: Android phones and iPhones, "No internet", 4 phones at once, enough memory, and Bluetooth coming back after Wi-Fi.
  - Left: Wi-Fi inside programs on the card, with the program library (point 55).
- [ ] Setup must be very simple for young kids.
- [ ] The hub serves the web creator pages (D-013). Pages are compressed and stored on the microSD card (D-014 stack 8).

## 8. Hub features for Kit 1

- [ ] Built-in round screen faces and reactions, and showing sensor readings and the battery level on the screen (D-018).
  - Ten faces with eyes and a mouth, moving a little (D-028). Drawings: `docs/design/faces/`.
  - The radar and the sensor screens as drawn (D-028).
  - Written and tested on the computer (2026-12-24), for live mode. Pictures of the real screens: `docs/design/faces/real-faces.png` and `real-values.png`. Left: the same faces for programs on the card, and a test on a real face.
- [ ] The radar view on the screen, for robot 6 (D-018).
  - Written and tested on the computer (2026-12-24), for live mode: the hub moves the servo and draws by itself. Left: programs on the card, drawing speed, and the servo's direction on a real robot.
- [ ] Re-initialise the screen when the face module is plugged back in, using the detect wire and the screen's software reset command (D-022).
- [ ] Send nothing to the screen, and keep its signal pins quiet, until the detect wire shows a face is plugged in. Stop again when it is removed (D-022).
  - Written (2026-12-24): this and the re-initialising above. Left: test by plugging a real face in and out.
- [ ] Buzzer sounds and melodies (D-018).
- [ ] The 3 buttons (left, OK, right) (D-018).
  - Written and tested on the computer (2026-12-24): `HubButtons`. Left: the real voltages on a hub.
- [ ] A wrong-port warning on the hub screen, when an expected device is missing or the wrong kind of device is plugged in (D-006). Simple sensors have no ID chip, and learners choose the port number in code (D-006).
- [ ] TT motors through the MX1508 (D-007):
  - turns and straight driving corrected with the MPU6050 gyro;
  - distance based on time, in cm: `robot.forward(30)` means 30 cm. The learner does one short test drive and types in the measured cm (D-028);
  - motor A is the left motor, motor B the right (D-028);
  - motor speed limited so the motors average no more than about 6 V (D-009).
- [ ] MPU6050 events: pick-up and shake (robot 5), and bump detection (D-018).
- [ ] Battery level and low-battery behaviour (D-009):
  - both limits act on the weakest cell (D-028);
  - at 3.4 V, show a warning on the screen;
  - at 3.2 V, stop the motors and servos, save open files and put the hub into deep sleep;
  - then beep now and then until someone switches the hub off (D-028);
  - confirm the final values by bench testing;
  - written for the Launcher (2026-12-24): the warning, and after 10 s of "Battery empty" deep sleep with a beep every 30 s (start values). A limit counts only after 5 readings in a row, so a short dip doesn't trigger it. Left: the same inside programs, saving open files, and a real hub.
- [ ] Hub switched off while USB is connected (D-009, 2026-12-23):
  - read ESP32-S3 pin 6 at startup and while running; the switching voltage comes from the bench test (written 2026-12-24 with start values: on above 1.8 V, off below 1.2 V; the Nano's wires are off and updates are refused while the hub is off);
  - until 5 V is present, keep the ESP32's wires to the Nano off, send no motor or buzzer signals, and refuse Nano updates;
  - draw a "switch me on" picture on the round screen once, then leave the shared SPI wires quiet and use the card as little as possible;
  - tell the app, so it can show its warning;
  - return to normal when the hub is turned on.
- [ ] Hub screen messages come from a language file on the card (`/system/lang/en.json`), so a new language needs no firmware change. Use icons wherever possible (D-014 stack 10).
  - Written (2026-12-24): `firmware/hub/card.cpp`; a missing word stays English. The English file is `firmware/card/system/lang/en.json`; a test keeps it the same as the firmware. The app can choose the language with `settings.set`. **Not decided yet:** when the app puts the language files on the card.

## 9. Hub library

- [ ] The hub library that the blocks' generated C++ uses (D-011, D-014 stack 6). How it behaves: D-028 points 59–68 (2026-12-24).
  - Written (2026-12-24): `firmware/libraries/Mihawk/`. The parts it shares with live mode are in `firmware/libraries/MihawkRobot/src/Actions.cpp`; the hub's real parts moved to `firmware/libraries/MihawkHub/`. 24 tests run learner programs on a pretend robot (`firmware/tests/program.test.mjs`).
  - Left: everything on a real hub, with `firmware/tests/slot-program/`; also the memory that is left for the learner's code.
  - Hub switched off during a program, with the USB cable in: the hub goes back to the Launcher, as it does without the cable (point 3). A program that starts while the hub is off waits for it.
  - The commands for motion events, a held button, the turned degrees, values on the screen and the radar: D-028 point 67 (written and tested on the computer, 2026-12-24).
  - **Not decided yet:** the names of the commands for melodies, servo off and the battery level as a number (Kit 1 has no blocks for the last two, D-029 point 3); and what the screen shows before the program's first face (now: nothing).
  - Programs don't answer the app's messages: over USB the app restarts the hub into the Launcher first (`docs/protocol/app-to-hub.md`).
- [ ] Its friendly layer and raw Arduino layer are locked in D-020. Lessons start with the friendly layer, for example `robot.forward(30)`, `face.show(HAPPY)` and `sonar.distance()`.
- [ ] Port names in both layers, never chip pin numbers, for example `digitalWrite(PORT1_A, HIGH)` (D-020, 2026-12-23). One table in the library holds the real pins. The names: `PORT1_A`, `PORT1_B` up to `PORT5_B`, `SERVO1`, `SERVO2`, `MOTOR_A` and `MOTOR_B` (D-028).
  - Written (2026-12-24): `pinMode`, `digitalWrite`, `digitalRead`, `analogRead`, `analogWrite`, `pulseIn` and `Servo`. The motors take `analogWrite` from -255 (backwards) to 255.
- [ ] Exact timing on the sensor ports (such as `pulseIn`) is measured by the Nano *(verify by testing on the hub boards, when the full order arrives; D-004, 2026-12-24)* (D-020).
  - Written (2026-12-24). The test program measures the same distance in both ways: `d` and `p` in its Serial Monitor.
