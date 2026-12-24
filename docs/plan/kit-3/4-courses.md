# Kit 3, Step 4: Courses

The lesson structure, writing, screenshots and website delivery are the same as in Kit 1 (D-015, D-014). Kit 3 courses may assume only Core parts, Kit 3 parts and the Circuit Basics Pack (D-017).

## 1. "Electronics basics" catch-up module (D-020)

- [ ] A short catch-up module for learners who skipped Kit 2.

## 2. Course list: Kit 3 (D-020)

18 projects. The board each one uses is from the approved project split (D-020).

**Part A: real code and displays**
1. Hello C++ (Uno)
2. Electronic dice: 7-segment and 74HC595 (Uno)
3. Stopwatch and timer: TM1637 (Uno)
4. I²C dashboard: LCD (Uno)
5. Pixel art and Snake: MAX7219 and joystick (Uno)

**Part B: electronics for motion**

6. Transistor motor switch (Uno)
7. NPN versus MOSFET (Uno)
8. Build your own motor driver: L293D (Uno)
9. Knob-controlled motor: KY-040 and LCD (Uno)

**Part C: motion and mechanisms**

10. Precise driving: speed sensors, gyro, P control (hub)
11. Walking robot (hub)
12. Walker with arms (hub)
13. Homing machine: limit switches (Uno)
14. Robot arm control with a web creator slider page (Uno and hub). Waits for the deferred mechanics.
15. Record and replay arm (Uno and hub). Waits for the deferred mechanics.
16. Colour sorting machine (Uno and hub). Waits for the deferred mechanics.
17. Delivery robot (hub)
18. Final challenge: "Mini factory" (Uno and hub). Waits for the deferred mechanics.

Projects 14, 15, 16 and 18 depend on the deferred mechanics point and may change with it (D-020).

Lesson link: the hub's plug-in helper board (Arduino Nano) uses the same ATmega328P as the Uno (D-020, D-006).

Soldering may be an optional, supervised lesson, using a school's or parent's equipment (D-020).

## 3. Skills for Kit 3 (curriculum map, D-020, D-015)

- **C++:**
  - setup and loop;
  - functions;
  - variables, types and arrays;
  - `millis()` timing;
  - libraries and objects;
  - debugging (Serial Monitor, Plotter, step-by-step);
  - moving to the Arduino IDE.
- **Electronics:**
  - transistors, MOSFETs and flyback diodes;
  - H-bridges and PWM;
  - shift registers;
  - I²C;
  - SPI displays;
  - encoders and pulse counting;
  - power budgets.
- **Control and robotics:**
  - closed-loop P control;
  - servo calibration and gaits;
  - homing;
  - multi-axis motion and replay;
  - colour sorting;
  - sensor fusion for navigation.
- **Mechanics** (details wait for the deferred mechanics point): gears, ratios, levers, linkages, grippers, stable structures.
- **Maths and science:** angles and coordinates; speed, distance and wheel circumference; heat and efficiency.
- **Engineering:** system design, teamwork, planning, presenting.
- **Digital creativity:** web creator control panels, games and animations.

## 4. Kit-level material (D-015)

- [ ] A curriculum map for Kit 3.
- [ ] A rubric for the final project (project 18).
- [ ] A printable Kit 3 certificate.
- [ ] Competitions: **walker race**, **sorting speed** and **mini factory**. Each has a rules sheet, arena and track files, and a scoring method.

## 5. Screenshots

- [ ] Kit 3 screenshots come from the real app, captured with Playwright on the owner's machine from the Windows build (never in CI), once the Kit 3 UI is stable (D-024, D-025). Lessons live in `courses/kit-3/` (D-025).
