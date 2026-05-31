# Mathlings — Project Guide

**What:** A free, no-accounts, web + tablet PWA (Progressive Web App) that teaches **K-2 math** by letting kids *manipulate the concept itself* (ten-frames, number lines, base-ten blocks, balance scale), with an adaptive mastery engine underneath and a pet/avatar reward layer (the "Mathlings"). No timers, no streaks, no ads, no data collection.

**Status (2026-05-29):** **Milestone 4 (app shell) complete** — Mathlings is now a navigable product, not just an engine. `shell/App.tsx` is a dep-free view-state machine over one shared IndexedDB connection: **home** = a world map whose regions are skill clusters (live mastery progress); tapping a region runs a region-scoped session that plays the manipulatives; a kid-facing **collection** of 8 Mathlings (earned deterministically on skill mastery, never random); and a **grown-up area** (settings: calm / reduce-motion / sound — plus export/restore-from-file) gated behind a parental math challenge. The session loop now awards + persists newly-mastered Mathlings and surfaces a celebration banner. Full suite **158 tests green**, `tsc --noEmit` clean, production build succeeds (Pixi paths still lazy/code-split), and the full loop is live-verified in a real browser (world map → region → ten-frame activity). Deferred: formal Playwright + axe golden-path E2E (needs `npx playwright install`); favicon + real Atkinson font file are M5 polish. **M5 (audio narration, canvas ARIA mirroring, axe suite, PWA install, polish) is next.**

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
| `rewards/` | Mathling `catalog` (8 creatures + `REGIONS`) + deterministic `award` (earn on mastery) + `CollectionView` | core, mastery |
| `settings/` | `Settings` model + Zod-validated load/save + `SettingsView` (calm / reduce-motion / sound) | persistence |
| `worldmap/` | `WorldMapView` home — regions = skill clusters with per-region mastery progress | rewards, mastery |
| `parent/` | parental `gate` (a×b challenge) + `ParentalGate` + `ParentArea` (export / restore-from-file) | — |
| `a11y/` | `@theme` tokens, self-hosted-font scaffold, `useReducedMotion`, calm-mode (`html[data-calm]`) | — |
| `shell/` | view-state `App` (home/activity/collection/parent/settings, gate-guarded) + `session` loop (hydrate→select→grade→persist→**award**→advance, region-scopable) | every domain |
| `src/` | thin entry — `main.tsx` mounts `shell/App` | shell |
| `docs/` | spec, plans (M1–M4), research, deployment checklist | — |

## Engine summary

- **Content model:** every activity is typed data — a discriminated union on `type` (7 kinds: ten_frame_build, number_line_jump, make_ten, base_ten_compose, balance_equation, compare_quantity, fact_recall). Zod-validated at build + load. Generators produce item families; one renderer engine plays them all (the registry keys on `Activity["type"]`). Adding a new activity kind = one union variant + one renderer + one `registerRenderer` line.
- **Mastery:** a K-2 prerequisite skill DAG with four hard gateway checkpoints (number sense → fact fluency → place value → equality). Per-skill BKT tracks P(known); item selection targets predicted success in [0.75, 0.85]. Fact fluency runs on a separate per-fact SM-2 spaced-repetition track.
- **Persistence:** local-first IndexedDB (no accounts, no PII); versioned JSON snapshot export/restore is the backup path.

## v1 scope & roadmap

v1 band = **K-2**. v1 cut line and deferred items are in the spec.

| Milestone | State | Deliverable |
|---|---|---|
| M1 — headless foundation | **done** | content + mastery + persistence engine |
| M2 — first playable slice | **done** (E2E pending) | ActivityPlayer + renderer registry + interaction kernel + `TenFrame` (PixiJS) + session loop, wired to the engine; plan at `docs/superpowers/plans/2026-05-28-mathlings-m2-first-playable.md` |
| M3 — all manipulatives | **done** | NumberLine, BaseTenBlocks, BalanceScale (Pixi+DOM) + Counters (DOM) renderers, each registered in `shell/App.tsx`; `number_line_jump` + `compare_quantity` generators added; pattern ref at `docs/superpowers/plans/2026-05-29-m3-renderer-pattern.md`. 105 tests green. |
| M4 — app shell | **done** | view-state `shell/App` (home/world-map, activity, collection, gated parent area), `rewards/` (catalog + deterministic award + collection view), `settings/`, `worldmap/`, `parent/` (gate + export/restore); session awards Mathlings on mastery. 158 tests green; live-verified. Contracts ref at `docs/superpowers/plans/2026-05-29-m4-view-contracts.md` |
| M5 | next | audio narration (Howler), canvas ARIA mirroring + captions, full axe suite, PWA install (manifest+SW+icons, real Atkinson font, favicon), Framer Motion shell transitions, celebration polish |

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
  Firebase), and commerce (shopify/stripe/canva/figma/gamma/spotify/etc.) MCPs. `vercel`/`cloudflare` only
  matter once a static host is picked. **If a session exposes dozens of unrelated MCP servers, ignore them —
  reach only for the ones in the routing map below. Breadth is noise; the edge is picking the *right* tool.**

### Task → tool routing map (use the matching tool by default; don't ask)

The point of this map is automatic, per-task tool selection. Match the task to a row, fire the listed
tool, and skip everything else. Prefer dedicated tools over shell (`Read`/`Grep`/`Glob` over `cat`/`grep`/`find`).

| When the task is… | Reach for | Not |
|---|---|---|
| Read a known file / part of a file | `Read` | `cat`, `head`, `sed` |
| Find a symbol/string across the tree | `Grep` (or `serena` for TS symbol nav) | `grep -r` |
| Find files by name/glob | `Glob` | `find` |
| Broad "where/how is X done" sweep | **Explore** subagent (fan-out, returns the conclusion) | reading files one by one |
| Design a multi-step change before coding | **Plan** subagent → write plan → `ExitPlanMode` | diving straight in |
| Independent parallel work / heavy research | **Agent** (general-purpose), batched in one message | serial calls |
| Writing `@pixi/react` v8 / Tailwind v4 `@theme` / Vitest 4 / Zod / idb code | **context7** (pinned IDs below) *first* | model memory |
| Run/verify the app in a real browser | `/run` or `/verify` skill → **playwright** | assuming it works |
| E2E + a11y suite (cold-start, backup, axe) | **playwright** + `@axe-core/playwright` | manual clicking |
| Lighthouse / perf trace / heap snapshot / a11y tree | **chrome-devtools** | guessing |
| Review the current diff for bugs | `/code-review` skill (`--fix` to apply) | eyeballing |
| Quality-only cleanup (reuse/simplify) | `/simplify` skill | `/code-review` |
| Security review of pending changes | `/security-review` skill | — |
| Visualize the skill DAG / a flow | **mermaid** / **excalidraw** | ASCII art |
| Dependency CVE / `npm audit` triage | **aikido** / **sonatype-guide** | — |
| GitHub PR/issue/CI read or write | `mcp__github__*` (repo `outtsett/mathlings` only) | `gh` CLI (unavailable here) |
| Configure hooks / permissions / settings | `/update-config` skill (edits `.claude/settings.json`) | hand-editing blindly |
| Set up a recurring task (poll CI, etc.) | `/loop` skill | `sleep` loops |

**Standing pre-flight reflexes (do automatically, no need to be asked):**
- Before writing code against a bleeding-edge lib → query **context7** with the pinned ID.
- Before claiming a change works → run it (`npm test`, then `/run` or **playwright** for UI).
- After a non-trivial diff, before commit → `/code-review` then `/security-review` on child-facing/persistence paths.
- Before a PR → ensure `npm run lint && typecheck && coverage && build` are green (CI mirrors this).
- Tool calls with no data dependency between them → batch in **one** message so they run in parallel.

> Auto-permissioned read-only + standard dev commands live in `.claude/settings.json` so they run without
> prompts. A `SessionStart` hook runs `npm install` when `node_modules` is missing, so every session is
> immediately able to run tests/lint/build. Tune this with the `/update-config` skill or `/fewer-permission-prompts`.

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
