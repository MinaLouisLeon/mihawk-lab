#!/usr/bin/env bash
# Builds the three size-test versions and prints their sizes. Run from Git Bash; needs `pnpm bundle:tools` first.
# All versions share one build folder, so the libraries compile only once.
cd "$(dirname "$0")/../.." || exit 1
root=$(pwd -W 2>/dev/null || pwd)
cli=downloaded-sources/compiler/win32-x64/arduino-cli/arduino-cli.exe
out=firmware/tests/build
mkdir -p "$out/variant"
flags="-I$root/firmware/tests/size-test -I$root/$out/variant"
for v in "launcher 1 1" "program-full 1 0" "program-light 0 0"; do
  set -- $v
  printf '#define WITH_LVGL %s\n#define WITH_LAUNCHER %s\n' "$2" "$3" > "$out/variant/variant.h"
  start=$SECONDS
  "$cli" --config-file downloaded-sources/arduino-cli-win32-x64.yaml compile --fqbn esp32:esp32:esp32 \
    --board-options PartitionScheme=min_spiffs --jobs 0 --build-path "$out/work" \
    --build-property "compiler.cpp.extra_flags=$flags" --build-property "compiler.c.extra_flags=$flags" \
    --output-dir "$out/$1" firmware/tests/size-test > "$out/$1.log" 2>&1
  echo "== $1 (exit $?, $((SECONDS - start)) s)"
  grep -E "error|Sketch uses|Global variables|too big|overflow|multiple def" "$out/$1.log" | head -20
done
