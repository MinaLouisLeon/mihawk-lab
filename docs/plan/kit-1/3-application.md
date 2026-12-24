# Kit 1, Step 3: Application (desktop app)

The desktop app has every feature (D-014). Every tool and program it needs ships inside it, except the compiler files, and it never depends on tools installed on the user's machine (D-014). The compiler files come as a compiler pack, downloaded or installed from a file on first use (D-026).

The shared setup is built here, because Kit 1 is the first kit. Kits 2–4 build on it.

## 1. Repository (D-014)

- [ ] A pnpm workspaces + Turborepo monorepo with these folders:
  - `apps/desktop`
  - `apps/website`
  - `packages/ui`
  - `packages/blocks`
  - `packages/simulator`
  - `packages/i18n`
- [ ] Shared packages are plain TypeScript libraries, usable by both Vite and Next.js.
- [ ] The software and hardware stay open source in this public monorepo. The full folder layout is set up in stage 0 (`../stage-0-repository.md`, D-025).
- [ ] Start the licence register with these software decisions (D-002).

## 2. App shell (D-014 stack 1–2)

- [ ] Electron (MIT). It bundles its own Chromium, so Web Serial and Web Bluetooth behave the same on Windows, macOS and Linux. Node.js runs the bundled compiler.
- [ ] TypeScript, React and Vite.

## 3. Languages (D-016, D-014 stack 10)

- [ ] use-intl (MIT) in the app, sharing its translation files with the website.
- [ ] English first. Layouts, the block editor and lesson panels support RTL from the start.
- [ ] No hard-coded user-facing text.
- [ ] Code stays in English, as LTR text inside RTL layouts.
- [ ] Fonts must have licences that allow our use (licence register).

## 4. Block editor (D-011, D-014 stack 3)

- [ ] Blockly (Apache-2.0).
- [ ] One block editor with two modes:
  - **Picture mode** for ages 6–7: large icon blocks, ScratchJr style, almost no text. It uses our own horizontal, large-icon renderer.
  - **Block mode** for ages 8+: Scratch-style text and icon blocks, using Blockly's Zelos renderer.
- [ ] The same robots and lessons work in both modes.
- [ ] One set of block definitions generates three things:
  - C++ for upload;
  - live-mode commands;
  - later, web creator logic.
- [ ] Connect Blockly's message files to our translation files (D-014 stack 10).
- [ ] Kit 1 blocks must cover the Kit 1 coding skills (D-018): sequences, loops, events, conditions, simple variables, debugging, and parallel actions.
- [ ] Kit 1 blocks must cover the Kit 1 hardware: motors with gyro turns, servos, distance, line, motion sensors, buttons, faces and the buzzer (D-018).

## 5. Running code (D-011, D-014 stack 5–6)

- [ ] **Live mode**, the default for Kit 1:
  - blocks run in the app on JS-Interpreter (Apache-2.0), with block highlighting, pause and step;
  - each action is sent as a command to the hub over USB, Bluetooth LE or Wi-Fi, with the same message list (D-028);
  - test drive for distances: the learner types in the measured cm (D-028);
  - before blocks start, the app stops a running program and brings the hub back to the Launcher (D-028);
  - Bluetooth (D-028 points 32–39): a list of hubs nearby, the ones this computer knows first, then by name; the secret key of each hub kept on the computer; the computer's name, changeable in the settings; 30 seconds of reconnecting after a lost link, then blocks wait for the learner;
  - friendly messages for a motion sensor that doesn't work and for a turn that got stuck (D-028).
- [ ] **Upload mode:** blocks generate Arduino C++, which is compiled and saved on the robot. Untethered, fast robots (sumo, line race) use upload mode.
- [ ] Hub-off warning (D-009, 2026-12-23): when the hub reports that it runs from USB only, show "Your hub is switched off. Turn it on to use motors, servos and sensors." It disappears when the hub is turned on. Uploading code to the ESP32 still works. The text is in the translation files (D-016).
- [ ] Compiler and upload: arduino-cli (GPL-3.0), a separate program with its source offered. It comes in the compiler pack (D-026) with:
  - the arduino-esp32 and ArduinoCore-avr board files, trimmed to the classic ESP32 and the ATmega328P;
  - esptool and avrdude;
  - clangd.
- [ ] Shipped inside the app, never downloaded (D-026): our own libraries (`firmware/libraries`, including the Mihawk library), passed to arduino-cli with `--libraries`, and our compiled firmware images (hub Launcher, ATmega helper, ESP32-CAM).
- [ ] Compiler files on first use (D-026):
  - at every launch, check for the compiler files and use them if they are there and complete;
  - if they are missing, a dialog offers **Download** (from the GitHub release named after the pack version, with checksum and free-space checks and resume) or **Install from file** (a pack file, for example from a USB stick);
  - Settings: a "Compiler files folder" option; when it is not set, use the default folder (Windows: `C:\Users\<name>\AppData\Local\Mihawk Lab\compiler\<pack version>`; macOS: `~/Library/Application Support/Mihawk Lab/compiler/<pack version>`; Linux: `~/.local/share/mihawk-lab/compiler/<pack version>`, or under `$XDG_DATA_HOME` when it is set);
  - one folder per pack version, so an app update does not break older files;
  - check a chosen folder and explain problems: admin rights needed, drive not connected, Arabic letters in the path, Windows' 260-character path limit.
- [ ] Hub core files ship pre-compiled, so the first upload compiles in seconds *(verify by testing)*. In the size test (2026-12-24), the first build took about 9 minutes and later builds about 80 seconds, without pre-compiled files. They ship inside the app, built for the app's compiler pack version (D-026).

## 6. Hub files (D-014)

- [ ] File tree in the app, over USB or Wi-Fi:
  - view, delete, upload, download and rename files and slots;
  - format the card as FAT32;
  - `/system` is protected.
- [ ] Saving a program on the hub (D-028 points 40–47): the steps are in `docs/protocol/app-to-hub.md`.
  - Send it packed at 921,600 baud. If that fails, use 115,200; if the hub can't unpack, send it unpacked.
  - The project's hidden ID finds its slot. A new project gets the lowest free number, up to 99.
  - After saving, tell the learner to press OK on the hub. The app never starts a saved program by itself.
  - When the hub is off, ask to switch it on. When the card can't be read, offer to format it, after a warning that everything on it is erased. After formatting, put the default `/system` files back.
- [ ] When the hub connects over USB, check the pictures on its card and put them back if they are missing or old (D-028 point 58). The app's copy is `card-pictures.bin` in the firmware images. A face block without a card shows a friendly message (point 57).
- [ ] Settings: a "New Wi-Fi password" button, over USB only (D-028 point 54).
- [ ] Project file: one `.mihawk` file per project (a zip). It holds:
  - `project.json` (name, hidden ID, kit, mode, board, format version);
  - blocks (Blockly JSON) and/or C++ code;
  - web pages and screen designs;
  - images and sounds;
  - the simulator circuit and snapshots.
- [ ] The project file's layout matches the card's slot folders, so "Send to hub" writes it straight into a slot. When saving a program, the learner picks its icon for the hub screen, one of the ten in `firmware/art/programs/` (all except `phone`, the Launcher's own), and types a name of up to 24 letters (D-028).
- [ ] Projects are saved locally in the user's Documents folder. The format version lets later apps open older projects.

## 7. Web creator, remote-control mode (D-013, D-018, D-014 stack 8)

- [ ] Our own drag-and-drop builder, in React with dnd-kit (MIT), on a phone-shaped canvas.
- [ ] Our own widgets, with Blockly for page logic.
- [ ] Kit 1 scope: simple drag-and-drop remote-control buttons (D-013), for robot 9, the phone remote car.
- [ ] The pages say "Someone else is driving" when another phone or app is connected, and try again (D-028 point 52).
- [ ] Export: clean HTML, CSS and JS, plus a tiny runtime script that connects widgets to the hub over WebSockets.
- [ ] Pages are compressed and stored on the hub's microSD card.

## 8. Installers and updates (D-025)

- [ ] Installers for Windows, macOS (Apple Silicon and Intel) and Linux (.deb and .rpm), made with electron-builder and built by the GitHub Actions release workflow.
- [ ] Libraries for Kit 1: serialport (USB serial), Electron's built-in Web Bluetooth, and Zustand (app state). Add each to the licence register (D-025).
- [ ] No code signing at first.
- [ ] Updates by manual download: the app shows that a new version exists, and the teacher downloads it from GitHub Releases.
- [ ] The app offers hub firmware updates over USB; the hub then updates the Nano by itself (D-028).
- [ ] A "Restore hub" button puts the Launcher back on the hub (D-028).

## 9. Faces and melodies (D-018)

- [ ] Faces: built-in faces only for ages 6–8. There is no face editor in Kit 1. Blocks pick a built-in face, or show sensor readings or the battery level on the round screen.
- [ ] Melodies: melody (note) blocks in the block editor, plus a small on-screen piano that records the notes you tap into a melody block.
