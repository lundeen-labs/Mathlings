# content

The curriculum as typed data.

- `schema.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`.
- `generators.ts` — the authored, finite item families (ten-frame, make-ten, fact recall, base-ten,
  balance, number line, compare) assembled into `CONTENT`.
- `endless.ts` — **endless levels**: `generateEndless(kind, tier, { rand, avoid })` builds a fresh,
  schema-valid item for any of the 7 kinds at any tier `t ∈ ℕ`. Per-kind tier descriptor tables
  (ranges, ops, forms) climb in difficulty and saturate at each renderer's ceiling (ten-frame ≤ 20,
  base-ten ≤ 99, balance key ≤ 10, facts ≤ 99, number line ≤ 20, compare ≤ 20). Ids are
  `endless:<kind>:t<tier>:<signature>` (`parseEndlessId` reads them back for the ladder replay).
  `tierCap` stops every ladder at its kind's last distinct row and gates two-digit facts (tier ≥ 5)
  behind `place_value.two_digit`; `START_TIER` is where a
  kind's ladder begins once its curriculum is mastered. `endless.test.ts` sweeps tiers 0..200 through
  `validateContent`.
- `hintLibrary.ts` — the four-rung hint ladder per item (two-digit facts use a tens-then-ones
  strategy; balance hints name the empty side by role, never by its value).
- `index.ts` — assembled `CONTENT` set + `validateContent` (schema, id uniqueness, balance,
  misconception closure, hint coverage).

Connections: `shell/session.ts` serves `CONTENT` while a region has unmastered skills, then
`generateEndless` at the tier `mastery/ladder.ts` chooses.

Depends on: `core`, `player/diagnose` (producible misconception tags).
