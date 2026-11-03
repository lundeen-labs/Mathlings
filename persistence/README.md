# persistence

Local-first storage. No accounts, no PII.

- `db.ts` — IndexedDB (`idb`) stores: mastery, facts, settings, collection.
- `transfer.ts` — JSON snapshot export / restore (the backup path in the absence of accounts). An attempt row may
  carry `guided: true` (the guide demonstrated the item first, so evidence skips it); a backup keeps the mark, and
  any other value for it rejects the whole file before anything is written.

Depends on: `core`, `mastery` (types only).
