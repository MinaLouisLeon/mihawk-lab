# Mihawk Lab

Public monorepo for Mihawk Lab (pnpm workspaces + Turborepo).

- `apps/desktop`: the desktop app (Electron, TypeScript, React, Vite)
- `apps/website`: the website (Next.js, static export)
- `packages/`: shared code (`ui`, `blocks`, `simulator`, `i18n`)
- `firmware/`: hub, ATmega helper and ESP32-CAM firmware, and the Mihawk library
- `hardware/`: KiCad and Sculta design files, one folder per part
- `tools/bundle/`: pinned versions of the compiler files, and the scripts that build the compiler pack
- `docs/`: decisions, research, plan and the licence register

Lessons live in `courses/`, and everything downloaded for the build lives in `downloaded-sources/`. Both are git-ignored and never committed.

```sh
pnpm install
pnpm build
```
