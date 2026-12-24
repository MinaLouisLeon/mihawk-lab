# Mihawk Lab: Implementation Plan

Every item in this plan comes from `docs/DECISIONS.md`. The decision behind each item is given in brackets, for example (D-018). Anything the decisions leave open is marked **Not decided yet** and waits for the owner. It is not filled in by the plan.

## Order of work

**Stage 0** comes first: set up the repository structure (`stage-0-repository.md`, D-025).

Then the work goes kit by kit (D-024). Each kit follows the same four steps in order:

1. **Hardware**
2. **Firmware**
3. **Application** (desktop app)
4. **Courses**

When Kit 1's courses are finished, Kit 2 starts with the same four steps, then Kit 3, then Kit 4.

The tech stack is fixed once for all four kits (D-014, D-024). Features are built and released kit by kit on that stack. Features for later kits must not block earlier releases (D-024).

## Folders

- `stage-0-repository.md`: the repository structure (D-025)
- `kit-1/`: Kit 1, Core (ages 6–8) (D-018)
- `kit-2/`: Kit 2, Circuits (ages 9–11) (D-019)
- `kit-3/`: Kit 3, Motion and Maker (ages 12–14), with the Circuit Basics Pack (D-020, D-023)
- `kit-4/`: Kit 4, IoT (ages 15+) (D-021)

Each folder has four files: `1-hardware.md`, `2-firmware.md`, `3-application.md` and `4-courses.md`. The courses file holds that kit's full course list.

## How to use the plan in a session

The working rules are in `CLAUDE.md` at the top of the repository. In short:

- Before each implementation phase, read its plan file and the decisions it names, check them for conflicts and gaps, and ask the owner about any you find.
- Work through the current kit's files in order, 1 to 4.
- Don't invent anything. Ask the owner about every issue found or met. The answer is recorded in `DECISIONS.md` first, then added here.
- Every new decision updates the plan files in the same piece of work.
- When work is finished, tick each finished item (`- [x]`). Leave an item open if any part of it is unfinished, and say what is left.

## Rules that apply to every kit

- The project is for education and is non-commercial (D-002 owner note).
- Keep a licence register for every third-party tool, library, font, image and model we adopt. Each entry has the name, licence, link and whether commercial use is allowed. Start it with the software decisions (D-002).
- Every tool we distribute, inside the app or in the compiler pack, must have a licence that allows redistribution. GPL tools need their source offered (D-014, D-026).
- The desktop app never depends on tools installed on the user's machine. Everything ships inside it, except the compiler files: the app downloads the compiler pack, or installs it from a file, on first use (D-014, D-026).
- English first, ready for RTL languages. Version 1 is in English only (D-029 point 25). There is no hard-coded user-facing text: everything goes through the localization files. Code stays in English (D-016).
- Personal data rules for the whole platform (D-021):
  - no personal data collected by default;
  - no accounts for learners;
  - camera view on the local network only;
  - one button wipes all hub data;
  - the rules are published on one page for parents and teachers.
- No server stores learners' data (D-021). The only server data is teacher accounts (D-021, D-014).
- Expansions need only the Core. An expansion's courses may assume only Core parts, the expansion's own parts, and the Circuit Basics Pack where stated (D-017).
- 3D-printed parts: we create the models. The engineering team that prints them reviews and fixes them, and chooses the method and material (D-005, D-022).

## Owner items (decided by the owner, not by the plan)

- [ ] Licences for software, hardware and courses, before the first public release (D-002).
- [ ] The external 2-slot USB Li-ion charger model (D-009). The owner chooses the model when making the contract with the kit provider (2026-12-24).
- [ ] Prices and the bill of materials (D-010).
- [x] Which QR code library the hub uses: the one inside the ESP32 tools (D-028).
- [x] The two message lists in `docs/protocol/` (D-028).
- [x] The program icons a learner can choose from: ten, one per Kit 1 robot (D-028).
- [x] The hub's message for a broken program file (D-028).
- [x] The longest program name: 24 letters (D-028).
- [x] The Nano's board setting and bootloader (D-006).
- [x] Which signal carries the HC-SR04's trigger and echo (D-006).
- [ ] Kit 3 mechanics and structure, after advice from the 3D printing and mechanical team (D-020).
- [ ] Company site changes before launch (D-014):
  - a `beforeFiles` rewrite in `next.config.ts` for `/:locale/lab/...`;
  - excluding `/lab/_next/...` from the `proxy.ts` matcher.
- [ ] Which demos the website offers (D-014).
- [ ] The ngspice version, checked and pinned when Kit 2 work starts (D-026).
- [ ] The battery type for the Kit 4 power board, decided when Kit 4 work starts (D-021).
- [x] The default compiler files folder on macOS and Linux (D-026).
- [ ] Where an OTA upload is written (SD card slot or second flash partition), decided before Kit 4 work starts (D-021).
- [ ] Whether the touch screen and the RC522 can be used at the same time on the wide port (project 18), decided before Kit 4 work starts (D-021).
- [ ] Software implementation path and release order for Kit 3 and Kit 4 (D-020, D-021).

## Before the first public launch

- [ ] Licences chosen (D-002).
- [ ] Company site rewrite and matcher changes made by the owner (D-014).
- [ ] Supabase: upgrade, or add a keep-alive, because free projects pause after about a week without activity *(verify)* (D-014).
- [ ] Privacy page for teachers, following Egypt's Personal Data Protection Law *(verify requirements)* (D-021).
- [ ] Personal data rules page for parents and teachers (D-021).

## Items marked *(verify)* in DECISIONS.md

| Item | Decision | Checked in |
|---|---|---|
| Screen SPI clock over the face cable | D-022 | `kit-1/1-hardware.md` |
| Face power switch: screen current, voltage loss and delay | D-022 | `kit-1/1-hardware.md` |
| Buzzer: clear notes and loud enough | D-018 | `kit-1/1-hardware.md` |
| Button caps stay on when pulled | D-018 | `kit-1/1-hardware.md` |
| microSD card and screen together on the shared SPI bus; card reachable | D-021 | `kit-1/1-hardware.md` |
| Level converter has 4 two-way channels | D-006 | `kit-1/1-hardware.md` |
| 5 V logic supply: steady at 6.4 V input, and total current | D-009 | `kit-1/1-hardware.md` |
| USB back-feed diode: ESP32 board current and voltage | D-009 | `kit-1/1-hardware.md` |
| Long pins between boards 2 and 3 reach across the gap | D-022 | `kit-1/1-hardware.md` |
| Hub power check: leakage with USB on and the hub off, and ESP32-S3 pin 6 reading | D-009 | `kit-1/1-hardware.md` |
| Servo supply: 5 V at 3 A with 6.4 V input, and heat | D-009 | `kit-1/1-hardware.md` |
| Fuse and on/off switch: battery current and heat at full load | D-009 | `kit-1/1-hardware.md` |
| Nano update from the ESP32: reliable, and safe voltage on pin 16 | D-006 | `kit-1/1-hardware.md` |
| Reversed cells: one, then both, on a current-limited supply | D-009 | `kit-1/1-hardware.md` |
| Slot load time (about 5–15 s) | D-014 | `kit-1/2-firmware.md` |
| LovyanGFX licence (code checked 2026-12-24; fonts still to check) | D-014 | `kit-1/2-firmware.md` |
| Pre-compiled hub core: first upload compiles in seconds | D-014 | `kit-1/3-application.md` |
| Supabase free-tier limits and pausing | D-014 | `kit-1/4-courses.md` |
| Egypt's Personal Data Protection Law requirements | D-021 | `kit-1/4-courses.md` |
| Virtual hub base (EpoxyDuino-style, MIT) | D-014 | `kit-2/3-application.md` |
| IRLZ44N full switching at 3.3 V | D-020 | `kit-3/1-hardware.md` |
| PicoMQTT licence | D-014 | `kit-4/2-firmware.md` |
| Micro-USB connector of the ESP32-CAM-MB | D-021 | `kit-4/1-hardware.md` |
| Sculta export formats | D-025 | `stage-0-repository.md` |
