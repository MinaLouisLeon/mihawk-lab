# Kit 1, Step 3: Application (desktop app)

The desktop app has every feature (D-014). Every tool and program it needs ships inside it, except the compiler files, and it never depends on tools installed on the user's machine (D-014). The compiler files come as a compiler pack, downloaded or installed from a file on first use (D-026).

The shared setup is built here, because Kit 1 is the first kit. Kits 2–4 build on it.

## 1. Repository (D-014)

- [x] A pnpm workspaces + Turborepo monorepo with these folders:
  - `apps/desktop`
  - `apps/website`
  - `packages/ui`
  - `packages/blocks`
  - `packages/simulator`
  - `packages/i18n`
- [x] Shared packages are plain TypeScript libraries, usable by both Vite and Next.js.
- [x] The software and hardware stay open source in this public monorepo. The full folder layout is set up in stage 0 (`../stage-0-repository.md`, D-025).
- [x] Start the licence register with these software decisions (D-002).

## 2. App shell (D-014 stack 1–2)

- [x] Electron (MIT). It bundles its own Chromium, so Web Serial and Web Bluetooth behave the same on Windows, macOS and Linux. Node.js runs the bundled compiler. USB uses serialport in the app instead of Web Serial (D-025).
- [x] TypeScript, React and Vite.
- [ ] Pictures of the main screens, approved by the owner before they are built (D-029 point 1). The style of the screens and of the blocks is approved (pictures 3 and 4, both modes). Pictures 6, 7, 10 and 11 are redrawn with that block style. Left: the owner looks at the screens that were built without a picture: "Programs and files", the test drive, the bar about a new app version, and the "Phone page" card in "New project".
- [ ] Connecting by USB: a "Connect" button that shows only our hubs, and connects at once if there is just one (D-029 point 5).
  - Written (2026-12-24): the connection itself, `apps/desktop/src/main/hub/`. 27 tests run it against the real hub code on the computer. The button is there, and the app shows only our hubs. Left: a real hub.
- [ ] Connecting by Wi-Fi: the learner joins the hub's network, then presses "Connect by Wi-Fi" (D-029 point 11).
  - Built (2026-12-24), and tested with the pretend hub over a real WebSocket. Left: a real hub.

## 3. Languages (D-016, D-014 stack 10)

- [x] use-intl (MIT) in the app, sharing its translation files with the website.
- [x] English first. Layouts, the block editor and lesson panels support RTL from the start. There are no lesson panels in the app: lessons are on the website (D-015).
- [x] No hard-coded user-facing text.
- [ ] Code stays in English, as LTR text inside RTL layouts. The Serial Monitor is LTR in every language. Left: the code view, which starts in Kit 2 (D-014 stack 4).
- [x] Fonts must have licences that allow our use (licence register). Manrope, and Cairo for Arabic letters (D-029 point 20), both OFL-1.1, inside the app.

## 4. Block editor (D-011, D-014 stack 3)

- [x] Blockly (Apache-2.0).
- [x] One block editor with two modes:
  - **Picture mode** for ages 6–7: large icon blocks, ScratchJr style, almost no text. It uses our own horizontal, large-icon renderer.
  - **Block mode** for ages 8+: Scratch-style text and icon blocks, using Blockly's Zelos renderer.
- [x] The same robots and lessons work in both modes. The table of the 10 robots is in `docs/design/app/blocks.md`. The lessons check it again when they are written.
- [x] The learner chooses the mode for each new project. Picture mode can change to Block mode, but not back: tapping the project's name opens a menu with "Rename" and "Change to Block mode", and the app asks "Are you sure?" first (D-029 point 2, 2026-12-24).
- [x] The full list of Kit 1 blocks for both modes, approved by the owner (D-029 point 3). The list is approved (`docs/design/app/blocks.md`). Built (2026-12-24): each block runs live and as C++ in tests with the pretend hub; not yet on a real hub.
- [x] One set of block definitions generates three things:
  - C++ for upload;
  - live-mode commands;
  - later, web creator logic (used now by the phone page).
- [x] Connect Blockly's message files to our translation files (D-014 stack 10).
- [x] Kit 1 blocks must cover the Kit 1 coding skills (D-018): sequences, loops, events, conditions, simple variables, debugging, and parallel actions. Picture mode has no variables, as approved (`docs/design/app/blocks.md`).
- [x] Kit 1 blocks must cover the Kit 1 hardware: motors with gyro turns, servos, distance, line, motion sensors, buttons, faces and the buzzer (D-018).

## 5. Running code (D-011, D-014 stack 5–6)

- [x] A big "Run" button (live mode) and a separate "Save to robot" button (upload mode). Step-by-step and the Serial Monitor only in Block mode (D-029 point 4).
- [ ] **Live mode**, the default for Kit 1:
  - blocks run in the app on JS-Interpreter (Apache-2.0), with block highlighting, pause and step;
  - each action is sent as a command to the hub over USB, Bluetooth LE or Wi-Fi, with the same message list (D-028);
  - test drive for distances: the learner types in the measured cm (D-028). Built, in Settings;
  - before blocks start, the app stops a running program and brings the hub back to the Launcher (D-028);
  - Bluetooth (D-028 points 32–39): a list of hubs nearby, the ones this computer knows first, then by name; the secret key of each hub kept on the computer; the computer's name, changeable in the settings; 30 seconds of reconnecting after a lost link, then blocks wait for the learner;
  - friendly messages for a motion sensor that doesn't work and for a turn that got stuck (D-028).
  - Everything in this list is built, and tested with the pretend hub over USB, Bluetooth and Wi-Fi. Pause is the "Step" button while the blocks run (D-029 point 18). Left: a real hub, and a real Bluetooth radio.
- [ ] **Upload mode:** blocks generate Arduino C++, which is compiled and saved on the robot. Untethered, fast robots (sumo, line race) use upload mode. Built: the real compiler makes the program (2026-12-24), and it is saved on the pretend hub. Left: a real hub.
- [x] Hub-off warning (D-009, 2026-12-23): when the hub reports that it runs from USB only, show "Your hub is switched off. Turn it on to use motors, servos and sensors." It disappears when the hub is turned on. Uploading code to the ESP32 still works. The text is in the translation files (D-016).
- [ ] Compiler and upload: arduino-cli (GPL-3.0), a separate program with its source offered. It comes in the compiler pack (D-026) with:
  - the arduino-esp32 and ArduinoCore-avr board files, trimmed to the ESP32-S3 (the hub, D-004, 2026-12-24), the classic ESP32 (the ESP32-CAM) and the ATmega328P;
  - esptool and avrdude;
  - clangd.
  - Built and used by "Save to robot". Left: the offer of the GPL programs' source, which only the notes of the pack's release name today, not the app.
- [ ] Shipped inside the app, never downloaded (D-026): our own libraries (`firmware/libraries`, including the Mihawk library), passed to arduino-cli with `--libraries`, and our compiled firmware images (hub Launcher, ATmega helper, ESP32-CAM). Built: they were in a trial Windows package (2026-12-24). Left: a real installer.
- [ ] Compiler files on first use (D-026):
  - at every launch, check for the compiler files and use them if they are there and complete;
  - if they are missing, a dialog offers **Download** (from the GitHub release named after the pack version, with checksum and free-space checks and resume) or **Install from file** (a pack file, for example from a USB stick);
  - the learner can close that window and still use Run; it opens again at the next launch, when they press "Save to robot" while the files are missing, and from a "Get the compiler files" button in Settings, under "Compiler files folder" (2026-12-24);
  - Settings: a "Compiler files folder" option; when it is not set, use the default folder (Windows: `C:\Users\<name>\AppData\Local\Mihawk Lab\compiler\<pack version>`; macOS: `~/Library/Application Support/Mihawk Lab/compiler/<pack version>`; Linux: `~/.local/share/mihawk-lab/compiler/<pack version>`, or under `$XDG_DATA_HOME` when it is set);
  - one folder per pack version, so an app update does not break older files;
  - check a chosen folder and explain problems: admin rights needed, drive not connected, Arabic letters in the path, Windows' 260-character path limit.
  - Everything in this list is built and tested. The download is tested with a small server on this computer. Left: the real download, after the pack is published.
- [ ] Compiler pack 2, with the ESP32-S3 files (D-026): made for Windows on 2026-12-24 (771 MB, 2.5 GB on disk) without the Matter headers. The longest path inside it has 175 letters (226 before), and the pack script stops if a path is ever over 180. Its checksum is pinned in the app. Checked: the app's own code installs it from the file in 14 seconds, and the installed files compile two real programs (54 s for the first, 17 s for the next). Left: publish it, make the packs for Mac and Linux, and pin the checksums of the published files.
- [x] Hub core files ship pre-compiled, so the first upload compiles in seconds *(verify by testing)*. In the size test (2026-12-24), the first build took about 9 minutes and later builds about 80 seconds, without pre-compiled files. They ship inside the app, built for the app's compiler pack version (D-026). Made (2026-12-24): `pnpm firmware:build --ready` packs the hub library into `firmware/build/ready` (50 MB). Measured on one computer: the first build takes 45 seconds (5 min 51 s without it), later builds 14 seconds. The app uses it for "Save to robot" (2026-12-24). The first build still takes under a minute, because the ESP32 board core is compiled on each computer once; the app does that in the background after the compiler files are installed, with the small text "Getting ready…" (D-029 point 22). Tested with the real pack 2 (2026-12-24): 49 s for the first program, 17 s for the second.

## 6. Hub files (D-014)

- [ ] File tree in the app, over USB or Wi-Fi:
  - view, delete, upload, download and rename files and slots;
  - format the card as FAT32;
  - `/system` is protected.
  - Built: "Programs and files", from the window that the hub's name opens. A whole program can be downloaded as one zip, and "Add a program" puts it back on a hub. Tested over USB with the pretend hub. Left: a real hub, and Wi-Fi.
- [ ] Saving a program on the hub (D-028 points 40–47): the steps are in `docs/protocol/app-to-hub.md`.
  - Send it packed at 921,600 baud. If that fails, use 115,200; if the hub can't unpack, send it unpacked.
  - The project's hidden ID finds its slot. A new project gets the lowest free number, up to 99.
  - A Cancel button; the app deletes the unfinished program (D-029 point 6). Names may be in any language: the folder is then `NN-program` (D-029 point 7).
  - After saving, tell the learner to press OK on the hub. The app never starts a saved program by itself.
  - When the hub is off, ask to switch it on. When the card can't be read, offer to format it, after a warning that everything on it is erased. After formatting, put the default `/system` files back.
  - Everything in this list is built and tested with the pretend hub. Left: a real hub.
- [ ] When the hub connects over USB, check the pictures on its card and put them back if they are missing or old (D-028 point 58). The app's copy is `card-pictures.bin` in the firmware images. A face block without a card shows a friendly message (point 57). The hub's language files go on the card in the same way (D-029 point 23). Built and tested with the pretend hub. Left: a real hub.
- [ ] Settings: a "New Wi-Fi password" button, over USB only (D-028 point 54). Built and tested with the pretend hub. Left: a real hub.
- [ ] Project file: one `.mihawkLab` file per project (a zip, made with fflate, D-029 point 13). It holds:
  - `project.json` (name, hidden ID, kit, mode, board, format version);
  - blocks (Blockly JSON) and/or C++ code;
  - web pages and screen designs;
  - images and sounds;
  - the simulator circuit and snapshots.
  - Built for what Kit 1 makes: `project.json`, blocks and phone pages; other files in a project are kept as they are. Left: C++ code, screen designs, images, sounds and the simulator, which come with the later kits that make them.
- [ ] The project file's layout matches the card's slot folders, so "Send to hub" writes it straight into a slot. When saving a program, the learner picks its icon for the hub screen, one of the ten in `firmware/art/programs/` (all except `phone`, the Launcher's own), and types a name of up to 24 letters (D-028). The icon, the name and saving into a slot are built. The project file itself is not copied to the card: it holds the blocks, and the slot gets the finished program or page. Left: a real hub.
- [x] A new project gets a name by itself ("My robot 1"), and the learner can rename it at any time (D-029 point 14).
- [x] Projects are saved automatically in `Documents/Mihawk Lab` (D-029 point 8). The format version lets later apps open older projects. Projects can be renamed (the file too), copied, and deleted to the recycle bin (D-029 point 17). Left out of the tests: the real recycle bin.

## 7. Web creator, remote-control mode (D-013, D-018, D-014 stack 8)

- [x] Our own drag-and-drop builder, in React with dnd-kit (MIT), on a phone-shaped canvas.
- [x] Our own widgets, with Blockly for page logic. A phone page is the third choice in "New project"; its buttons use the Block mode blocks without start blocks and Serial Monitor (D-029 point 16).
- [x] Kit 1 scope: buttons only (D-029 point 12), simple drag-and-drop remote-control buttons (D-013), for robot 9, the phone remote car.
- [ ] Try a page on real phones (Android and iPhone) with a real hub (D-028 point 53).
- [x] The pages say "Someone else is driving" when another phone or app is connected, and try again (D-028 point 52).
- [x] Export: clean HTML, CSS and JS, plus a tiny runtime script that connects widgets to the hub over WebSockets.
- [x] Pages are compressed and stored on the hub's microSD card.

## 8. Installers and updates (D-025)

- [ ] Installers for Windows, macOS (Apple Silicon and Intel) and Linux (.deb and .rpm), made with electron-builder and built by the GitHub Actions release workflow. Written; a trial Windows package was made without an installer (2026-12-24). Left: the real installers (the owner wants the features first), the release workflow, which has never run, and an icon for the app *(Not decided yet)*.
- [x] Libraries for Kit 1: serialport (USB serial), Electron's built-in Web Bluetooth, and Zustand (app state). Add each to the licence register (D-025).
- [ ] No code signing at first. The settings are written. Left: the first real installer.
- [ ] Updates by manual download: the app shows that a new version exists, and the teacher downloads it from GitHub Releases.
  - Built: a bar on the projects screen that can be closed (D-029 point 19). Left: try it with a real release.
- [ ] The app offers hub firmware updates over USB; the hub then updates the Nano by itself (D-028).
  - The app compares versions. If the hub is newer, it asks to update the app (D-029 point 10). The hub needs a real version number for this; today it is 0.0.0.
  - Built: "Update your hub" with "Later" (until the app starts again), unless the two no longer understand each other (D-029 point 19). The app also needs its firmware's version, in `hub-version.json` next to the images.
  - Tested with the real esptool and a pretend ESP32-S3. Left: a real hub, and its Nano update after that.
- [ ] A "Restore hub" button puts the Launcher back on the hub (D-028). It works without the compiler pack and without internet: esptool ships inside the app (D-029 point 9).
  - Built, in Settings. It keeps the program, the hub's settings and the card. Left: try it on a real hub.
- [ ] The licences of the libraries and fonts inside the app (MIT, Apache-2.0, BSD, OFL) and the address of the GPL programs' source, in the installed app (D-002, D-014). Found on 2026-12-24: missing, except for Electron's and esptool's own files. *Not decided yet:* where the app shows them.

## 9. Faces and melodies (D-018)

- [x] Faces: built-in faces only for ages 6–8. There is no face editor in Kit 1. Blocks pick a built-in face, or show sensor readings or the battery level on the round screen. On the hub they are tested with the pretend hub only.
- [x] Melodies: melody (note) blocks in the block editor, plus a small on-screen piano that records the notes you tap into a melody block.
