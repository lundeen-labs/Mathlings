# content

The curriculum as typed data.

- `schema.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`. Strict: the
  kind word (`variant`, from `core/kind.ts` `VARIANTS`) and the optional payload fields are listed; any other key
  stops the content from loading.
- `generators/` — programmatic item families, one module per activity family: `tenFrame`, `makeTen`, `numberLine`
  (number-line jumps and Leap Frog), `baseTen`, `balance`, `compare`, `fact`. `generators/index.ts` re-exports them;
  each family's tests sit beside it (`<family>.test.ts`, shared assertions in `testHelpers.ts`). A family package edits
  only its own module, so two packages never touch the same generator file.
- `hintLibrary.ts` — `hintsFor(activity)`, the four-rung hint ladder, dispatched by type to `hints/<family>.ts`
  (the copy). `hints/shared.ts` holds `ResolvedHint` (re-exported from `hintLibrary.ts`) and the rung helpers
  more than one family uses (`rung`, `range`, `counted`, `isAre`).
- `misconceptions.ts` — `CORRECTIONS` (tag → spoken and shown correction) and `correctionFor`. `CORRECTIONS` is a
  spread of the family tables in `corrections/<family>.ts`; a test fails if two families claim the same tag.
- `index.ts` — assembled `CONTENT` set + `validateContent` (schema, `checkKind`, id uniqueness, balanced sides,
  misconception closure, hint coverage). `checkKind` holds the rules that relate two fields, which a zod union member
  cannot: the chain layout goes with the chain kind, an addend is below its whole (10 by default), and an unknown
  operand needs an expression on the missing side.
- `ids.test.ts` + `__fixtures__/ids-617a3f8.json` — the id freeze. An id keys a child's saved history (attempt log,
  Elo difficulty, solved sets, fact slots), so the 597 ids of commit 617a3f8 must all stay in `CONTENT`, each under
  its type's prefix. New ids may be added; none may be renamed or removed.

Depends on: `core`.
