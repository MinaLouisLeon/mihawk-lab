# Mihawk Lab: working rules

These rules apply in every session. The owner sets them; follow them exactly.

## Decisions and plan

- `docs/DECISIONS.md` is the source of truth. `docs/plan/` is built only from it: every plan item names the decision behind it.
- Discuss one point at a time. The owner decides; Claude never decides for the owner.
- **Every new decision** is recorded in `docs/DECISIONS.md` first, then the plan files are updated to match in the same piece of work.
- **Don't invent anything.** If something is needed that the decisions don't cover, or any issue is found or met while working, stop and ask the owner. Write the answer into `docs/DECISIONS.md`, then into the plan. Until then, mark it **Not decided yet** in the plan.
- **Parts in Chrome.** Whenever part options are offered to the owner, open each option's store page in the owner's Chrome browser (one tab each) and list the same links in the answer, so the owner can see them.

## Before each implementation phase

1. Read the plan files for the phase and the decisions they name in `docs/DECISIONS.md`.
2. Check that they don't conflict with each other and leave no gaps.
3. If there is any conflict or gap, ask the owner before implementing.

## After finishing work

- Update the plan: tick every finished item (`- [x]`). Leave an item open (`- [ ]`) if any part of it is unfinished, and say what is left.
- Report plainly what was verified and what was not.

## Git

- Push only when the owner says so.
- Never add AI co-author trailers or AI attribution to commits, PRs, release notes or tags.

## Repository facts

- Lessons live in `courses/`, which is git-ignored and never committed (D-025).
- Everything downloaded for the build lives in `downloaded-sources/`, which is git-ignored. Downloads are reused; a new release is used only after the owner confirms switching (`pnpm bundle:check`) (D-026).
- The compiler files are not in the installer; the app downloads the compiler pack or installs it from a file. Our own libraries and firmware images always ship inside the app (D-026).
