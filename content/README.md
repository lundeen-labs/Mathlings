# content

The curriculum as typed data.

- `schema.ts`, `schema.test.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`.
- `generators.ts`, `generators.test.ts` — programmatic item families (ten-frame, make-ten, fact recall, base-ten, balance).
- `gardenGenerators.ts`, `gardenHints.ts` — Coral Garden (`bar_model`, `add_three`) items and hint ladders.
- `treetopsItems.ts` — Toucan Treetops (`pattern_strip`, `sort_bins`) curated item bank.
- `hintLibrary.ts`, `hintLibrary.test.ts` — graduated hint ladders per activity kind and error tag.
- `misconceptions.ts`, `misconceptions.test.ts` — diagnostic misconception tags and feedback mapping.
- `index.ts`, `index.test.ts` — assembled `CONTENT` set + `validateContent` (schema + id uniqueness).

Depends on: `core`, `player`.

## Progress Log

### 2026-12-10
- Updated `content/README.md` inventory with reef/treetops item banks, hints, misconceptions, and test suites.
