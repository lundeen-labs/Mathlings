# Mathlings — Project Guide

**What:** A free, no-accounts, web + tablet PWA (Progressive Web App) that teaches **K-2 math** by letting kids *manipulate the concept itself* (ten-frames, number lines, base-ten blocks, balance scale), with an adaptive mastery engine underneath and a pet/avatar reward layer (the "Mathlings"). No timers, no streaks, no ads, no data collection.

**Status (2026-05-29):** **Milestone 3 (all manipulatives) complete** — on top of the M2 playable slice, all five v1 manipulatives now render and play: `TenFrame`, `NumberLine`, `BaseTenBlocks`, `BalanceScale` (each PixiJS WebGL + accessible DOM fallback, StrictMode-safe, lazy/code-split), and DOM-only `Counters`. Each is wired into the renderer registry in `shell/App.tsx` (one line per type); `gradeAnswer` already covered all 7 activity types, so M3 added zero engine logic. Two previously content-less types got generators (`number_line_jump` → `number_sense.count` pictorial; `compare_quantity` → the formerly-dangling `number_sense.compare`). Full suite **105 tests green**, `tsc --noEmit` clean, production build succeeds (each Pixi path code-splits to <2.3 kB; the 365 kB Pixi engine stays lazy). M2's formal Playwright + axe golden-path E2E (Task 8) remains deferred (needs `npx playwright install`); unit/integration + build are the current gate. M4 (home/world-map, settings, parental gate, Mathlings collection) is next.

## Tech stack (exact-pinned)

TypeScript (strict, ESM) · React 19.2.6 · Vite 7.3.3 · Tailwind v4.3.0 (CSS-first `@theme`) · PixiJS 8.18.1 + `@pixi/react` 8.0.5 + Howler.js 2.2.4 · `idb` 8.0.3 (IndexedDB) · Zod 3.25.76 · Vitest 4.1.7 + happy-dom + `@testing-library/react` 16 · Playwright + axe (M2 Task 8, pending). Capacitor wrap planned post-v1 for App/Play stores.

## Commands

```bash
npm install                 # once
npm run dev                 # Vite dev server (http://localhost:5173)
npm test                    # vitest run (full suite)
npm test -- <path>          # scoped, e.g. npm test -- mastery/
npm run typecheck           # tsc --noEmit
npm run build               # tsc --noEmit && vite build
```

Windows note: from elsewhere, prefix with `npm --prefix "E:/source/repos/Applications/Mathlings" <script>`.

## Structure (domain-driven flat, ≤2 levels)

| Domain | Responsibility | Depends on |
|---|---|---|
| `core/` | `Activity` discriminated union, `SkillId`/`Op`/`Expr`/`CpaLevel`, engine constants; `engine.test.ts` integration smoke | — |
| `content/` | Zod `activitySchema` (+ type-consistency check), item `generators`, assembled+validated `CONTENT` | core |
| `mastery/` | skill DAG, Bayesian Knowledge Tracing (BKT), item selection (~80% band), SM-2 fact scheduler | core |
| `persistence/` | IndexedDB store (`db.ts`, guarded migration ladder + `byDue` index) + validated JSON export/restore (`transfer.ts`) | core, mastery (types) |
| `player/` | interaction kernel (`Answer`/`gradeAnswer`), renderer `registry`, `ActivityPlayer` (grade + color/icon feedback + completion) | core, a11y |
| `manipulatives/` | five renderers — `TenFrame`, `NumberLine`, `BaseTenBlocks`, `BalanceScale` (PixiJS WebGL + accessible DOM fallback, StrictMode-safe `<Application>`, each with its own `*Layout.ts`) + DOM-only `Counters` | player, a11y |
| `a11y/` | `@theme` tokens, self-hosted-font scaffold, `useReducedMotion`, calm-mode hook | — |
| `shell/` | `session` loop (hydrate→select→grade→persist→advance) + `App` (registers renderers, mounts player) | content, mastery, persistence, player, manipulatives, a11y |
| `src/` | thin entry — `main.tsx` mounts `shell/App` | shell |
| `docs/` | spec, plans (M1, M2), research, deployment checklist | — |

## Engine summary

- **Content model:** every activity is typed data — a discriminated union on `type` (7 kinds: ten_frame_build, number_line_jump, make_ten, base_ten_compose, balance_equation, compare_quantity, fact_recall). Zod-validated at build + load. Generators produce item families; the same renderer engine (M2) will play them all. Adding a new activity kind = one union variant + one renderer.
- **Mastery:** a K-2 prerequisite skill DAG with four hard gateway checkpoints (number sense → fact fluency → place value → equality). Per-skill BKT tracks P(known); item selection targets predicted success in [0.75, 0.85]. Fact fluency runs on a separate per-fact SM-2 spaced-repetition track.
- **Persistence:** local-first IndexedDB (no accounts, no PII); versioned JSON snapshot export/restore is the backup path.

## v1 scope & roadmap

v1 band = **K-2**. v1 cut line and deferred items are in the spec.

| Milestone | State | Deliverable |
|---|---|---|
| M1 — headless foundation | **done** | content + mastery + persistence engine |
| M2 — first playable slice | **done** (E2E pending) | ActivityPlayer + renderer registry + interaction kernel + `TenFrame` (PixiJS) + session loop, wired to the engine; plan at `docs/superpowers/plans/2026-05-28-mathlings-m2-first-playable.md` |
| M3 — all manipulatives | **done** | NumberLine, BaseTenBlocks, BalanceScale (Pixi+DOM) + Counters (DOM) renderers, each registered in `shell/App.tsx`; `number_line_jump` + `compare_quantity` generators added; pattern ref at `docs/superpowers/plans/2026-05-29-m3-renderer-pattern.md`. 105 tests green. |
| M4 | next | home/world-map, settings (calm/reduce-motion/audio), parental gate, export/restore UI, Mathlings collection/reward |
| M5 | planned | audio narration, full a11y, axe suite, PWA install, polish |

Each milestone gets its own `writing-plans` plan → execution cycle.

## Key docs

- Design spec: `docs/superpowers/specs/2026-05-28-mathlings-design.md`
- M1 plan: `docs/superpowers/plans/2026-05-28-mathlings-m1-foundation.md`
- Research: `docs/research/{curriculum,competitors,engagement-ux,tech-stack}.md`
- Deployment checklist (E2E, phased): `docs/deployment-checklist.md`

## Dev tooling — MCP servers & pinned docs

This stack is bleeding-edge (Tailwind v4 CSS-first, React 19, PixiJS v8 + `@pixi/react` v8, Vitest 4) where
model recall is unreliable. **Reach for these connected MCP servers by default** instead of trusting memory:

- **context7** — current docs for any stack lib. Use *before* writing `@pixi/react` v8, Tailwind v4 `@theme`,
  or Vitest 4 config. Resolve once, then query with the pinned ID below (append `/<version>` to narrow).
- **chrome-devtools** — `lighthouse_audit`, `performance_start_trace`, `take_memory_snapshot`, a11y/console/
  network. Powers the deployment-checklist verification gates (Phase 4 a11y, Phase 6 perf, Phase 8 smoke).
- **playwright** — drives a real browser for the spec-mandated E2E + `@axe-core/playwright` suite (M2+).
- **serena** — semantic TS symbol nav + safe rename/find-refs across domains (use for cross-cutting refactors).
- Optional: **mermaid**/**excalidraw** (visualize the skill DAG), **aikido**/**sonatype-guide** (`npm audit`/CVE).
- N/A — this is local-first, no server: skip all DB (mongodb/prisma/supabase/postgres), cloud (AWS/Azure/
  Firebase), and commerce (shopify/stripe) MCPs. `vercel`/`cloudflare` only matter once a static host is picked.

**Pinned context7 library IDs** (verified, High source reputation):

| Library | Pin (in `package.json`) | context7 ID |
|---|---|---|
| React | 19.2.6 | `/facebook/react` (has `/v19_2_0`) |
| Vite | 7.3.3 | `/vitejs/vite` (has `/v7.3.1`) |
| Tailwind CSS (v4) | 4.3.0 | `/tailwindlabs/tailwindcss.com` |
| PixiJS | v8 (M2) | `/pixijs/pixijs` (has `/v8.16.0`) · website: `/pixijs/pixijs.com` |
| @pixi/react | v8 (M2) | `/pixijs/pixi-react` |
| Howler.js | M2 | `/goldfire/howler.js` |
| Zod | 3.25.76 | `/colinhacks/zod` (v3 — note v4 exists) |
| idb | 8.0.3 | `/jakearchibald/idb` |
| Vitest | 4.1.7 | `/vitest-dev/vitest` (has `/v4.1.6`) |
| Playwright | M2 | `/microsoft/playwright` (has `/v1.58.2`) |
| Capacitor | post-v1 | `/ionic-team/capacitor-docs` |

## Non-negotiables (from the research)

No timers · no punitive streaks · no leaderboards · no loot/variable-ratio rewards · process praise, not ability praise · CPA (Concrete-Pictorial-Abstract) progression per concept · mastery-gated, never coverage-gated · COPPA-clean (no child PII, no third-party ads/analytics) · voice-first for pre-readers · accessibility-first (dyslexia fonts, color+icon, reduce-motion, calm mode).
