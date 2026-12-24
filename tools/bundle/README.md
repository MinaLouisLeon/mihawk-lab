# tools/bundle

Pinned versions of the compiler files, and the scripts that build the compiler pack (D-014, D-025, D-026). The installer does not include these files: the app downloads the pack from GitHub Releases on first use, or installs it from a file.

- `versions.json`: exact versions, download links and SHA-256 checksums of arduino-cli and clangd, the ESP32 and AVR core versions, and the list of core parts we keep (only what the classic ESP32, the ESP32-CAM and the ATmega328P need). It also pins the Arduino libraries of our firmware, which ship inside the app and are not in the pack
- `fetch.mjs`: builds the compiler files for one platform into `downloaded-sources/compiler/<platform>/`; with `--pack`, also packs them into `downloaded-sources/packs/`
- `check-updates.mjs`: shows whether new releases exist, and changes nothing unless you pass `--switch <name>`

```sh
pnpm bundle:tools                          # build the compiler files for this machine
pnpm bundle:tools --platform linux-x64     # for another platform
pnpm bundle:tools --pack                   # also make the pack file
pnpm bundle:check                          # list pinned and latest versions
pnpm bundle:check --switch esp32:esp32     # pin the latest release, after the owner confirms
```

Downloads are kept in `downloaded-sources/` (git-ignored) and reused, so nothing is downloaded again until `versions.json` changes. The packs are published by the `Compiler pack` GitHub workflow, run by hand, to a release named after the pack version (`compiler-v1`, `compiler-v2`, …).

ngspice is listed under `insideApp`: it is compiled to WebAssembly and ships inside the app, not in the compiler pack. Its version is not pinned yet.
