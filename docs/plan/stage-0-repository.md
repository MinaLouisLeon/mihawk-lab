# Stage 0: Repository structure

This stage is done once, before Kit 1. Every folder here comes from D-014 and D-025.

## 1. Folder layout

```
mihawk-lab/                       public monorepo (pnpm workspaces + Turborepo, D-014)
  apps/
    desktop/                      Electron + TypeScript + React + Vite (D-014)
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
    bundle/                       scripts + pinned versions and checksums of the compiler files (D-025, D-026)
  downloaded-sources/             git-ignored: everything downloaded for the build, reused until a version changes (D-026)
  courses/                        git-ignored, never committed (D-025)
    kit-1/ … kit-4/
      NN-lesson-name/
        index.mdx                 10 class sections + teacher notes (D-015)
        starter.mihawkLab
        solution.mihawkLab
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
- [x] Add `courses/`, `downloaded-sources/` and the build output folders (`dist/`, `out/`) to `.gitignore` (D-025, D-026). `apps/desktop/resources/` was removed by D-026.
- [x] Add a `package.json` script that uploads all of `courses/` to the private Supabase Storage bucket (D-025, D-014).
- [x] Add the `tools/bundle/` scripts and the version list. They pin exact versions and checksums of arduino-cli, the ESP32 and AVR cores, esptool, avrdude, clangd and ngspice (D-025). The scripts build a compiler pack per platform, trimmed to the classic ESP32 and the ATmega328P, into `downloaded-sources/` (D-026). A check script lists new releases and switches only when the owner confirms (D-026). ngspice ships inside the app as WebAssembly, not in the pack (D-014, D-026); its version is pinned when Kit 2 work starts (D-026, see `kit-2/3-application.md`).
- [x] Add the GitHub Actions release workflow (D-025). It must:
  - build the desktop installers for Windows, macOS and Linux (.deb and .rpm), unsigned at first, without the compiler files (D-026);
  - compile the firmware images (Launcher, ATmega helper, ESP32-CAM);
  - attach the installers and firmware to a GitHub Release;
  - not run Playwright.
- [x] Add `pnpm firmware:build` (`scripts/build-firmware.mjs`): it compiles the firmware images with the pinned compiler files and our libraries into `firmware/build/images/` (D-025, D-026).
- [x] Ship our libraries and the firmware images inside the installer; the installer build stops if the images are missing, and the release workflow builds the firmware before the installers (D-026).
- [x] Add the compiler pack workflow (D-026): run by hand, it builds one pack per platform and puts them in a release named after the pack version (`compiler-v1`, …), never overwriting one.
- [x] Release notes carry no AI attribution (D-025).
- [x] Start the licence register (D-002). The first entries are the tools chosen so far: KiCad, and Sculta (GPL-3.0-or-later) (D-025).
- [x] Check which export formats Sculta supports (STEP, STL, DXF, SVG) before relying on it *(verify)* (D-025). Its README lists all four; a real part has not been exported yet (see `docs/LICENCES.md`).
- [ ] The owner backs up `courses/` (D-025).
- [x] Add the working rules for every session in `CLAUDE.md` (owner, 2026-12-22).
