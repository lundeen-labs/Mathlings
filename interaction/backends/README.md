# Interaction Render Backends

Pluggable rendering backends implementing the shared `InteractionBackend` / `DomBackendProps` / `PixiBackendProps` contracts over a pure `Scene`. Guarantees identical interaction behavior across screen-reader DOM controls and lazy GPU canvas visuals.

## Inventory

- `backend.ts` — Shared backend prop contracts (`DomBackendProps`, `PixiBackendProps`, `InteractionBackend`).
- `DomBackend.tsx`, `DomBackend.test.tsx` — Always-mounted accessible DOM mirror with >= 44 px focusable entity buttons, Arrow-key movement, snap drop zones, and `aria-live` announcements.
- `PixiBackend.tsx`, `PixiBackend.test.tsx` — Lazy-loaded `@pixi/react` v8 GPU canvas overlay wrapped in a resilient `WebGLBoundary` with distinct shape + outline encoding.

## Progress Log

### 2026-12-10
- Added folder README and backend contract inventory for `interaction/backends/`.
