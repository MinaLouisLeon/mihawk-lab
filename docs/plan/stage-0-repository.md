# Stage 0: Repository structure

This stage is done once, before Kit 1. Every folder here comes from D-014 and D-025.

## 1. Folder layout

```
mihawk-lab/                       public monorepo (pnpm workspaces + Turborepo, D-014)
  apps/
    desktop/                      Electron + TypeScript + React + Vite (D-014)
      resources/                  bundled tools, filled by CI at build time, never committed (D-025)
    website/                      Next.js static site, plain Next.js, no Nextra (D-014, D-025)
  packages/
    ui/                           shared React components (D-014)
    blocks/                       Blockly block definitions and generators (D-014)
    simulator/                    simulator engines and parts (D-014)
    i18n/                         translation files and setup (D-014)
  firmware/                       (D-025)
    hub/                          Launcher and system services
    atmega/                       ATmega328P helper firmware
    camera/                       ESP32-CAM firmware (Kit 4)
    libraries/Mihawk/             two-layer hub library
  hardware/                       (D-025)
    carrier/                      KiCad
    face-module/                  KiCad + Sculta
    breakout/                     KiCad
    case/                         Sculta
    chassis/                      Sculta
    housings/                     Sculta
    kit3-walker/                  Sculta
    kit4-house/                   Sculta
    (each part: laser/ and print/ subfolders)
  tools/
    bundle/                       scripts + pinned versions and checksums of the bundled tools (D-025)
  courses/                        git-ignored, never committed (D-025)
    kit-1/ … kit-4/
      NN-lesson-name/
        index.mdx                 10 class sections + teacher notes (D-015)
        starter.mihawk
        solution.mihawk
        media/
        screenshots/              made on the owner's machine (D-025)
      curriculum-map.mdx
      rubric.mdx
      certificate
      competitions/
  docs/
    DECISIONS.md
    research/
    plan/
```

## 2. Tasks

- [x] Create the monorepo with pnpm workspaces and Turborepo, with the folders above (D-014, D-025).
- [x] Add `courses/`, `apps/desktop/resources/` and the build output folders (`dist/`, `out/`) to `.gitignore` (D-025).
- [x] Add a `package.json` script that uploads all of `courses/` to the private Supabase Storage bucket (D-025, D-014).
- [ ] Add the `tools/bundle/` scripts and the version list. They pin exact versions and checksums of arduino-cli, the ESP32 and AVR cores, esptool, avrdude, clangd and ngspice (D-025). Done except ngspice, which is not pinned yet: **Not decided yet** which build to ship on macOS and Linux.
- [x] Add the GitHub Actions release workflow (D-025). It must:
  - run the `tools/bundle/` scripts and cache the tools;
  - build the desktop installers for Windows, macOS and Linux (.deb and .rpm), unsigned at first;
  - compile the firmware images (Launcher, ATmega helper, ESP32-CAM);
  - attach the installers and firmware to a GitHub Release;
  - not run Playwright.
- [x] Release notes carry no AI attribution (D-025).
- [x] Start the licence register (D-002). The first entries are the tools chosen so far: KiCad, and Sculta (GPL-3.0-or-later) (D-025).
- [x] Check which export formats Sculta supports (STEP, STL, DXF, SVG) before relying on it *(verify)* (D-025). Its README lists all four; a real part has not been exported yet (see `docs/LICENCES.md`).
- [ ] The owner backs up `courses/` (D-025).
