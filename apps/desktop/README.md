# @mihawk/desktop

The Mihawk Lab desktop app: Electron, TypeScript, React and Vite (D-014). The compiler files are not in the installer: on first use the app downloads the compiler pack from GitHub Releases or installs it from a file (D-026).

The hub connection is in `src/main/hub/` (Electron's main process owns the serial port). The screens use `window.hub` (`src/preload/`, `src/shared/hub.ts`). It follows `docs/protocol/app-to-hub.md`; over USB, Bluetooth and Wi-Fi. The compiler files are handled in `src/main/compiler/` (`window.compiler`), and project files (`.mihawkLab`, saved automatically in `Documents/Mihawk Lab`) in `src/main/projects/` (`window.projects`).

`pnpm test` runs it against the real hub code, built for this computer. That needs the compiler files (`pnpm bundle:tools`) and a C++ compiler, or set `MIHAWK_ROBOT` to an already built `robot.exe`.
