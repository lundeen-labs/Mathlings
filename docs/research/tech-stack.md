# Tech-Stack Research — K-5 Children's Math Learning App

**Date:** 2026-05-28
**Audience:** Solo Windows 11 developer. Deep expertise in TypeScript + React 19 + Vite 7 + Tailwind v4; strong Flutter (Dart 3) + Electron.
**Goal:** Choose a stack for an interactive, audio-rich, multi-platform (web-first + tablet + maybe mobile/desktop), offline-capable math app whose content is a *large library of activities authored as data*.
**Scope:** Pure research / recommendation. No app code.

---

## 0. TL;DR — The Verdict

**Top pick: React 19 + Vite 7 + Tailwind v4, shipped as an installable PWA, with PixiJS v8 as the 2D interactive/manipulative layer (wrapped via `@pixi/react` v8) and Howler.js for audio.** Use a small amount of plain DOM/SVG for chrome (menus, settings, dashboards) and reserve Pixi for the activity canvas itself.

**Runner-up: Flutter (3.44 stable / 3.41+ baseline).** Choose it instead *only if* you decide day-one that **native iOS/Android app-store presence is the primary distribution channel** and web is a secondary "nice to have," OR if you want one rendering model (CustomPainter) for every visual with zero browser-quirk surface. Flutter's single codebase → 6 targets is its trump card; its weaknesses are web bundle weight, web text/SEO friction, and that it doesn't reuse your strongest existing skill (React).

**Explicitly not recommended: React Native / Expo** (weak web story for a *visually custom* app — `react-native-web` rasterizes poorly for heavy custom drawing, and you'd still reach for Skia/Canvas anyway), and **Godot 4 / Unity** (massive overkill — you're building a UI-driven activity app, not a game with physics/scene-graphs/asset pipelines; engine weight, web export size, and store-review opacity all work against you).

The single highest-leverage architectural decision is **not the renderer** — it's committing to a **data-driven content model**: one typed *activity schema*, one *rendering engine* that interprets it, and a *progression/mastery layer* on top. That lets a solo dev author *hundreds* of activities as JSON/TS config instead of writing hundreds of bespoke screens. Every stack below is scored partly on how well it supports that model.

---

## 1. The Workload — What This App Actually Is (first principles)

Before scoring tools, pin down the load they must carry. A K-5 math app is **not** a game and **not** a CRUD app. It is:

1. **A manipulatives renderer.** Draggable counters, base-ten blocks, fraction bars, number lines, ten-frames, clock faces, coins, arrays, balance scales. These need: smooth drag at 60 fps, snapping/collision against drop zones, hit-testing on many small sprites, and *juicy* animated feedback (bounce, sparkle, count-up, shake-on-wrong). This is the part that stresses the renderer.
2. **A pre-reader audio layer.** Every prompt is spoken. Letters/numbers/instructions play as audio. Correct/incorrect have distinct sounds. Audio must be low-latency, must survive the mobile "audio unlock" gesture requirement, and ideally uses **audio sprites** (one file, many clips) to avoid hundreds of HTTP requests.
3. **A content firehose.** K-5 spans counting, place value, addition/subtraction (with regrouping), multiplication/division, fractions, geometry, measurement, time, money, word problems. To have real curricular coverage you need **hundreds to low-thousands** of discrete activities. Hand-coding each is a non-starter for one person.
4. **A progression/mastery engine.** Track per-skill mastery, adapt difficulty, gate new topics, persist progress *offline*, sync when online (optional).
5. **A low-friction UI shell.** Home, topic map, lesson player, parent/teacher dashboard, settings. This is ordinary app UI — your React/Tailwind comfort zone.

Key insight: **#1 wants a fast 2D scene-graph; #5 wants ordinary DOM.** The best architectures *don't force one tool to do both.* React/PWA + Pixi splits cleanly along that seam (DOM for shell, GPU canvas for the activity). Flutter unifies both under one renderer (consistent, but everything pays canvas cost). That seam is the crux of the whole comparison.

---

## 2. Current Versions & Capabilities (confirmed May 2026)

| Tech | Current version (May 2026) | Notes relevant to this app |
|---|---|---|
| **React** | 19.x stable | Actions, `use`, `useOptimistic`, Transitions. Stable & ubiquitous. |
| **Vite** | 7.x | ESM-native, Environment API. Fast HMR; first-class PWA plugin (`vite-plugin-pwa`). |
| **Tailwind CSS** | v4.x | CSS-first config (no `tailwind.config.js` needed), OKLCH colors, Vite plugin. |
| **PixiJS** | **v8.18.0** (Apr 14 2026) | WebGPU + WebGL renderer; v8.16 added an **experimental Canvas renderer fallback** for no-WebGL/WebGPU environments + tagged inline text. Single-package import, tree-shakeable. |
| **@pixi/react** | v8.x | Rebuilt in TS, **requires React 19+**, uses latest `react-reconciler`. JSX pragma + `extend` API for tree-shaking; exposes `pixiContainer`, `pixiSprite`, `pixiGraphics`, `pixiAnimatedSprite`, `pixiText`, etc. as components. |
| **Phaser** | **v4.1.0 "Salusa"** (Apr 30 2026); Phaser 3 ended at 3.90 | v4 = ground-up WebGL renderer rebuild (Render Node architecture, universal filters, `SpriteGPULayer` single-draw-call batching), same familiar API. |
| **Flutter** | **3.44 stable** (3.41 was Feb 2026 major) | Web: CanvasKit (~1.5 MB Skia-WASM) default; **skwasm** (WasmGC, no JS bridge) now noticeably better startup + 2–3× graphics perf vs JS-CanvasKit. CustomPainter for arbitrary 2D. |
| **Expo SDK** | **56 (beta)** = RN 0.85.2 + React 19.2.3; SDK 55+ New Architecture always-on | Expo UI universal components (web backed by `react-native-web`) still **experimental** on web. |
| **Howler.js** | current | Web Audio with HTML5 fallback, **audio sprites**, auto-caching, mobile **unlock** event. The de-facto choice; pairs with Pixi (alt: `@pixi/sound`). |

**PWA-on-iOS reality check (2026, important constraints):**
- Service workers + offline run, but **storage quota is tight** (~50 MB commonly cited) and **script-writable storage can be evicted after ~7 days of non-use** — fine for cached assets, *risky as the sole store for irreplaceable progress*. Mitigate by keeping progress small and syncing to a backend when available.
- **No auto install prompt** on iOS — user must "Add to Home Screen" from the Share sheet (iOS 26 now defaults Home-Screen sites to open as web apps).
- **EU + DMA:** Apple removed standalone PWA support in the EU; PWAs there open in a Safari tab with no push. (Your app doesn't need push, but note the install-as-app degradation for EU users.)
- Web Audio works in PWAs but inherits the **first-gesture unlock** rule (Howler handles this).

These constraints are **survivable** for a math app (assets are cacheable; progress is tiny and sync-able) but they're the strongest argument *for* also having a native wrapper if app-store reach matters.

---

## 3. Option-by-Option Analysis

### Option A — React 19 + Vite 7 + Tailwind v4 PWA + **PixiJS v8** (manipulatives) + Howler (audio)  ★ TOP PICK

**Why Pixi over the alternatives for the 2D layer:** Pixi is a *retained-mode GPU scene graph* — exactly the primitive a manipulatives engine wants. Hundreds of draggable sprites, batched into few draw calls, hit-tested cheaply, animated independently. v8's WebGL/WebGPU backends keep it at 60 fps on tablets; the new Canvas fallback (v8.16) covers ancient devices. `@pixi/react` v8 lets you express the scene declaratively in JSX alongside your React shell, so the activity canvas is *just another React component* fed by your activity schema — perfect for the data-driven model.

| Dimension | Score /10 | Rationale |
|---|---|---|
| Interactivity & animation | **10** | GPU scene graph; per-sprite tweens; particle/sparkle juice; trivial drag + snap. Best-in-class for "many small interactive objects." |
| Audio | **9** | Howler/@pixi/sound: sprites, low latency, mobile unlock handled. (-1: iOS gesture-unlock plumbing.) |
| Offline / PWA | **8** | `vite-plugin-pwa` (Workbox) precaches engine + assets; works offline. (-2: iOS quota/eviction means progress should sync, not live only on-device.) |
| Multi-platform reach (web+iOS+Android tablet) | **8** | Web everywhere instantly; tablets via PWA install. (-2: to get *App Store / Play* shelf presence you wrap in Capacitor — extra step.) |
| Content-authoring ergonomics | **10** | TS end-to-end: activity defs are **typed JSON/TS**, validated with Zod, rendered by one engine. Hot-reload authoring loop. Unbeatable for a solo dev. |
| Dev velocity (your skills) | **10** | Your exact stack. Zero ramp on React/Vite/Tailwind; Pixi is the only new piece and `@pixi/react` keeps it in JSX. |
| Distribution / kids-review friction | **8** | Web = zero review. If you wrap with Capacitor for stores, you face Kids-category rules (no 3rd-party analytics/ads, COPPA/GDPR) — but you control that. (-2: store wrap adds work.) |
| Accessibility | **7** | DOM shell = real a11y (ARIA, focus, screen readers, OS text scaling). Canvas content needs manual a11y (Pixi has an a11y plugin; add ARIA mirrors + audio-first design). (-3: canvas a11y is hand-rolled.) |
| Long-term maintainability | **9** | Huge ecosystem, your expertise, typed content, clean DOM/canvas seam. (-1: you own two render models — DOM + Pixi.) |
| **Weighted total** | **~8.8** | |

**Risks/mitigations:** iOS storage eviction → keep progress JSON tiny + optional account sync. Canvas a11y → audio-first design (already required for pre-readers) doubles as the accessibility path; mirror state to ARIA-live for screen readers. Store presence → add **Capacitor** later (same web build, native shell) rather than rewriting.

---

### Option A-variant — same React PWA, but **plain SVG/Canvas + Framer Motion** instead of Pixi

**When this is actually better:** if the manipulatives are *modest* — a handful of draggable items per screen, number lines, fraction bars — and you never have dense scenes. SVG + Framer Motion gives you **DOM-native accessibility and layout** for free, gorgeous spring animations, and *no new rendering paradigm.* You stay 100% in React mental model.

| Dimension | Score /10 | Note vs Pixi |
|---|---|---|
| Interactivity & animation | **7** | Framer Motion springs are beautiful, but DOM/SVG degrades with *many* simultaneously-animated nodes; drag of dozens of counters can jank on low-end tablets. |
| Audio | **9** | Same Howler story. |
| Offline / PWA | **8** | Same. |
| Multi-platform reach | **8** | Same. |
| Content-authoring | **10** | Same typed-JSON model; arguably *simpler* engine (render to SVG/DOM). |
| Dev velocity | **10** | Highest of all — no Pixi to learn at all. |
| Distribution | **8** | Same. |
| Accessibility | **9** | **Best of any option** — SVG/DOM elements are focusable, labelable, screen-reader-visible natively. |
| Maintainability | **9** | One render model (DOM). |
| **Weighted total** | **~8.5** | |

**Verdict on the variant:** Start here for the **MVP and the "simple" activity types**, and introduce Pixi *only* for the dense/animated activity types (arrays of 100 counters, particle reward screens, draggable swarms). The data-driven engine (§5) makes this a per-activity-type renderer choice, not a project-wide commitment — you can have a `<DomRenderer>` and a `<PixiRenderer>` behind the same schema. **This is the pragmatic real-world path: ship SVG/Framer first, add Pixi where profiling demands it.**

---

### Option A-alt — React PWA + **Phaser 4** instead of Pixi

Phaser 4 (Apr 2026) is excellent and now has a rebuilt renderer (Render Nodes, universal filters, `SpriteGPULayer`). But Phaser is a **game framework** — it brings a game loop, physics (Arcade/Matter), tilemaps, scene manager, input manager, and its *own* world that doesn't compose with React's render cycle as cleanly as `@pixi/react` does. For a *UI-driven activity app* you'd fight the framework's opinions and embed it as a black-box canvas. You'd use ~20% of Phaser and inherit 100% of its weight and paradigm mismatch.

| Dimension | Score | Note |
|---|---|---|
| Interactivity & animation | 9 | Great, but more than you need; physics is irrelevant to most manipulatives. |
| Content-authoring | 6 | Phaser scenes are imperative; bridging "typed JSON activity → Phaser scene" is more glue than Pixi's declarative components. |
| Dev velocity (your skills) | 6 | New framework + new paradigm (game loop, scenes) vs Pixi's "just a renderer." |
| React integration | 5 | No first-class React reconciler; embed as canvas, sync state manually. |
| **Net** | **~7.2** | Good tool, wrong shape for this job. Pick Pixi over Phaser here. |

**Choose Phaser only if** the app drifts toward *game-like* mechanics (physics puzzles, sprite-sheet character animation, tilemap worlds). For pure manipulatives + feedback, Pixi wins.

---

### Option B — **Flutter** (single codebase → iOS / Android / web / Win / macOS / Linux), CustomPainter manipulatives  ★ RUNNER-UP

Flutter's pitch is unmatched on paper: **one Dart codebase, six targets, one rendering model.** Everything is drawn by Skia/Impeller, so a `CustomPainter` manipulative looks and behaves identically on every platform — no browser quirks, no DOM/canvas seam. You already know Flutter, so velocity is real (just not *as* high as your React stack). Native iOS/Android builds mean **first-class App Store / Play presence** without a wrapper hack — the cleanest path to the kids-category shelf.

| Dimension | Score /10 | Rationale |
|---|---|---|
| Interactivity & animation | **9** | CustomPainter + GestureDetector + AnimationController/implicit animations = excellent custom drawing & drag. Impeller is smooth on mobile. (-1: you implement hit-testing/snapping yourself on the canvas; fewer ready-made scene-graph niceties than Pixi.) |
| Audio | **8** | `audioplayers`/`just_audio`/`soundpool`; low-latency SFX via soundpool. Solid on mobile; web audio is fine but the weakest target. (-2: web audio + asset loading less battle-tested than Howler.) |
| Offline / PWA | **8** | Native apps: real offline + generous storage (Hive/SQLite). Web build can be a PWA too but is heavy. (-2: web bundle weight; web is the soft spot.) |
| Multi-platform reach | **10** | The category winner — iOS, Android, web, **and** desktop from one codebase. Tablet layouts via LayoutBuilder/breakpoints. |
| Content-authoring | **8** | Dart can model activity schemas (typed classes / JSON via `json_serializable`); one engine renders many types. Slightly less ergonomic than TS+Zod hot-reload, and JSON-in-Dart authoring loop is a touch heavier. (-2.) |
| Dev velocity (your skills) | **8** | You're strong in Flutter — but it's your *second* stack, and a custom-drawn manipulatives engine is real work. (-2 vs React home turf.) |
| Distribution / kids-review | **9** | Native store builds = clean Kids-category submission (still must obey: no 3rd-party analytics/ads, COPPA/GDPR). Web copy = zero-review fallback. (-1: store review friction inherent to native.) |
| Accessibility | **8** | Flutter Semantics layer maps to TalkBack/VoiceOver and OS text scaling — *better than canvas-in-browser a11y*, since the framework builds the semantics tree for you. (-2: custom-painted content still needs explicit Semantics annotations.) |
| Long-term maintainability | **9** | One codebase, one language, one render model across all targets — very low duplication. (-1: doesn't leverage your *primary* React ecosystem; Dart talent pool smaller if you ever hire.) |
| **Weighted total** | **~8.6** | |

**Where Flutter *beats* the React PWA:** native app-store reach without a Capacitor wrapper, identical rendering on every platform, desktop targets for free, and a framework-built accessibility/semantics tree for custom-drawn content. **Where it loses:** web is its weakest target (bundle weight, text/SEO, the soft audio path), and it's not your single strongest skill, so the all-important *content-authoring loop* is slightly heavier than TS+Zod+HMR.

---

### Option C — **React Native / Expo**  ✗ NOT RECOMMENDED FOR THIS APP

Expo SDK 56 (RN 0.85.2, React 19.2.3, New Architecture always-on) is a great way to ship native iOS/Android with your React skills. **But this app's center of gravity is custom 2D drawing + web-first delivery, and that's exactly where RN is weakest:**

- **Web is an afterthought.** `react-native-web` maps RN primitives to DOM, but for a *heavily custom-drawn* manipulatives app you'd render via `react-native-skia` (Shopify) on native and then need a *separate* canvas path on web — i.e., you don't actually get "write once" for the part that matters. Expo UI's universal components are still **experimental on web**.
- **You'd reach for Skia/Canvas anyway**, at which point you're maintaining native-Skia + web-canvas — more surface than the React-PWA's single web target or Flutter's single Skia model.
- **No desktop**, weaker than Flutter on platform breadth.

| Dimension | Score /10 | Note |
|---|---|---|
| Interactivity & animation | 8 | Reanimated + react-native-skia are strong *on native*. |
| Audio | 8 | `expo-av`/`expo-audio` solid on native. |
| Offline / PWA | 6 | Native offline good; **web/PWA story weak** for a custom-canvas app. |
| Multi-platform reach | 6 | iOS+Android great; **web is the weak link**, no desktop. |
| Content-authoring | 8 | TS typed schemas — good. |
| Dev velocity (your skills) | 8 | React skills transfer; but RN layout/Skia is a different sub-dialect. |
| Distribution / kids-review | 8 | Native store + EAS Build; Kids-category rules apply. |
| Accessibility | 7 | RN a11y props decent; canvas content manual. |
| Maintainability | 7 | Two render paths (native Skia + web) is the tax. |
| **Weighted total** | **~7.1** | |

**Bottom line:** RN/Expo is the right tool when the product is **native-first with web as throwaway**. This product is **web-first with native as a bonus** — the inverse — so the React-PWA (web-native, wrap for stores later) or Flutter (truly write-once incl. web) both dominate it. **Skip.**

---

### Option D — **Godot 4 / Unity** (full game engine)  ✗ OVERKILL

| Dimension | Reality |
|---|---|
| Interactivity & animation | 10 (you'd use a fraction of it) |
| Content-authoring | 4 — engine scene files / prefabs are *not* a lightweight typed-JSON content pipeline; you'd build tooling to bridge them. |
| Web/PWA | Godot HTML5 export is heavy (multi-MB WASM, SharedArrayBuffer/COOP-COEP headers, slow cold start); Unity WebGL is worse for cold start and mobile-web. |
| Dev velocity (your skills) | 3–4 — GDScript/C# + engine editor is a whole new world; throws away your React/TS/Flutter expertise. |
| Distribution / kids-review | Native export possible, but engine analytics SDKs (esp. Unity) can complicate Kids-category "no 3rd-party analytics" rules — must audit/strip. |
| Maintainability | Engine version churn, large binaries, asset pipeline overhead for what is fundamentally a *UI app*. |

**Why it's overkill:** game engines exist to manage **scene graphs, physics, asset pipelines, frame loops, and 3D** — a K-5 math app needs almost none of that. You'd pay the full engine tax (binary size, web-export weight, new language, opaque store-review surface, content tooling you'd have to invent) to get capabilities you won't use. The manipulatives are simpler than a single mobile game level. **Only** revisit if the product pivots into a rich 2D/3D *game world* with physics-driven play. For an activity app, no.

---

## 4. Scorecard Summary

Weights chosen for *this* app (sum = 100): Interactivity 15, Audio 10, Offline/PWA 10, Multi-platform 15, **Content-authoring 15**, Dev velocity 15, Distribution 8, Accessibility 7, Maintainability 5.

| Option | Inter (15) | Audio (10) | Offline (10) | Multi-plat (15) | Authoring (15) | Velocity (15) | Distrib (8) | A11y (7) | Maint (5) | **Total /100** |
|---|---|---|---|---|---|---|---|---|---|---|
| **A. React PWA + Pixi v8** | 15 | 9 | 8 | 12 | 15 | 15 | 6.4 | 4.9 | 4.5 | **89.8** |
| A-var. React PWA + SVG/Framer | 10.5 | 9 | 8 | 12 | 15 | 15 | 6.4 | 6.3 | 4.5 | **86.7** |
| A-alt. React PWA + Phaser 4 | 13.5 | 9 | 8 | 12 | 9 | 9 | 6.4 | 4.9 | 4.0 | **75.8** |
| **B. Flutter** | 13.5 | 8 | 8 | 15 | 12 | 12 | 7.2 | 5.6 | 4.5 | **85.8** |
| C. React Native / Expo | 12 | 8 | 6 | 9 | 12 | 12 | 6.4 | 4.9 | 3.5 | **73.8** |
| D. Godot 4 / Unity | 15 | 8 | 5 | 9 | 6 | 5 | 5.6 | 4.2 | 2.5 | **60.8** |

*(Distribution/A11y/Maint columns are the /10 scores scaled to their weights; the spread among the top three is within noise — treat A, A-variant, and B as a near-tie and let strategy, not the decimal, decide.)*

**Read of the table:** The top three (React PWA + Pixi, React PWA + SVG/Framer, Flutter) are effectively tied. The decision is **strategic, not technical**: *web-first or store-first?* and *one render model or a DOM/canvas seam?*

---

## 5. The Real Win — A Data-Driven Content Architecture

> This is stack-independent and matters more than the renderer choice. A solo dev cannot hand-build 500 screens. You build **one engine** that renders **many activity types** from **authored data.**

Three layers:

### 5.1 The Activity Schema (typed content)
Every activity is a **plain data object** validated against a typed schema (TS + **Zod** in the React stack; `json_serializable` + a sealed-class hierarchy in Flutter). The schema is a **discriminated union on `type`**, so one file can describe a counting task, the next a fraction-bar task, etc. Sketch:

```jsonc
{
  "id": "add-within-20-regroup-014",
  "type": "drag_to_bucket",          // discriminator -> picks the renderer + interaction
  "skill": "add.within20.regroup",   // maps to the mastery graph node
  "grade": 1,
  "difficulty": 3,                    // drives adaptive selection
  "prompt": {
    "text": "Put 13 apples in the basket.",
    "audio": "vo/add20_014.mp3",      // pre-reader voice prompt (audio sprite id ok)
    "audioSprite": "prompts#add20_014"
  },
  "manipulative": { "kind": "counters", "skin": "apple", "count": 20 },
  "targets": [ { "id": "basket", "accepts": 13, "snap": true } ],
  "feedback": { "correct": "sfx#chime", "incorrect": "sfx#buzz", "celebrate": "particles#stars" },
  "scoring": { "attemptsAllowed": 3, "hintAfter": 1 },
  "hints": [ { "audio": "vo/hint_count_aloud.mp3", "highlight": "counters" } ]
}
```

Design rules that make this scale:
- **Discriminated union on `type`.** Adding a new activity *kind* = add one schema variant + one renderer module. Existing content untouched.
- **No logic in content — only declarative intent.** "accepts: 13", "snap: true", "attemptsAllowed: 3". The engine owns behavior; content owns parameters. This is what lets you (or later, a non-coder, or an LLM) churn out hundreds of items.
- **Audio is first-class & referenced by id** (audio-sprite keys), never inlined — so pre-reader narration is authored alongside the task and the audio pipeline stays one-file-many-clips.
- **`skill` ties every item to the mastery graph** (§5.3) — content and progression are linked by a stable taxonomy of skill nodes (e.g. `place_value.tens`, `fractions.equivalence`).
- **Content lives as data, shippable as static JSON** (cache-friendly for offline) or fetched/CMS-driven later. Author in TS for type-safety + HMR, emit JSON for runtime.

### 5.2 The Rendering / Activity Engine (one interpreter, many activities)
A single `<ActivityPlayer activity={def} />` that:
1. **Looks up a renderer by `def.type`** from a registry: `{ drag_to_bucket: DragToBucketRenderer, number_line: NumberLineRenderer, ten_frame: TenFrameRenderer, fraction_bar: FractionBarRenderer, ... }`. This **registry/plugin pattern** is the core extensibility seam — new activity type = register one component.
2. **Chooses a render backend per type.** Simple/low-density types → DOM/SVG + Framer Motion (free a11y, simplest). Dense/animated types → a Pixi (`@pixi/react`) canvas behind the *same* registry interface. (In Flutter, every renderer is a `CustomPainter`/widget — uniform, no seam.) The schema doesn't know or care which backend draws it.
3. **Drives a shared interaction kernel**: drag/drop with snapping, hit-testing against `targets`, attempt counting, hint timing, and the **feedback bus** (correct/incorrect/celebrate → audio + animation). Written once, reused by every renderer.
4. **Emits normalized events** (`attempt`, `correct`, `incorrect`, `hintShown`, `completed`) upward to the progression layer — renderers never touch mastery state directly.

Result: writing the engine once (~a dozen renderer modules + one interaction kernel + one feedback bus) yields *unbounded* content. Activity #500 costs a JSON file, not a sprint.

### 5.3 The Progression / Mastery Layer
Sits above the engine, consumes its events, owns *what to show next*:
- **Skill graph (DAG).** Nodes = skills (`count.to10` → `count.to20` → `add.within10` → `add.within20` → …); edges = prerequisites. Authored as data, same as activities.
- **Mastery model per node.** Simplest viable: a running mastery estimate per skill (e.g., **Bayesian Knowledge Tracing** — P(known) updated on each correct/incorrect, or a lighter exponential-decay accuracy score). Each item's `difficulty` + the node's mastery drive **adaptive selection**: pick the next item to keep the child in the *zone of proximal development* (~75–85% success — high enough to feel good, hard enough to learn).
- **Gating & unlocks.** A node unlocks when its prerequisites cross a mastery threshold. Drives the topic map / "what's next" UI.
- **Persistence (offline-first).** Store mastery + history locally — **IndexedDB (via `idb`) in the PWA**, **Hive/SQLite in Flutter** — and *optionally* sync to a backend when online. Keep the local payload **tiny** (per-skill floats + recent attempt log) so iOS storage-eviction limits never threaten irreplaceable data; the backend (if present) is the durable copy.
- **Reporting.** The same mastery store feeds a parent/teacher dashboard (ordinary DOM UI) — coverage, mastered skills, time-on-task. (Kids-category rule: if you add analytics, keep it **first-party**, no IDFA/child PII to third parties.)

### 5.4 Why this architecture is the actual product
The renderer is replaceable; **the schema + engine + mastery graph are the moat.** They let one person:
- author hundreds of activities as reviewable, diffable, type-checked data,
- A/B difficulty and re-balance by editing numbers, not code,
- later open authoring to non-coders or an LLM (generate schema-valid JSON, validate with Zod/the sealed types, done),
- swap or add a render backend (DOM→Pixi, or even port to Flutter) without rewriting content.

It also **de-risks the stack choice**: because content is pure data behind a typed schema, a future migration (e.g., React-PWA → Flutter for store reach) re-uses the schema and mastery graph and only re-implements the ~dozen renderers. You are not locked in.

---

## 6. Final Recommendation & Decision Rule

**Build it as a React 19 + Vite 7 + Tailwind v4 PWA.** Implement the activity engine with a **per-type renderer registry**: ship the MVP and simple activity types on **SVG/DOM + Framer Motion** (free accessibility, fastest in your hands), and add **PixiJS v8 (`@pixi/react` v8)** renderers for the dense/animated activity types where profiling shows DOM jank. Audio via **Howler.js** with **audio sprites** for pre-reader narration. Persist mastery in **IndexedDB (`idb`)**, sync to a backend when one exists. When you want App Store / Google Play shelf presence, **wrap the same web build in Capacitor** rather than rewriting — and budget for Kids-category rules (no third-party analytics/ads, COPPA/GDPR, first-party data only).

**Choose Flutter instead if, on day one, native app-store distribution is the *primary* channel and web is secondary** — Flutter gives true write-once across iOS/Android/web/desktop with one render model and a framework-built accessibility tree, at the cost of a heavier web target and authoring loop slightly less ergonomic than TS+Zod+HMR. You know Flutter well enough that this is a *real* option, not a fallback; the deciding question is **web-first (React PWA) vs store-first (Flutter)**.

**Reject React Native/Expo** (web-weak for a custom-drawn, web-first app) **and game engines** (Godot/Unity are built for problems this app doesn't have).

Whatever the renderer: **the data-driven schema + engine + mastery graph is the thing you're really building.** Get that right and the renderer becomes an implementation detail you can change later for nearly free.

---

## Sources
- [PixiJS v8.16/8.18 updates & Canvas fallback](https://pixijs.com/blog/8.16.0) · [PixiJS v8 launch / WebGPU](https://pixijs.com/blog/pixi-v8-launches) · [@pixi/react v8 (React 19)](https://pixijs.com/blog/pixi-react-v8-live) · [@pixi/react npm](https://www.npmjs.com/package/@pixi/react)
- [Phaser 3 vs Phaser 4](https://phaser.io/news/2026/05/phaser-3-vs-phaser-4) · [Phaser v4.1.0 "Salusa"](https://phaser.io/news/2026/04/phaser-4-1-0-salusa-release) · [Phaser v4.0.0 download](https://phaser.io/download/release/v4.0.0)
- [What's new in Flutter 3.41](https://blog.flutter.dev/whats-new-in-flutter-3-41-302ec140e632) · [Flutter web renderers (CanvasKit/skwasm)](https://docs.flutter.dev/platform-integration/web/renderers) · [Flutter Web & WebAssembly 2026](https://amgres.com/blog/flutter-web-webassembly-wasm-2026-guide)
- [Vite releases](https://vite.dev/releases) · [Tailwind v4 + React 19 + Vite setup](https://medium.com/@shavinathsaumye/setting-up-a-react-19-vite-tailwind-css-v4-project-e06fd031fac0)
- [Expo SDK 56 beta (RN 0.85.2 / React 19.2.3)](https://expo.dev/changelog/sdk-56-beta) · [React Native New Architecture (Expo)](https://docs.expo.dev/guides/new-architecture/)
- [PWA iOS limitations 2026 (storage/eviction/install)](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide) · [PWAs on iOS complete guide 2026](https://www.mobiloud.com/blog/progressive-web-apps-ios)
- [Apple App Review Guidelines (Kids Category)](https://developer.apple.com/app-store/review/guidelines/) · [Apple Kids Category data restrictions](https://conductatlas.com/platform/apple/apple-app-store-review-guidelines/kids-category-data-restrictions/) · [Apple — design safe experiences for kids](https://developer.apple.com/kids/) · [COPPA 2026 app compliance](https://respectlytics.com/blog/coppa-rules-2026-mobile-app-compliance/)
- [Howler.js](https://howlerjs.com/) · [howler.js GitHub](https://github.com/goldfire/howler.js/)
