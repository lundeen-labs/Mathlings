# persistence

Local-first storage. No accounts, no PII.

- `db.ts` — IndexedDB (`idb`) stores: mastery, facts, settings, collection.
- `transfer.ts` — JSON snapshot export / restore (the backup path in the absence of accounts).

Depends on: `core`, `mastery` (types only).
