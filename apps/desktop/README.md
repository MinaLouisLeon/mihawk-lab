# @mihawk/desktop

The Mihawk Lab desktop app: Electron, TypeScript, React and Vite (D-014). The compiler files are not in the installer: on first use the app downloads the compiler pack from GitHub Releases or installs it from a file (D-026).

The hub connection is in `src/main/hub/` (Electron's main process owns the serial port). The screens use `window.hub` (`src/preload/`, `src/shared/hub.ts`). It follows `docs/protocol/app-to-hub.md`; over USB, Bluetooth and Wi-Fi. The compiler files are handled in `src/main/compiler/` (`window.compiler`), and project files (`.mihawkLab`, saved automatically in `Documents/Mihawk Lab`) in `src/main/projects/` (`window.projects`).

The screens are in `src/renderer/` (React, Zustand). The blocks, the block editor, live running and the C++ come from `packages/blocks`. "Save to robot" compiles the C++ with the compiler pack and the ready-made hub library (`src/main/compiler/program.ts`), then sends it to the hub's card. Make that library once with `pnpm firmware:build --ready`; it also says which board and settings to use.

`pnpm start --lang=ar` shows the Arabic draft, to check the mirrored screens.

## Tests

`pnpm test` (here, or in the root folder for the whole repository) runs the app against the real hub code. It first builds that code as a program for this computer, the pretend robot. This needs a C++ compiler (Visual Studio Build Tools on Windows) and the files in `downloaded-sources/`, from `pnpm bundle:tools`.

In a second checkout, for example a git worktree, nothing is downloaded again. Name the first checkout's downloads; they are only read, and the robot is built in this checkout:

```powershell
$env:MIHAWK_SOURCES = "C:\path\to\mihawk-lab\downloaded-sources"
pnpm test
```

To skip building, set `MIHAWK_ROBOT` to a ready `robot.exe`. It must come from the same firmware code, or the tests check the wrong thing.

The screen tests (`test/screens/`) open the real app in a window that isn't shown, use it with the mouse, and take pictures if you name a folder for them in `MIHAWK_PICTURES`.

The test with the real compiler is slow (about a minute), so it only runs when `MIHAWK_COMPILE` names a folder with the compiler files. Use a copy: arduino-cli writes in that folder, and the test puts its work folder next to it.
