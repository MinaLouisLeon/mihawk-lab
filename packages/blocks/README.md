# @mihawk/blocks

The Kit 1 blocks (D-014, D-029 point 3). The approved list is `docs/design/app/blocks.md`.

- `spec.ts`: every block, once, for both modes.
- `program.ts`: reads a project's saved blocks, and says what is wrong with them.
- `live.ts`: Run and Step. The blocks run in the app on JS-Interpreter and send each action to the hub.
- `cpp.ts`: the C++ for "Save to robot".

The tests are in `apps/desktop/test/` (`live.test.mjs`, `cpp.test.mjs`), because they use the pretend hub.
