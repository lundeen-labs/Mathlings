# persistence

Local-first storage. No accounts, no PII.

- `db.ts` — IndexedDB (`idb`) stores: mastery, facts, settings, collection.
- `transfer.ts` — JSON snapshot export / restore (the backup path in the absence of accounts). An attempt row may
  carry `guided: true` (the guide demonstrated the item first, so evidence skips it); a backup keeps the mark, and
  any other value for it rejects the whole file before anything is written. It may also carry `strategy`, a
  strategy tag (Wave 1b F4: where a count on started), which the evidence rule reads on a reload; a backup keeps
  it (zod strips an undeclared key, so `attemptSchema` names it), a non-string rejects the file, and the snapshot
  version is unchanged (the field is optional).

Depends on: `core`, `mastery` (types only).
