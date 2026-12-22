# Research 05: Software features, candidate tools and where each can run

Status: draft for D-011 to D-014. This lists every software feature already locked in DECISIONS.md, the open-source tools and libraries that could build each one, and whether each can run in a browser, needs a desktop app, or runs on the hardware.

**Licences** are from memory. Every one must be checked before adoption and added to the licence register (D-002). Entries marked *(verify)* are the least certain.

**Browser limits that drive the "where" column:**
- **Web Serial** (USB): desktop Chrome, Edge and Opera only. Not Firefox, not Safari, not iPhone or iPad.
- **Web Bluetooth:** Chrome and Edge on desktop and Android. Not iPhone or iPad.
- **Browsers can't discover devices on the network** (mDNS) or open raw network connections. They also can't run large native programs, such as the ESP32 compiler.
- **No-server rule (D-021):** nothing may depend on an online compile service or a cloud backend.

**"Where" key:**
- **Web**: works in a browser.
- **Desktop**: needs a desktop app.
- **Hub**: runs on the hardware.
- **Either**: works in both web and desktop.

---

## 1. Block editor (D-011)

| Feature | Candidate tools | Licence | Where |
|---|---|---|---|
| Block mode (Scratch style) | **Blockly** (Google) or **scratch-blocks** (Scratch's fork of Blockly); the full **scratch-gui** for a Scratch-like interface | Apache-2.0; Apache-2.0; BSD-3-Clause *(verify)* | Either |
| Picture mode (ScratchJr style, horizontal icon blocks) | Blockly with horizontal custom blocks; **ScratchJr** source as reference | Apache-2.0; BSD-3-Clause *(verify)* | Either |
| Blocks to Arduino C++ (generator) | Blockly code generators (custom generator for our library) | Apache-2.0 | Either |
| Right-to-left support, translations | Blockly built-in RTL and message files | Apache-2.0 | Either |
| Read-only code view (Kit 2), linked highlighting | **CodeMirror 6** or **Monaco Editor** | MIT; MIT | Either |

## 2. Running code: live mode and upload mode (D-011, D-014)

| Feature | Candidate tools | Licence | Where |
|---|---|---|---|
| **Live mode, option A: "tethered"** (the program runs in the app and sends commands to the hub over USB, Bluetooth LE or Wi-Fi) | A custom protocol, with **Firmata / ConfigurableFirmata** as reference | LGPL-2.1 (reference only) | App: Either. Hub: firmware. |
| **Live mode, option B: an interpreter on the hub** (blocks turned into bytecode that the hub runs by itself) | A custom VM, **wasm3** (WebAssembly runtime), **Elk** (small JS engine), **Lua** | MIT; MIT; AGPL or commercial *(verify, likely unsuitable)*; MIT | Hub |
| Compile Arduino C++ for the ESP32 and Uno | **arduino-cli** with the **arduino-esp32** and **ArduinoCore-avr** cores | GPL-3.0; LGPL-2.1 *(verify)*; LGPL-2.1 | **Desktop only.** Too big for a browser, and the no-server rule rules out cloud compiling. |
| Upload to the ESP32 by cable | **esptool** (desktop) or **esptool-js** (browser, over Web Serial) | GPL-2.0; Apache-2.0 | Either (browser: Chrome or Edge only) |
| Upload to the Uno by cable | **avrdude** (desktop) or **avrgirl-arduino** / stk500 JS ports over Web Serial | GPL-2.0; MIT *(verify browser support)* | Either (browser: Chrome or Edge only) |
| Upload over Wi-Fi (OTA) | ESP-IDF / ArduinoOTA on the hub; upload over HTTP from the app | Apache-2.0 / LGPL-2.1 | Either (the browser must be able to reach the hub) |
| Arduino IDE handoff (Kit 3) | Export the project as an .ino plus our library | — | Either (a file download) |

## 3. Code editor, Kits 3 and 4 (D-020, D-021)

| Feature | Candidate tools | Licence | Where |
|---|---|---|---|
| Editor, autocomplete, templates | **Monaco Editor** or **CodeMirror 6**; C++ autocomplete from **clangd** (desktop) or simple keyword lists (browser) | MIT; MIT; Apache-2.0 with LLVM exception | Editor: Either. Full C++ autocomplete: Desktop. |
| Plain-language compiler errors | Our own rules that parse the compiler's output | — | Desktop (where the compiler runs) |
| Serial Monitor and Plotter | Web Serial (browser) or a native serial library (desktop); charts with **uPlot** or **Chart.js** | —; MIT; MIT | Either |
| Snapshots | Local project files with version history | — | Either |
| HTML, CSS and JS code view (Kit 4) | Monaco or CodeMirror | MIT | Either |

## 4. Simulator (D-012, D-019, D-020, D-021)

| Feature | Candidate tools | Licence | Where |
|---|---|---|---|
| Uno and ATmega328P emulation (runs the real compiled code) | **avr8js** (the open-source core of Wokwi's AVR simulator) | MIT | Either |
| Step-by-step C++ debugging with variable watch | avr8js plus a GDB stub, and source mapping from the compiler's debug info | MIT | Either for running. Needs the compiled file (Desktop compile). |
| ESP32 emulation (the hub's real code) | **QEMU, Espressif fork** (heavy, native), or a "virtual hub" that simulates our library instead of the chip | GPL-2.0 *(verify)*; — | QEMU: Desktop only. Virtual hub: Either. |
| Analog circuits (series and parallel, the fading capacitor, transistors, safe mistakes) | **ngspice** compiled to WebAssembly, **CircuitJS1** (Falstad) as engine or reference, or our own simple solver | BSD-3-Clause; GPL-2.0; — | Either |
| Breadboard view and part graphics | **@wokwi/elements** (web components: LEDs, LCD, servo and more), **Fritzing parts** artwork | MIT; CC-BY-SA 3.0 (attribution and share-alike) | Either |
| Schematic view and symbols | **KiCad symbol library** artwork | CC-BY-SA 4.0 with exception *(verify)* | Either |
| Interactive sensors, virtual RFID card, clicking relay | Our own UI components | — | Either |
| Several virtual hubs exchanging ESP-NOW and MQTT messages | Our own simulated network | — | Either |
| 3D robot preview (walker gait, arm moves) | **Three.js**, a URDF loader | MIT; Apache-2.0 | Either |

## 5. Web creator and screen designer (D-013, D-019 to D-021)

| Feature | Candidate tools | Licence | Where |
|---|---|---|---|
| Drag-and-drop page builder | **GrapesJS** (web page builder) or a custom builder on our own widgets | BSD-3-Clause | Either |
| Page logic, App Inventor style | Blockly events ("when button pressed, then…") | Apache-2.0 | Either |
| Widgets: gauge, value, chart, alert, slider, joystick, toggle, dial, camera view | Chart.js or uPlot for charts; small custom widgets; **nipplejs** for the joystick | MIT; MIT | Either (the design tool). The finished pages run on the hub. |
| Serving pages from the hub, live updates | **ESPAsyncWebServer** with WebSockets, or ESP-IDF's HTTP server | LGPL-3.0 *(verify)*; Apache-2.0 | Hub |
| Screen designer (round screen and touch screen) | **LVGL** (graphics library) on the hub; an LVGL design tool such as **EEZ Studio** as reference | MIT; GPL-3.0 *(verify)* | Designer: Either. Display: Hub. |
| Display drivers (GC9A01, ILI9341 and touch) | **LovyanGFX** or **TFT_eSPI** | FreeBSD *(verify)*; mixed FreeBSD/MIT *(verify)* | Hub |

## 6. Network, data and security tools (D-021)

| Feature | Candidate tools | Licence | Where |
|---|---|---|---|
| Device finder (list hubs and cameras on the network) | mDNS discovery (e.g. **bonjour-service**, or native) | MIT | **Desktop only** (browsers can't do mDNS). The browser fallback is the hub's fixed hotspot address or a QR code. |
| MQTT message viewer | **MQTT.js** (over WebSockets in a browser, TCP on desktop) | MIT | Desktop easily. Browser only if the broker supports WebSockets. |
| MQTT broker on a hub | **PicoMQTT** or **sMQTTBroker** | LGPL-3.0 *(verify)*; MIT *(verify)* | Hub |
| MQTT broker on a laptop | **Mosquitto**, or **Aedes** inside the desktop app | EPL-2.0/EDL-1.0; MIT | Desktop |
| ESP-NOW pairing helper | ESP-IDF ESP-NOW; the app sends pairing commands to the hubs | Apache-2.0 | App: Either. Radio: Hub. |
| Bluetooth LE | **NimBLE-Arduino** on the hub; Web Bluetooth or a native BLE library in the app | Apache-2.0 | App: Either (no iPhone browser). Hub. |
| Logging wizard, chart viewer, spreadsheet (CSV) export | Our own UI; **Papa Parse** for CSV; uPlot or Chart.js | MIT | Either |
| Change the hub password, wipe all data | Commands over USB or Wi-Fi | — | Either |
| Hub voltmeter app (Kit 2) | Live-mode reading plus a gauge widget | — | Either |

## 7. Firmware (hardware side)

| Feature | Candidate tools | Licence | Where |
|---|---|---|---|
| Hub firmware base | **arduino-esp32** on ESP-IDF | LGPL-2.1 *(verify)* / Apache-2.0 | Hub |
| Unique Wi-Fi name and password, QR code on the screen | ESP32 chip ID; **QRCode** (ricmoo) | MIT *(verify)* | Hub |
| Face animations, wrong-port and low-battery warnings | LVGL or LovyanGFX sprites | MIT; FreeBSD | Hub |
| Time from the RTC | **RTClib** (Adafruit) | MIT | Hub |
| ATmega328P helper firmware (ports, software PWM, servos, pulse counting, I²C protocol) | **ArduinoCore-avr**, Wire (I²C slave), Servo; ConfigurableFirmata as reference | LGPL-2.1 | ATmega |
| Updating the ATmega from the ESP32 | ESP32 acting as an ISP or UART bootloader programmer (e.g. an ESP-AVRISP-style approach) | LGPL *(verify)* | Hub |
| ESP32-CAM streaming | **esp32-camera** driver with an MJPEG stream server | Apache-2.0 | ESP32-CAM |
| Two-layer hub library, for the hub and the Uno | Our own C++ library (friendly layer over the Arduino API) | Our licence (D-002) | Hub, Uno, simulator |

## 8. Platform, languages and lessons (D-014, D-015, D-016)

| Feature | Candidate tools | Licence | Where |
|---|---|---|---|
| Desktop shell | **Electron** (bundles Chromium, so Web Serial and Bluetooth work everywhere) or **Tauri** (uses the system web view; macOS's has no Web Serial, so it needs native serial plugins) | MIT; MIT / Apache-2.0 | Desktop |
| Installable offline web app | Progressive Web App (service worker) | — | Web |
| App UI framework | **React**, **Vue** or **Svelte** | MIT | Either |
| Localization and right-to-left | **i18next** (+ react-i18next) or **FormatJS**; CSS logical properties for RTL | MIT; MIT | Either |
| Lessons written once, published three ways | Markdown with **Docusaurus**, **VitePress** or **MkDocs** (website, built-in translation support); PDF via **Paged.js** or **Pandoc** | MIT; MIT; BSD-2-Clause; MIT; GPL-2.0 (the tool, not the output) | Website: Web. In-app lessons: Either. |
| Fonts (including future Arabic) | Open fonts under the SIL Open Font License (e.g. Noto) | OFL-1.1 | Either |

---

## 9. What this means for "desktop vs website" (input for the decision, not a decision)

**Must be desktop (or need a desktop helper program):**
- Compiling Arduino C++ (upload mode, Kit 3 code, the Arduino IDE handoff).
- Plain-language compiler errors and full C++ autocomplete.
- Device finder (mDNS).
- A laptop MQTT broker.
- ESP32 emulation with QEMU, if we choose it.

**Works in a browser (Chrome or Edge for USB):**
- Block editor.
- Live mode.
- Simulator, except ESP32 emulation with QEMU.
- Web creator and screen designer.
- Data tools.
- Lessons.
- Upload of an already compiled program.

**Never works in an iPhone or iPad browser:** USB and Bluetooth. Tablets would be limited to the simulator, lessons, and Wi-Fi features.

**Possible shapes to discuss:**
1. **Desktop app only** (Electron): everything offline in one app.
2. **Desktop app plus a website:** the website has lessons, the simulator, blocks with live mode, and the web creator. The desktop app adds compiling and network tools.
3. **Website plus a small desktop helper:** the main app is a website. A tiny local helper handles compiling, mDNS and the broker.
