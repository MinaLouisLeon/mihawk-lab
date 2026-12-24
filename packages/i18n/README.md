# @mihawk/i18n

Translation files and setup. English first, ready for RTL languages (D-016).

- `en.json`: what the app shows. **Drafts, waiting for the owner's approval:** all sentences, except the block words (`docs/design/app/blocks.md`) and the words in the approved pictures (`docs/design/app/`).
- `ar.json`: a draft. The app doesn't offer it yet. To see it: `pnpm --filter @mihawk/desktop start --lang=ar`.
- In `blocks.words`, `%1` and `%2` are the block's places, in the order of `packages/blocks/src/spec.ts`. A language may turn them round.
