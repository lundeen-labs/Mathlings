# parent/

The COPPA-sensitive grown-up surface: a **parental gate** plus the **parent area**
(export / restore UI). Both are presentational — they render accessible UI and fire
callbacks. They own no app state, never import `persistence/*` or the database, and
never navigate; the shell guards entry, owns state, and wires the actual JSON
snapshot read/write (`persistence/transfer.ts`).

## Files

| File | Responsibility |
|---|---|
| `gate.ts` | Pure gate logic. `makeGateChallenge(rng?)` builds a single-digit `a × b` (a, b in 3..9) challenge; `checkGate(challenge, input)` trims + `parseInt` base-10 and compares to the product. `rng` defaults to `Math.random` and is injectable for deterministic tests. |
| `ParentalGate.tsx` | Default export `ParentalGate`. "Ask a grown-up" framing + the challenge, a numeric input, Submit (correct → `onPass`) and Cancel (`onCancel`). A wrong answer shows an `aria-live="polite"` retry message and keeps the same challenge. Challenge is generated once via lazy `useState`. Props: `{ onPass: () => void; onCancel: () => void }`. |
| `ParentArea.tsx` | Default export `ParentArea`. Export button (→ `onExport`), file input (`.json,application/json`, → `onRestoreFile(file)`), backup-reminder copy, Back button (→ `onBack`), the learning path, the World key (`world/state.ts` `worldKey`; "Playable now" counts the live places of open lands that have at least one activity: all 6 Jungle places since Wave 1a's items shipped) and Newton's suggestion (`pick`: the place he suggests on the map and its one-sentence reason, testids `newtons-pick`, with `data-region`, and `pick-reason`; nothing shows when `pick` is null or left out). Props: `{ onExport, onRestoreFile, onBack, story?, mastered?, pick?: NewtonsPick \| null }`; the shell passes the same pick it gives the map (`world/pick.ts` `newtonsPick`). |

`coplay.ts` holds one "Play together" card per world-map region (six since Wave 1a: Jaguar Rocks'
"One more, one less" and Hammock Hollow's "In and out of the basket" joined the first four), and
`CoPlayCards.tsx` renders them in map order.

## Why a gate (spec §203)

The gate guards settings, export/restore, and any external link. It is a friction
barrier, not security: a single-digit product is trivial for an adult but blocks a
pre-reader from tapping through.

## Why export/restore matters (spec §210/§211)

No accounts means a versioned JSON snapshot is the only backup path. On iOS Safari,
local storage can be evicted after ~7 days idle, so the parent area gently nudges
periodic backup. The snapshot is anonymous progress data — no PII.

## DOM contract (depended on by tests + shell wiring)

- `ParentalGate`: container `data-testid="parental-gate"`; rendered question text;
  `<input data-testid="gate-input" inputMode="numeric">` with an aria-label;
  `<button data-testid="gate-submit">`; `<button data-testid="gate-cancel">`;
  `data-testid="gate-error"` (`role="status"`, `aria-live="polite"`) shown only after a miss.
- `ParentArea`: container `data-testid="parent-area"`; `<button data-testid="export-btn">`;
  `<input data-testid="restore-input" type="file">`; `<button data-testid="parent-back">`.

## Tests

`npm test -- parent/` — `gate.test.ts`, `ParentalGate.test.tsx`, `ParentArea.test.tsx`.
