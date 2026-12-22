# Kit 2, Step 3: Application (desktop app)

This step builds on the Kit 1 app.

## 1. Block editor and code view (D-019, D-014 stack 4)

- [ ] Block mode is the default in Kit 2.
- [ ] A read-only "Peek at the code" panel. It shows the generated Arduino C++ and highlights the line for the selected block.
- [ ] The panel is built with CodeMirror 6 (MIT).
- [ ] Code editing starts in Kit 3, not Kit 2.
- [ ] Live mode is the default. Upload mode is used to keep a program.
- [ ] Blocks for the Kit 2 coding skills (D-019):
  - digital I/O and pull-ups;
  - analog input and PWM;
  - variables;
  - thresholds and maths;
  - frequencies and notes.

## 2. Simulator (D-012, D-019, D-014 stack 7)

The simulator is our own visual editor on top of open-source engines (D-012).

- [ ] Electricity: ngspice (BSD-3-Clause) compiled to WebAssembly, and made interactive for knobs and switches. The WebAssembly build ships inside the app, never downloaded (D-026).
- [ ] Before the simulator work starts, check the newest ngspice release, then pin it in `tools/bundle/versions.json` (D-026).
- [ ] Virtual hub: compiles the learner's hub code for the host computer, against a simulated version of our hub library and the Arduino API. It is based on tools like EpoxyDuino (MIT *(verify)*). It runs in the desktop app only; website demos show only the electricity simulator (D-014).
- [ ] The ATmega engine: avr8js (MIT) runs the hub's real ATmega helper firmware inside the virtual hub.
- [ ] Live mode's engine drives the virtual hub (D-014 stack 6).
- [ ] Parts and graphics:
  - @wokwi/elements (MIT) for animated parts;
  - Fritzing part artwork (CC-BY-SA 3.0, credit required);
  - KiCad symbols for the schematic view.
- [ ] Kit 2 simulator features (D-019):
  - a breadboard view matching the real parts;
  - an optional schematic view;
  - a virtual hub and breakouts;
  - every Kit 2 part.
- [ ] Interactive sensors:
  - temperature and humidity sliders;
  - wave-hand and clap buttons;
  - a light knob.
- [ ] "Safe mistakes":
  - a burnt LED without a resistor;
  - short-circuit warnings;
  - reversed-capacitor warnings.

## 3. Web creator (D-019)

- [ ] Kit 2 widgets: gauge, live value, chart over time, and alert or notification.
