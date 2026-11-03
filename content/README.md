# content

The curriculum as typed data.

- `schema.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`. Strict: the
  kind word (`variant`, from `core/kind.ts` `VARIANTS`) and the optional payload fields are listed; any other key
  stops the content from loading.
- `generators/` — programmatic item families, one module per activity family: `tenFrame`, `makeTen`, `numberLine`
  (number-line jumps and Leap Frog), `baseTen`, `balance`, `compare`, `fact`. `generators/index.ts` re-exports them;
  each family's tests sit beside it (`<family>.test.ts`, shared assertions in `testHelpers.ts`). A family package edits
  only its own module, so two packages never touch the same generator file. Each module also holds its kinds'
  catalogue entries (`<FAMILY>_KIND_META`: name, catalogue row, `pending`) and `<family>Variants()`, the items of its
  Wave 1a kinds (empty until they ship). An item is stamped with its kind's producible tags
  (`PRODUCIBLE_<FAMILY>` from `player/diagnosers/<family>.ts`), each item with its own copy of the list.
- `kinds.ts` — the per-kind tables gathered from the families: `KIND_META` and `PRODUCIBLE_TAGS` (both
  `Record<KindKey, …>`, so a kind without an entry is a compile error) and `producibleTags(item)`. A `pending` kind
  is declared but not built: it has no items (`validateContent` rejects one) and lists no tags. The 13 Wave 1a kinds
  are pending until their family packages clear the flag.
- `hintLibrary.ts` — `hintsFor(activity)`, the four-rung hint ladder, dispatched by type to `hints/<family>.ts`
  (the copy). `hints/shared.ts` holds `ResolvedHint` (re-exported from `hintLibrary.ts`) and the rung helpers
  more than one family uses (`rung`, `range`, `counted`, `isAre`).
- `misconceptions.ts` — `CORRECTIONS` (tag → spoken and shown correction) and `correctionFor`. `CORRECTIONS` is a
  spread of the family tables in `corrections/<family>.ts`; a test fails if two families claim the same tag.
- `index.ts` — assembled `CONTENT` set + `validateContent` (schema, no pending kind, `checkKind`, id uniqueness,
  balanced sides, misconception closure against `producibleTags(item)`, hint coverage). `CONTENT` is the `GENERATORS`
  registry flattened: the legacy families first in their historical order (each skill's range ladder, and the Godot
  export's order), then every family's `<family>Variants()`. `checkKind` holds the rules that relate two fields, which a zod union member
  cannot: the chain layout goes with the chain kind, an addend is below its whole (10 by default), and an unknown
  operand needs an expression on the missing side.
- `ids.test.ts` + `__fixtures__/ids-617a3f8.json` — the id freeze. An id keys a child's saved history (attempt log,
  Elo difficulty, solved sets, fact slots), so the 597 ids of commit 617a3f8 must all stay in `CONTENT`, each under
  its type's prefix. New ids may be added; none may be renamed or removed.

Depends on: `core`.
