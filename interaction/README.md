# interaction

Backend-agnostic interaction kernel. The pure core (no React, no Pixi) is
referentially-transparent TypeScript the rendering layer drives; the binding hook
+ DOM backend wire that core to React.

- `geometry.ts` — `Vec2`/`Rect`, `dist`/`clamp`, point-in-rect/circle hit tests, vector ops, `closestPointOnSegment` (axis-constrained dragging).
- `pointer.ts` — per-pointer state machine; tracks cumulative-max `travel` from the press origin (the slop test).
- `arena.ts` — deterministic, rule-based gesture disambiguation (tap / drag / pan).
- `scene.ts` — backend-agnostic scene graph (`Entity`/`SnapTarget`/`Scene`) + pure behaviors (`beginDrag`/`dragTo`/`endDrag`/`tapEntity`/`moveEntityToSnap`/`entityAt`); every mutation bumps `version`.
- `snap.ts` — magnetic `resolveSnap` + base-ten regroup (`collapseGroupOfTen`/`breakRod`).
- `tween.ts` — spring/juice animations behind a single reduced-motion gate.
- `useInteraction.ts` — binds a `Scene` to backends + pointer input + a single rAF loop. Scene built once (lazy ref); React reads mutations via `useSyncExternalStore` keyed on `scene.version`; all mutations funnel through `apply(fn)` → notify. Exposes `domProps`/`pixiProps`, `commit()` (→ `deriveAnswer`), and a `pointerHandlers` bag.
- `backends/backend.ts` — `DomBackendProps` / `PixiBackendProps` / `InteractionBackend` contracts.
- `backends/DomBackend.tsx` — the always-mounted accessible DOM mirror: one focusable `<button>` per draggable entity (label + glyph + occupancy text, ≥44px), one addressable region per snap, Arrow-key keyboard drag (pick up / aim / drop via `onMoveToSnap`), and an `aria-live="polite"` announcer. State is never color-only.
- Co-located tests: `geometry.test.ts`, `pointer.test.ts`, `arena.test.ts`, `scene.test.ts`, `snap.test.ts`, `useInteraction.test.tsx`.

Pure kernel (`geometry`/`pointer`/`arena`/`scene`/`snap`/`tween`) depends on: none. `useInteraction` + `backends/` depend on React + `player/kernel` (`Answer`).

## Progress Log

### 2026-12-10
- Synced co-located unit test inventory in `interaction/README.md`.
