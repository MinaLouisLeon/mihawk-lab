# Licence register

Every third-party tool, library, font, image and model we adopt goes here (D-002). Each entry gives the name, the licence, a link, and whether commercial use is allowed. The project itself is for education and is non-commercial (D-002 owner note).

Rules (D-014):
- A bundled tool's licence must allow redistribution inside our app.
- GPL tools are shipped as separate programs, with their source offered.

Status: **checked** means the licence was read from the project's own files or package metadata; **to check** means the licence must be confirmed before use.

## Design tools (D-025)

- **KiCad**: GPL-3.0-or-later. https://www.kicad.org. Commercial use: yes. Used for the carrier, face module and breakout PCBs. Not bundled. Status: to check.
- **Sculta**: GPL-3.0 (GitHub reports `GPL-3.0`; D-025 records GPL-3.0-or-later, so confirm the "or later" wording in its licence file). https://github.com/wrong-nebula/sculta. Commercial use: yes. Used for the mechanical parts. Not bundled. Status: checked (GitHub licence metadata).
  - Export formats (D-025 *verify*): its README lists STEP (AP214), STL, DXF and SVG among its export formats, plus 3MF. Checked against the README on 2026-12-22, not yet tested by exporting a real part.

## Tools in the compiler pack (D-014, D-025, D-026)

These are not in the installer: they are in the compiler pack, published on GitHub Releases. Pinned versions are in `tools/bundle/versions.json`.

- **arduino-cli** 1.6.1: GPL-3.0. https://github.com/arduino/arduino-cli. Commercial use: yes. Shipped as a separate program; source must be offered. Status: checked (LICENSE.txt in the release archive).
- **arduino-esp32 core** 4.0.0: LGPL-2.1. https://github.com/espressif/arduino-esp32. Commercial use: yes. Status: to check.
- **ArduinoCore-avr** 1.8.8: LGPL-2.1. https://github.com/arduino/ArduinoCore-avr. Commercial use: yes. Status: to check.
- **esptool** (version set by the ESP32 core): GPL-2.0-or-later. https://github.com/espressif/esptool. Commercial use: yes. Separate program; source must be offered. Status: checked (2026-12-24).
  - **esptool 5.3.1** also ships inside the app, alone and as a separate program, so "Restore hub" and hub updates work without the compiler pack (D-029 point 9). Its licence file and the address of its source are next to it, in `resources/esptool`. It is GPL-2.0-or-later: checked (LICENSE and README.md in the release archive, 2026-12-24). It carries Espressif's small flasher program, https://github.com/espressif/esp-flasher-stub.
- **avrdude** (version set by the AVR core): GPL-2.0-or-later. https://github.com/avrdudes/avrdude. Commercial use: yes. Separate program; source must be offered. Status: to check.
- **clangd** 23.1.0: Apache-2.0 WITH LLVM-exception. https://github.com/clangd/clangd. Commercial use: yes. Status: to check.
- **ngspice** (version not pinned yet): BSD-3-Clause. Compiled to WebAssembly and shipped inside the app, not in the compiler pack (D-026). https://ngspice.sourceforge.io. Commercial use: yes. Status: to check.

## Libraries in use (stage 0)

Versions are in `pnpm-lock.yaml`.

- **Electron** 45.8.2: MIT. https://github.com/electron/electron. Commercial use: yes. Status: checked (package metadata).
- **electron-builder** 26.18.0: MIT. https://github.com/electron-userland/electron-builder. Commercial use: yes. Status: checked (package metadata).
- **React / React DOM** 19.3.1: MIT. https://github.com/facebook/react. Commercial use: yes. Status: checked (package metadata).
- **Vite** 8.4.5: MIT. https://github.com/vitejs/vite. Commercial use: yes. Status: checked (package metadata).
- **@vitejs/plugin-react** 6.3.1: MIT. https://github.com/vitejs/vite-plugin-react. Commercial use: yes. Status: checked (package metadata).
- **Next.js** 16.5.3: MIT. https://github.com/vercel/next.js. Commercial use: yes. Status: checked (package metadata).
- **TypeScript** 7.1.2: Apache-2.0. https://github.com/microsoft/TypeScript. Commercial use: yes. Status: checked (package metadata).
- **Turborepo** 2.11.17: MIT. https://github.com/vercel/turborepo. Commercial use: yes. Status: checked (package metadata).
- **serialport** 13.0.0 (USB serial in the desktop app; its native part comes ready-built as `@serialport/bindings-cpp` 13.0.0, also MIT): MIT. https://github.com/serialport/node-serialport. Commercial use: yes. Status: checked (package metadata and licence file, 2026-12-24).
- **use-intl** 4.16.2 (the desktop screens' sentences; it brings `intl-messageformat` 12.2.2, BSD-3-Clause, and small MIT libraries): MIT. https://github.com/amannn/next-intl. Commercial use: yes. Status: checked (package metadata and licence file, 2026-12-24).
- **fflate** 0.8.4 (the desktop app's project files, D-029 point 13; no dependencies): MIT. https://github.com/101arrowz/fflate. Commercial use: yes. Status: checked (package metadata and licence file, 2026-12-24).
- **Blockly** 13.5.1 (the block editor, D-014): Apache-2.0. https://github.com/RaspberryPiFoundation/blockly. Commercial use: yes. Status: checked (package metadata and licence file, 2026-12-24). Its peer `jsdom` (MIT) is installed with it for development.
- **JS-Interpreter** 6.0.2 (runs the blocks in the app, D-014 stack 6; from the package `js-interpreter`, which packs Neil Fraser's original and also brings `minimist`, MIT, for its command line): Apache-2.0. https://github.com/NeilFraser/JS-Interpreter. Commercial use: yes. Status: checked (package metadata and licence file, and its source compared with the original, 2026-12-24).
- **dnd-kit** 6.3.1 (`@dnd-kit/core`: dragging the buttons of the phone page, D-014): MIT. https://github.com/clauderic/dnd-kit. Commercial use: yes. Status: checked (package metadata and licence file, 2026-12-24).
- **Zustand** 5.1.1 (what the desktop screens remember, D-014): MIT. https://github.com/pmndrs/zustand. Commercial use: yes. Status: checked (package metadata and licence file, 2026-12-24).
- **supabase-js** 2.121.0: MIT. https://github.com/supabase/supabase-js. Commercial use: yes. Used by the courses upload script. Status: checked (package metadata).

## Libraries approved but not added yet (D-014, D-025)

Each must have its licence checked before use.

- **dnd-kit**: MIT. https://github.com/clauderic/dnd-kit. Status: to check.
- **next-intl**: MIT. https://github.com/amannn/next-intl. Status: to check.
- **Tailwind CSS** 4: MIT. https://github.com/tailwindlabs/tailwindcss. Status: to check.
- **bonjour-service**: MIT. https://github.com/onlxltd/bonjour-service. Status: to check.
- **Aedes**: MIT. https://github.com/moscajs/aedes. Status: to check.
- **uPlot**: MIT. https://github.com/leeoniya/uPlot. Status: to check.
- **Papa Parse**: MIT. https://github.com/mholt/PapaParse. Status: to check.
- **QR code library inside the ESP32 tools** (Espressif `esp_qrcode`, in use): Apache-2.0. https://components.espressif.com/components/espressif/qrcode. Commercial use: yes. Status: checked (licence line in its header file, 2026-12-24). It replaces ricmoo's QRCode (D-028).
- **LovyanGFX** 1.3.2 (in use): FreeBSD (BSD-2-Clause); its licence file also carries the Adafruit header its code comes from. https://github.com/lovyan03/LovyanGFX. Commercial use: yes. Status: checked for the code (its licence file, 2026-12-24); its bundled fonts have their own licences, but we use none of them.
- **LVGL** 9.6.1 (in use): MIT. https://github.com/lvgl/lvgl. Commercial use: yes. Status: checked (its licence file, 2026-12-24).
- **NimBLE-Arduino** 2.6.1: Apache-2.0. https://github.com/h2zero/NimBLE-Arduino. Commercial use: yes. Status: checked (its licence file, 2026-12-24).
- **cJSON inside the ESP32 tools** (in use, reads the small files on the card): MIT. https://github.com/DaveGamble/cJSON. Commercial use: yes. Status: checked (licence text in its header file, 2026-12-24).
- **PicoMQTT**: *verify* (D-014). https://github.com/mlesniew/PicoMQTT. Status: to check.

## Fonts

- **Cairo** (Arabic letters in the desktop app, from the package `@fontsource/cairo` 5.3.1, D-029 point 20): OFL-1.1. https://github.com/Gue3bara/Cairo. Commercial use: yes. Status: checked (licence file in the package, 2026-12-24).
- **Manrope** (hub screen and desktop app, from the package `@fontsource/manrope` 5.3.2): OFL-1.1. https://github.com/sharanda/manrope. Commercial use: yes. Status: checked (package metadata, 2026-12-24).

## Tools that make the hub's fonts and pictures (not shipped)

- **lv_font_conv** 1.5.3: MIT. https://github.com/lvgl/lv_font_conv. Commercial use: yes. Status: checked (package metadata, 2026-12-24).
- **resvg-js** 2.6.2: MPL-2.0. https://github.com/yisibl/resvg-js. Commercial use: yes. Status: checked (package metadata, 2026-12-24).

## Test tools

- **avr8js** 0.21.1: MIT. https://github.com/wokwi/avr8js. Commercial use: yes. Used to test the Nano firmware; also approved for the Kit 2 simulator (D-014). Status: checked (package metadata).

## Services

- **Supabase**: Apache-2.0 (platform). https://supabase.com. Hosted free tier; limits to verify (D-014). Status: to check.
