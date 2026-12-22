# Kit 3, Step 3: Application (desktop app)

All six software groups are required. The implementation path and release order are to be discussed later with the owner (D-020).

## 1. Text editors (D-020, D-014 stack 4)

- [ ] **Our own platform editor**, built on CodeMirror 6, with:
  - plain-language errors for kids;
  - a Serial Monitor and a Serial Plotter (charts with uPlot, D-025);
  - links to blocks and the simulator.
- [ ] C++ autocomplete and diagnostics from clangd (Apache-2.0 with LLVM exception), bundled in the desktop app and connected over the Language Server Protocol (D-014 stack 4).
- [ ] **The official Arduino IDE** in the final lessons (D-020). arduino-cli matches the Arduino IDE for this handoff (D-014 stack 5).
- [ ] The path from blocks to code (D-020):
  1. Edit the code behind your blocks. This is one-way, with a warning.
  2. Pure code, with a block-to-C++ reference card.
  3. Move a project into the Arduino IDE and install libraries.

## 2. The six Kit 3 software groups (D-020)

1. **Editor additions:**
   - [ ] code templates and autocomplete for the two-layer library;
   - [ ] the Serial Plotter;
   - [ ] snapshots.
2. **Simulator parts:**
   - [ ] transistors, MOSFETs, L293D, 74HC595, 7-segment, TM1637, I²C LCD and MAX7219;
   - [ ] animated servos and the PCA9685;
   - [ ] TT motors with speed sensors;
   - [ ] interactive TCS34725, KY-040, joystick and limit switches.
3. **Safe mistakes:**
   - [ ] a missing flyback diode;
   - [ ] a motor wired to a hub pin;
   - [ ] an I²C address conflict;
   - [ ] servo overload on the hub's 5 V.
4. **Step-by-step C++ debugging in the simulator,** with a variable watch:
   - [ ] runs on the Uno engine, avr8js, with a GDB stub and source mapping (D-014 stack 7).
5. **3D robot preview:**
   - [ ] the walker's gait and the arm's moves, built with Three.js (MIT) (D-014 stack 7);
   - [ ] the arm preview waits for the deferred mechanics point.
6. **Web creator widgets:**
   - [ ] slider, on-screen joystick, toggle switch and angle dial.

## 3. Uno engine in the simulator (D-014 stack 7)

- [ ] avr8js (MIT) runs the learner's real compiled Uno code.
