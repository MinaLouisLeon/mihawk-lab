# Research 01: Otto DIY vs LEGO Mindstorms (EV3 and Robot Inventor)

Status: draft for discussion. Feeds decisions D-004 to D-010 in [../DECISIONS.md](../DECISIONS.md).
Figures marked *(verify)* come from memory and should be checked against current sources before we lock anything that depends on them.

## 1. What each one is

**Otto DIY** is an open-source, 3D-printable biped robot built around an Arduino Nano. It has four hobby servos for the legs, an ultrasonic "eyes" sensor, a buzzer, and optional add-ons such as an LED matrix mouth, arms or a Bluetooth module. Variants include Otto Humanoid and Otto Ninja, and newer kits are moving towards ESP32 boards. Kids program it with Otto Blockly (a Blockly/Scratch-style editor that generates Arduino code) or straight in the Arduino IDE. Design files and code are published under open licences (CC-BY-SA for hardware, GPL for code) *(verify)*.

**LEGO Mindstorms EV3** (2013) is a closed, all-in-one robotics system. Its intelligent brick runs Linux on an ARM9 at 300 MHz, with 64 MB RAM, a 178×128 mono screen, 4 motor ports, 4 sensor ports, USB, Bluetooth and microSD *(verify)*. It ships with large and medium motors that have built-in rotation sensors, plus touch, colour, ultrasonic or infrared, and gyro sensors, all fitted to LEGO Technic parts. Kids program it in EV3-G (LabVIEW-based), later in EV3 Classroom (Scratch-based), and with MicroPython or ev3dev.

**LEGO Mindstorms Robot Inventor (set 51515, 2020)** was the last Mindstorms product and the newer version of EV3. It uses the same Intelligent Hub as SPIKE Prime: a small battery-powered hub with 6 universal ports (any motor or sensor on any port), a 5×5 LED matrix, a built-in 6-axis gyro and accelerometer, a speaker, Bluetooth and a rechargeable battery *(verify)*. It ships with 4 medium angular motors (absolute-position encoders), a colour sensor and a distance sensor whose "eyes" light up. There are 949 pieces and 5 official models (a humanoid, a walker, a vehicle, a shooter and a pet) *(verify)*. It was programmed through a Scratch-based app or MicroPython, at about $360 *(verify)*.

**Lifecycle (an important lesson for us).** LEGO discontinued the whole Mindstorms brand, including Robot Inventor, at the end of 2022. The Robot Inventor app was then reported discontinued on 1 October 2026, although the hub can still be programmed with the SPIKE app or the open-source Pybricks firmware. LEGO Education has since retired the SPIKE Prime and SPIKE Essential line too, ending direct sales after 30 June 2026. One source names LEGO Education Computer Science & AI as the new school product *(verify)*. Schools that bought into each LEGO generation were left with unsupported hardware, which is a strong argument for our open, standard-parts approach.

## 2. Side-by-side

| Dimension | Otto DIY | LEGO EV3 (2013) | LEGO Robot Inventor (2020) | Best |
|---|---|---|---|---|
| Kit cost | About $15–60 depending on parts and printing *(verify)* | About $350–450 core set *(verify)* | About $360 *(verify)* | Otto, by far |
| Openness | Fully open hardware and software | Closed hardware, proprietary connectors, firmware partly open | Closed hardware; open-source Pybricks firmware is available | Otto |
| Mechanical building | One fixed body, 3D printed; little room to redesign | Endless reconfiguration with Technic parts | Same, in a smaller and more modern Technic style | LEGO |
| Durability | Printed PLA and SG90 servos break; fiddly assembly | Very robust | Very robust | LEGO |
| Wiring and plugging | Dupont jumpers: easy to plug in wrong and they come loose | Keyed cables; separate motor and sensor ports | One keyed cable type; 6 ports that each take any device | Robot Inventor |
| Real electronics learning | Kids see real pins, the Arduino and the wiring | Black box | Black box | Otto |
| Actuators | Position servos, no feedback, limited torque | Large and medium motors with relative encoders | Angular motors with absolute encoders (they know their position at power-on) | Robot Inventor |
| Sensors | Ultrasonic plus any Arduino module you add | Touch, colour, ultrasonic or IR, gyro | Colour, distance, built-in gyro and accelerometer | LEGO for ease, Otto for range |
| Controller | Arduino Nano (8-bit, 2 KB RAM); ESP32 in newer kits | Linux brick with screen and buttons | Compact hub with LED matrix, rechargeable | LEGO for standalone use, ESP32 closes the gap |
| On-robot feedback | Buzzer, optional LED matrix | Mono screen, buttons, status light, sound | 5×5 LED matrix, light-up sensor "eyes", speaker | EV3 for information, Robot Inventor for personality |
| Power | AA pack or Li-ion, varies by build | 6×AA or rechargeable pack | Built-in rechargeable battery | Robot Inventor |
| Programming, beginner | Otto Blockly | EV3-G and EV3 Classroom (Scratch) | Scratch-based app | Roughly equal |
| Programming, advanced | Real Arduino C++, the industry path | MicroPython or ev3dev | MicroPython or Pybricks | Otto for transferable skills |
| Connectivity | Bluetooth add-on; Wi-Fi with ESP32 | Bluetooth, Wi-Fi dongle | Bluetooth | ESP32 Otto |
| Curriculum and teacher support | Community tutorials, uneven quality | Professional lesson plans, FLL and WRO competitions | Home-focused models and missions; schools used SPIKE Prime instead | EV3 |
| Personality and engagement | Strong: a cute dancing robot | Functional, "machine" look | Strong: characters and expressive models | Otto and Robot Inventor |
| Support status | Active community | Discontinued (2022) | Discontinued (2022); app retired 2026 | Otto |
| Repairs and spare parts | Cheap, standard parts | Expensive; supply shrinking | Expensive; shares parts with SPIKE | Otto |
| Fit for ages 6–8 | Hard: small screws, servo calibration | Good | Good; lighter and simpler than EV3 | LEGO |
| Fit for ages 12+ | Good: real code and real electronics | Starts to feel like a toy | Starts to feel like a toy | Otto |

## 3. What to take from each

**From Otto DIY**
- Open-source hardware and software, cheap and remixable.
- Real, standard components: Arduino and ESP32 boards, hobby servos, common sensor modules.
- Real electronics visible to the learner: breadboards, resistors, the actual wiring.
- Block code that turns into real Arduino code the student can read, so they "graduate" naturally.
- A robot with personality (face, sounds, dancing), which keeps kids engaged.
- Build it at home or in a fab lab: 3D printing or laser cutting.

**From LEGO EV3**
- A reconfigurable building system: one kit, many robots (car, arm, sorter, walker).
- Motors with encoders, so kids can do precise movement ("go 30 cm", "turn 90°").
- A curated, consistent sensor set with good documentation.
- A controller that can run and show status without a PC (screen and buttons).
- A structured curriculum by age, with challenge and competition formats.
- Durability for classroom use.

**From LEGO Robot Inventor**
- One universal keyed port type: any motor or sensor on any port, so kids never have to know which port is which.
- Absolute-position motors: no homing or calibration step before a program runs.
- A built-in IMU and rechargeable battery in the hub: fewer parts, fewer failures, no battery swapping.
- A compact hub with an LED matrix for a face or status, which gives the robot personality the way Otto does.
- Character-driven models with "missions", which make the programming feel like play.

**Weaknesses to avoid**
- Otto: loose Dupont wiring, fragile prints, one-body-only designs, uneven docs.
- EV3 and Robot Inventor: price, closed ecosystem, hidden electronics, and a platform the vendor discontinued, leaving its users stranded (lock-in risk).

## 4. The core tension we must resolve

The two worlds pull in opposite directions:

- **Hide the electronics** (LEGO style): easy and reliable for young kids, but they learn less about electronics.
- **Expose the electronics** (Otto/Arduino style): real learning, but more errors and frustration.

The likely answer is **a tiered kit**: young learners use keyed plug-and-play modules (one cable type, universal ports, no mistakes, as in Robot Inventor), and older learners open the same modules up, or use a breadboard track, with the same boards and parts underneath. This is the main thing to decide in D-003, D-005 and D-006.

## 5. Other systems to look at before we lock components

These are worth a short look, since each solved part of our problem:
- **SPIKE Prime**: shares Robot Inventor's hub and motors and was LEGO's classroom version (now also retired).
- **LEGO Education Computer Science & AI**: reported as LEGO's newest school product *(verify)*. It's worth checking what LEGO now considers essential.
- **Pybricks**: open-source firmware for LEGO hubs, a good reference for a Python-on-robot experience.
- **Seeed Grove / SparkFun Qwiic / DFRobot Gravity**: keyed connector ecosystems for Arduino and ESP32.
- **mBot (Makeblock)**: low-cost, metal chassis, mBlock (Scratch to Arduino).
- **micro:bit**: a strong curriculum for young kids, MakeCode blocks to JS/Python.
- **Wokwi and SimulIDE**: circuit and board simulators (Wokwi is partly closed; SimulIDE is GPL).
- **MIT App Inventor**: the model for our ESP32 web/app creator.

## Sources (lifecycle facts)
- [LEGO discontinuing Mindstorms, sunsetting 51515 Robot Inventor (The Brothers Brick)](https://www.brothers-brick.com/2022/10/26/lego-discontinuing-mindstorms-brand-sunsetting-51515-robot-inventor-at-end-of-2022-news)
- [LEGO Mindstorms to be discontinued (Brickset)](https://brickset.com/article/84219/lego-mindstorms-to-be-discontinued)
- [About MINDSTORMS Robot Inventor (LEGO help)](https://www.lego.com/en-gb/service/help-topics/article/about-mindstorms-robot-inventor)
- [SPIKE update 2026 (LEGO Education)](https://education.lego.com/en-us/spike-update-2026/)
- [What was LEGO Mindstorms and what replaced it (Evetech)](https://evezone.evetech.co.za/quick-bytes/what-was-lego-mindstorms-why-it-was-discontinued-and-what-replaced-it)
