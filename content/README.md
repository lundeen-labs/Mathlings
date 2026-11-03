# content

The curriculum as typed data.

- `schema.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`.
- `generators.ts` — programmatic item families (ten-frame, make-ten, fact recall, base-ten, balance).
- `index.ts` — assembled `CONTENT` set + `validateContent` (schema + id uniqueness).
- `ids.test.ts` + `__fixtures__/ids-617a3f8.json` — the id freeze. An id keys a child's saved history (attempt log,
  Elo difficulty, solved sets, fact slots), so the 597 ids of commit 617a3f8 must all stay in `CONTENT`, each under
  its type's prefix. New ids may be added; none may be renamed or removed.

Depends on: `core`.
