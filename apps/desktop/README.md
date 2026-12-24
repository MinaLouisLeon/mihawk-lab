# @mihawk/desktop

The Mihawk Lab desktop app: Electron, TypeScript, React and Vite (D-014). The compiler files are not in the installer: on first use the app downloads the compiler pack from GitHub Releases or installs it from a file (D-026).

The hub connection is in `src/main/hub/` (Electron's main process owns the serial port). The screens use `window.hub` (`src/preload/`, `src/shared/hub.ts`). It follows `docs/protocol/app-to-hub.md`; over USB, Bluetooth and Wi-Fi. The compiler files are handled in `src/main/compiler/` (`window.compiler`), and project files (`.mihawkLab`, saved automatically in `Documents/Mihawk Lab`) in `src/main/projects/` (`window.projects`).

## Tests

`pnpm test` (here, or in the root folder for the whole repository) runs the app against the real hub code. It first builds that code as a program for this computer, the pretend robot. This needs a C++ compiler (Visual Studio Build Tools on Windows) and the files in `downloaded-sources/`, from `pnpm bundle:tools`.

In a second checkout, for example a git worktree, nothing is downloaded again. Name the first checkout's downloads; they are only read, and the robot is built in this checkout:

```powershell
$env:MIHAWK_SOURCES = "C:\path\to\mihawk-lab\downloaded-sources"
pnpm test
```

To skip building, set `MIHAWK_ROBOT` to a ready `robot.exe`. It must come from the same firmware code, or the tests check the wrong thing.
