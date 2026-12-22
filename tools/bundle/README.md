# tools/bundle

Scripts and pinned versions of the tools the desktop app ships with (D-014, D-025). The tools themselves are never committed.

- `versions.json`: exact versions, download links and SHA-256 checksums
- `fetch.mjs`: downloads and checks the tools, unpacks them into `apps/desktop/resources/`, and installs the pinned ESP32 and AVR cores (which bring esptool and avrdude)

```sh
pnpm bundle:tools                         # for this machine
pnpm bundle:tools --platform linux-x64    # for another target
```

ngspice is not pinned yet (needed for the Kit 2 simulator).
