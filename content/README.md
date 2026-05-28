# content

The curriculum as typed data.

- `schema.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`.
- `generators.ts` — programmatic item families (ten-frame, make-ten, fact recall, base-ten, balance).
- `index.ts` — assembled `CONTENT` set + `validateContent` (schema + id uniqueness).

Depends on: `core`.
