# Engineering that lasts years

*Research and design only. Written 2026-11-29 against branch `ccr-2277f031-evmsr4` (head `071e612`); `origin/main`
is still at `351b340` (2026-11-03). Companion documents: `stores-and-compliance.md` (cited as *stores*),
`sustainability.md` (*sustainability*), `evidence-without-tracking.md` (*evidence*), `languages.md` (*languages*).*

**Labels.** **(R)** read or measured in this repository or its GitHub API on 2026-11-29. **(S)** a primary or official
source, found by web search this session (several official pages, docs.github.com among them, could not be fetched
from this sandbox, so the claim rests on the search result's text; §9 lists these). **(U)** unverified: an
estimate, an inference, or a source not reached.

---

## 1. Summary

1. **CI has not run a single job since 2026-11-01, and has not even been triggered since 2026-11-04.** Every job of
   runs 38 to 74 ended in 1 to 3 s with the annotation *"The job was not started because recent account payments have
   failed or your spending limit needs to be increased"* (R: check-run annotations). After 2026-11-04 no run and no
   GitHub Actions check suite exists for any push or pull request, including PR #21 and 16 Dependabot PRs (R). Only
   Dependabot's own updater still runs, and it is free (S). This repository used only about **350 billed minutes in
   total** (R), far below GitHub Free's 2,000 a month (S). So the likely cause is **a failed payment or a $0 budget
   on the `lundeen-labs` organisation**, not this repo's usage. §3.1 lists what Tyler has to check, in order.
2. **CI was red before the lock, too.** 5 of 74 runs were green (R). The rest failed on Knip and the e2e suite, and
   Knip fails again today (`audio/soundIds.ts` unused, R). Since 2026-10-31 no machine has checked the privacy
   e2e, the CSP, the axe suite or the bundle budget on any commit. Those gates are how this project backs up its
   promises to parents and teachers.
3. **Of the 6 e2e tests that fail in a cloud Linux container, 4 fail because of where they run and 2 find a real
   bug.** The 4 `visual.spec.ts` baselines depend on the host's fonts (R). Run visual tests and re-baseline only
   inside the pinned `mcr.microsoft.com/playwright` image (§3.2). The 2 phone `physics.spec.ts` failures find a real
   accessibility bug: on a sideways phone the seesaw stones sit closer together than the 56 px touch-target minimum.
   Fix it, or mark the tests `fixme` with a tracked issue.
4. **Only 1 of the reported vulnerabilities reaches a child's device:** Zod 3.25.76, a memory-exhaustion DoS (R:
   `npm audit --omit=dev`). Its only untrusted input is a backup file that a grown-up chooses to restore. The other
   34 vulnerable packages (52 advisory-package pairs; Dependabot reports 57) are build, test or CI tooling. The one
   that matters soonest is the **Vite dev server on Tyler's Windows machine** (Windows-only `fs.deny` bypass and
   command-execution advisories), fixed by the non-major PR #14 (§3.3).
5. **The Godot build is already frozen in practice.** It has 3,416 lines of GDScript, untouched since 2026-10-18,
   covering only the Jungle and 7 activity kinds (R). Even so, every content change pays a parity cost: 21
   hand-kept trigger paths in `godot.yml` and a drift test inside `npm test`. **Recommended: freeze it formally
   now, and retire it from `main` at the next milestone** (§3.4).
6. **Children's saved data has no protection against eviction or a rollback.** The app never calls
   `navigator.storage.persist()`. It has no `blocked`/`blocking` handlers. It has no rule that a rollback must not
   lower `DB_VERSION`. The boot code has no error path for a failed open. The `attempts` log grows without bound
   and is read whole at every session start. Restoring a backup has no size cap (R). For a product with no
   accounts, losing a child's progress is the trust failure most likely to happen (§3.5).
7. **The offline promise will break the first install as lands grow.** The service worker precaches every
   `sprites/**/*.webp`: 18.4 MiB today, though the comment in the code says about 10 MB (R). With the remaining
   ~50 natives drawn, that is about 70 MiB, and roughly 10x content is over 100 MiB, all fetched before the app
   works offline (U: arithmetic). The JS budget is good, but nothing budgets images, audio or the precache (§3.6).
8. **A release cannot be rebuilt from git.** The 83 MiB (WebM) and 118 MiB (MP3) narration sprite is gitignored and
   exists only on the GPU machine. Deploys run by hand from one PC (R). This puts the whole project on one person
   and one machine, a risk that grows every year.
9. **Tests are fast now and will stay fast if they are split.** 1,151 tests in 116 files take 44 s on 4 cores, and
   32 s of that is happy-dom start-up (R). Run pure-logic tests in the `node` environment, shard CI, and fail any unit
   test that touches the network: 3 stray requests to `127.0.0.1:3000` happen today (§3.7).
10. **CLAUDE.md is a changelog that every agent reads in full:** 4,749 words (36 KB), with at least 7 stale facts
    (R). Cut it to a short core of about 1,500 words. Move the dated history into `CHANGELOG.md`, put architecture
    into per-domain READMEs, and have a script write the numbers (§3.8). §4 sets a **definition of done for every new
    land** that a test can check. §5 ranks 14 recommendations, and §6 asks Tyler for 10 decisions, each with a
    default.

---

## 2. What was measured (read-only)

| Measure | Command or API | Result (R, 2026-11-29) |
|---|---|---|
| CI history | `gh api repos/lundeen-labs/Mathlings/actions/workflows/ci.yml/runs` | 74 CI runs, 13 godot runs; CI green 5 times (runs 1-4 on 10-16, run 33 on 10-31) |
| Why the short runs failed | `gh api .../check-runs/<job>/annotations` (runs 38, 47, 69, 74) | billing annotation (quoted in §3.1), plus a notice that `ubuntu-latest` moves to Ubuntu 26 |
| Minutes used | sum of job durations for all 87 runs | 123 real jobs, **350 billed minutes** (rounded up per job), 285 raw minutes |
| Activity since 11-04 | `repos/.../events`, `commits/<sha>/check-suites` on PR #20, #21 heads | Dependabot PRs on 11-07, 11-13, 11-21; PR #21 on 11-29; **0** Actions check suites |
| Repo | `gh api repos/lundeen-labs/Mathlings` | private, organisation-owned, not archived |
| Open PRs and branches | `pulls?state=open`, `branches` | 20 open PRs (16 Dependabot), 35 remote branches |
| Vulnerabilities | `npm audit --json`, `npm audit --omit=dev --json` (npm 10.9.9, Node 22.23.5) | 35 packages (22 high, 9 moderate, 4 low); prod only: 1 (zod, high) |
| Unit tests | `npx vitest run --reporter=json` | 1,151 tests, 116 files, 43.9 s wall, 4 CPUs; environment 32.4 s, import 18.4 s, tests 52.1 s (cumulative) |
| e2e inventory | `npx playwright test --list` | 91 tests in 8 files over 3 projects |
| Other gates | `tsc --noEmit`, `biome lint .`, `knip` | 11 s pass; 0.2 s pass (320 files); **fail** (1 unused file) |
| Assets | `du`, `git ls-files public` | `public/` 1,000 tracked files, 20.2 MB; `public/sprites` 18.4 MiB; about 1 MiB per animated animal |
| Code size | `wc -l` | web TS 28,062 lines (+14,404 test); Godot GDScript 3,416 lines in 26 files (GUT addon excluded) |
| Docs | `wc` | CLAUDE.md 163 lines, 4,749 words, 36,095 bytes; `.geminirules` 91 lines |

The Dependabot alert list itself was not readable from this session (HTTP 403, "Resource not accessible by
integration"), so the figure of 57 is Tyler's and was not reconciled alert by alert (U).

---

## 3. Findings

### 3.1 CI is dark: a billing lock, then no runs at all

**Timeline (R).**

| When (UTC) | What happened |
|---|---|
| 2026-10-16 | CI created; runs 1-4 green (about 2 min each) |
| 10-17 to 11-01 03:44 | runs 5-37: 29 real failures (**Dead code (Knip)** in `verify`, **Run the end-to-end suite** in `e2e`; runs 28 and 37 inspected; Lighthouse passed), 3 cancelled, and one green run: run 33 on `wp/wp1-pipelines` (10-31; verify 103 s, e2e 115 s, Lighthouse 68 s) |
| **11-01 04:50 to 11-04 02:42** | runs 38-74: every job `runner_id: 0`, no steps, failed in 1-3 s, annotation: *"The job was not started because recent account payments have failed or your spending limit needs to be increased. Please check the 'Billing & plans' section in your settings"* |
| 11-04 to today | **no CI or godot runs**, and no GitHub Actions check suite on PR heads (only the `claude` app's suite, queued); Dependabot updater runs on 11-07, 11-13, 11-14, 11-21 and 11-28 all succeeded |

**What this rules out.** Nothing is wrong in the workflow files: no jobs were refused and no file errors reported.
It is not this repository's own usage either. Across all 87 runs the repo billed about 350 minutes (R), and
GitHub Free includes 2,000 Linux minutes a month for private repositories (S: GitHub billing docs, via search).
Dependabot keeps running because its jobs on standard runners are not billed (S: GitHub, "About Dependabot on
GitHub Actions runners"). Pushes made by the Claude GitHub App are not the cause either: only pushes made with
`GITHUB_TOKEN` skip workflows (S: GitHub troubleshooting docs).

**Likely causes, most likely first (U, inference from the evidence).**

1. **A failed payment on the organisation around 2026-11-01** (a new month, when included usage resets; a declined
   card or unpaid invoice locks metered products). The annotation names this first. Community threads report that a
   single declined charge soft-locks Actions, and that Actions can take hours, or a Support ticket, to come back
   after the payment clears (S: GitHub community discussions #166876 and similar).
2. **A $0 budget or spending limit with "stop usage" on, while the organisation's shared allowance was spent by other
   private repos.** Included minutes are per account, shared across all of `lundeen-labs`' private repos. Monthly-billed
   accounts default to a $0 limit, and a budget alone is a soft alert, not a limit (S: GitHub billing docs; community
   #166876).
3. **Actions disabled or restricted later** (an organisation policy, the repo's Actions settings, or GitHub disabling
   Actions on a billing-locked account). This would explain why runs stopped being *created* after 11-04 while the free
   Dependabot jobs continued. No public source describing this exact pattern was found (U).
4. **An incident** (check githubstatus.com history for 11-04).

**What Tyler must check (about 30 minutes).**

1. Organisation `lundeen-labs` → Settings → **Billing and licensing** → Payment information and Payment history: any
   failed or pending charge since late October. Update the card and pay any open invoice.
2. Billing → **Budgets and alerts**: the Actions budget and whether "Stop usage when budget limit is reached" is on.
   Set a real budget (decision D1) with alerts at 75 / 90 / 100%.
3. Billing → **Usage**, filtered to Actions, October and November: minutes by repository. If other repos used the
   allowance, that is cause 2.
4. Organisation Settings → **Actions → General** (policies), then the repo's Settings → **Actions → General**: Actions
   allowed, and workflows not disabled.
5. Push an empty commit to a scratch branch. A "GitHub Actions" check suite should appear on the commit within a minute.
   If it does not appear within about 3 hours of the payment clearing, open a GitHub Support ticket quoting the
   annotation and run 74 (`41762519384`).

**After the unlock, expect red, not green.** Knip fails today (`audio/soundIds.ts`). The 6 e2e failures in §3.2 are
known. The workflow runs every push on every branch plus every pull request, so a push to `main` and a feature branch
doubles the minutes (runs 72 and 73 were the same commit). Plan one "get to green" PR before anything else merges:
fix or remove the unused file, take §3.2, and restrict `push` to `main` (pull requests still run).

**Why this ranks first.** The privacy e2e (zero third-party requests), the CSP, the axe checks and the 56 px target
checks are machine evidence behind what *stores* and *evidence* promise parents and schools. Every merge since
2026-11-01, including the Coral Reef, Octopus Cave and rewards merges, went in without them.

### 3.2 The six cloud-Linux e2e failures

**The four visual failures come from the environment, not the app.** `playwright.config.ts` keeps baselines per
project *and* platform (`-{platform}` in `snapshotPathTemplate`), so the repo carries both `*-win32.png` and
`*-linux.png` for 2 screens on 2 projects (R). The CI comment says the Linux baselines were "rendered inside this exact
image". A plain Ubuntu 24.04 container with its own 133 system fonts (R: `fc-list`) is a different image. Glyphs that
fall through the font stack (`"Atkinson Hyperlegible", system-ui, …`) to a system font, or that are hinted
differently, change pixels. Playwright's own guidance is to match the container image to the package version, and
secondary guides add: generate every baseline inside the image CI uses, and match the CPU architecture too (S:
playwright.dev/docs/docker; Argos and others, secondary).

**The two phone physics failures are a real bug.** Free play's seesaw trays pack 20 stones closer than 56 px on a
667 × 375 screen, so a particular stone cannot be picked (R: CLAUDE.md, "Known gap"). That breaks a non-negotiable
(accessibility-first touch targets). A test that is known to be red teaches everyone to ignore red.

**Proposal (not implemented here: this brief allows one file).**

| Change | Where | Effect |
|---|---|---|
| `npm run e2e:docker` and `e2e:docker:update`: a small Node script (`scripts/e2e-docker.mjs`) that reads the installed `@playwright/test` version and runs `docker run --rm --ipc=host -e PW_DOCKER=1 -v <repo>:/work -v mathlings-nm:/work/node_modules -w /work mcr.microsoft.com/playwright:v<version>-noble bash -lc "npm ci && npx playwright test …"` | `package.json`, `scripts/` | Same pixels on Windows, a Mac, the cloud container and CI. The named volume keeps Linux `node_modules` separate from Tyler's Windows ones (native esbuild/rollup binaries differ) |
| Visual tests run only in the image: `test.skip(!process.env.PW_DOCKER && !process.env.CI, "visual baselines are rendered only in the pinned Playwright image")` | `e2e/visual.spec.ts` | Plain `npm run e2e` anywhere is green or meaningfully red |
| One baseline set: drop `-{platform}` from `snapshotPathTemplate`, delete the 4 `*-win32.png`, re-baseline once with `e2e:docker:update` | `playwright.config.ts`, `e2e/visual.spec.ts-snapshots/` | Half the baselines to review; no Windows-only drift |
| Playwright version in one place: a tiny `versions` job reads it from `package-lock.json` and the e2e job uses `container: image: mcr.microsoft.com/playwright:v${{ needs.versions.outputs.playwright }}-noble` (U: confirm `needs` is allowed in `container.image` for this runner); a Dependabot group `playwright` for `@playwright/test`, `playwright-core`, `@axe-core/playwright` | `ci.yml`, `dependabot.yml` | Today the guard step `grep`s `ci.yml` for the version, so **every Dependabot Playwright bump fails CI** until someone edits the image tag by hand |
| Every glyph from a self-hosted font or an inline SVG (arrows, stars and the × sign included) | `src/index.css`, icons | Baselines stop depending on the host at all (U: which glyphs fall through was not traced) |
| Fix the stone spacing on short screens (fewer stones per tray or two rows), or `test.fixme` with an issue link until fixed | `sandbox/`, `e2e/physics.spec.ts` | The suite goes green for the right reason |

Docker is installed in this cloud container but its daemon is not running (R), so this session could not
demonstrate the run.

### 3.3 Dependencies: triage for a static PWA

**What ships to a child.** The production bundle holds React, react-dom, Pixi, `@pixi/react`, Howler, idb, Zod and
Capacitor (R: `package.json` dependencies). The app makes no network calls beyond its own origin (R: CSP `connect-src
'self'`), has no server and takes no untrusted input except a **backup file a grown-up chooses to restore**. Most
advisories below are about servers or about parsers fed attacker input. Neither exists in the shipped app.

| Group | Packages (advisories) | Reaches children? | Matters? | Action |
|---|---|---|---|---|
| **Runtime** | `zod` 3.25.76: memory exhaustion while validating oversized constrained collections ([GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5); trackers list `<= 4.6.5`, no official 3.x fix found, S/U) | yes (entry chunk) | **Low.** A crafted backup file could crash the tab. The person harmed is the person restoring it | Cap the restore file size (e.g. 20 MB) before `JSON.parse`; add `.max()` to every array in `persistence/transfer.ts` (none today, R); migrate to Zod 4 (PR #6, major) in the toolchain batch |
| **Dev server, Windows** | `vite` <= 7.3.6: `server.fs.deny` bypass on Windows alternate paths, `launch-editor` command execution and NTLMv2 hash disclosure on Windows, cross-origin script via custom middleware; `esbuild` < 0.28.1: dev-server file read on Windows | no | **Medium for Tyler's PC** whenever the dev server is reachable from the LAN (testing on a phone) | Take **vite 7.3.8 now** (PR #14, not a major) |
| **Test runner** | `happy-dom` (import alias host code execution, SSRF with untrusted HTML, cookie scope); `vitest` / `@vitest/mocker` < 4.1.12 (path traversal, mock-registration code injection) | no | Low: tests parse only our own code | vitest 4.1.12 now; happy-dom 21.0.4+ with the toolchain batch |
| **CI tooling** | `@lhci/cli` 0.15.1 → lighthouse → puppeteer → `extract-zip`, `tmp`, `basic-ftp`, `proxy-agent`, `uuid`, `inquirer` | no | Low: runs on our own `dist/` | `@lhci/cli` 0.16.1 (a "major" only because it is 0.x) |
| **Build-time parsers** | `postcss`, `source-map-js`, `browserslist`, `brace-expansion`, `minimatch`/`glob` (via `workbox-build`), `nanoid`, `fast-uri`, `serialize-javascript`, `baseline-browser-mapping`, `body-parser`, `rimraf` | no | Low: inputs are our own sources. `serialize-javascript` writes `sw.js` from our own precache list | Merge the grouped minor/patch PR #20 and singles #9-#19 once CI is green. Ignore `npm audit`'s advice to *downgrade* `vite-plugin-pwa` to 1.1.0 |

**Majors waiting:** vite 8.3.5 (#7), vitest 5.1.0 (#5), zod 4.6.7 (#6), `@vitejs/plugin-react` 6.2.1 (#8),
happy-dom 21.0.4 (#13) (R). They depend on each other, so they belong in **one toolchain branch** with the full gate,
not five separate merges.

**Policy proposal.**

- **Production dependencies:** a high or critical advisory is patched within 7 days, otherwise at the next upkeep day.
- **Dev dependencies:** batched monthly on an "upkeep day". Turn on GitHub's preset *"Dismiss low impact issues for
  development-scoped dependencies"* (opt-in for private repos), so the alert count means what reaches children. Alerts
  reopen by themselves if a package moves into production (S: Dependabot auto-triage rules docs).
- **Dependabot config:** add groups (`toolchain`: vite, vitest, plugin-react, happy-dom, vite-plugin-pwa, tailwind;
  `playwright`; `capacitor`), a monthly schedule for majors, and `open-pull-requests-limit`. Today 16 Dependabot PRs
  sit open with no CI to judge them (R).
- **One Node version, written down:** add `"engines": { "node": ">=22 <23" }`, `"packageManager": "npm@10.9.x"` and
  `.nvmrc`. Today "regenerate the lockfile with npm 10" lives only in CLAUDE.md (R). Plan the move to **Node 24 before
  Node 22's end of life on 2027-04-30** (Node 24 is supported to 2028-04-30) (S: Node.js release schedule).
- **Pin actions by commit SHA.** Dependabot updates SHA pins, and GitHub can enforce SHA pinning (S: GitHub changelog
  2025-08-15). Tags are mutable: `tj-actions/changed-files` (March 2025) and `trivy-action` (March 2026) were
  re-tagged to malicious commits (S, secondary). CI holds no secrets today (`permissions: contents: read`, R), but it
  will once it deploys (§5, rec. 2).

### 3.4 Two builds: React app and Godot

**Facts (R).** `godot/` holds 3,416 lines of GDScript in 26 files, plus the GUT addon. Its scripts last changed on
2026-10-17/18. It exports the Jungle only, plays the original 7 activity kinds (the web app has added `number_path`,
story-problem bar models, patterns, sort bins, number bonds and quick looks on current branches), and still has
Pip, the companion the web replaced with the jungle cast. It has no painted lands, narration, rewards or Coral Reef.
The parity machinery still costs every content change: `godot.yml` triggers on **21 hand-kept paths**, and the
Coral Reef commit had to edit it (+6 lines) along with `scripts/godot-data.ts` and its test. `scripts/godot-data.test.ts`
runs inside `npm test`, so any change to the skill graph, content or story copy fails until someone runs
`npm run godot:data`. The web app is the only accessible browser build: Godot's AccessKit screen-reader support
(added in 4.5, "experimental") covers desktop, and the web export has none (R: CLAUDE.md; S: Godot 4.5 release notes
for AccessKit; S/U: the desktop-only scope was not confirmed in an official source).

| Option | What it costs | What it buys |
|---|---|---|
| **Keep parity** | Every new activity kind, board, land, character and voice built twice. U estimate: +40-60% on engine work per new kind, and several weeks just to catch up to today (reef, 6 new kinds, cast, rewards, narration). A second save format to migrate forever | A native desktop app with AccessKit; a future route to consoles or Steam |
| **Freeze (now)** | Near zero: remove the drift test from `npm test`, drop `godot.yml`'s path triggers (keep `workflow_dispatch`), tag `godot-jungle-2026-10`. The Windows `.exe` stays a "Jungle classic" that falls further behind | Ends the tax today and keeps the option open |
| **Retire (later)** | Delete `godot/`, `godot.yml`, `scripts/*godot*` and `npm run godot:data` from `main` (the tag keeps them). Lose 37 GUT tests and the native `.exe` | One codebase. Desktop is still covered by the installed PWA (Chrome/Edge install on Windows, macOS, ChromeOS) or, if a store desktop app is ever wanted, a thin wrapper of the same `dist/` (U: Tauri/Electron cost not estimated) |

**Recommended default: freeze now; retire at the next milestone** unless a concrete platform need appears that the
web build cannot meet. *stores* G20 already says to keep the Godot builds internal (unsigned `.exe`, no web screen
reader). *languages* §3.7 assumes Godot gets PO files. Under a freeze, that work should not be done.

### 3.5 Data that must survive years: IndexedDB and backups

**Already right (R).** `persistence/db.ts` has a stepwise migration ladder (`step(n)`, v1 → v3) with tests for v1 → v2
and v2 → v3. `persistence/transfer.ts` imports v1, v2 and v3 snapshots through a Zod discriminated union, migrates
SM-2 facts to DSR, and replaces data only after the whole file validates. Every store write is wrapped so a failed
write degrades to in-memory instead of crashing.

**Gaps.**

| # | Gap (R) | Why it bites in year two | Fix |
|---|---|---|---|
| P1 | No `navigator.storage.persist()` anywhere | Safari removes all script-writable storage (IndexedDB included) for a site after 7 days of Safari use without interaction with that site. A child on a Safari tab who skips a week can lose everything (S: WebKit ITP policy, as reported; a 2024 WebKit bug confirms it applies to all script-writable storage). Safari 17 says persistent mode exempts an origin from eviction (S: WebKit "Updates to Storage Policy", via secondary write-ups), but a WebKit bug reports `persist()` returning false in Safari 17 (S: bug 271401). Whether home-screen web apps are exempt is reported both ways (U). The Capacitor apps keep data in the app container, which is not subject to Safari's cap (U) | Call `persist()` after the grown-up's first visit (name step or gate). Show "progress is saved on this device; make a backup" in the grown-ups' hub when `persisted()` is false. Steer school and family installs to the store apps (*stores*) |
| P2 | `openDB` has no `blocked` / `blocking` / `terminated` callbacks | With `registerType: "autoUpdate"`, a second tab or an old window running the previous version blocks the upgrade. The new tab waits forever (S: MDN `blocked` event; the old tab must close its connection on `versionchange`) | `blocking() { db.close(); location.reload(); }`; `blocked()` shows "close the other Mathlings window" |
| P3 | The boot effect awaits `openMathlingsDB()` with no `catch` (R: `shell/App.tsx` around line 261) | A failed open (storage disabled, quota, `VersionError`) is an unhandled rejection and the app never finishes hydrating (U: the visible result was not tested) | Fall back to an explicit in-memory session with a grown-up-visible notice |
| P4 | No rule against lowering `DB_VERSION` | A Firebase rollback to a release with a lower `DB_VERSION` makes every updated device fail with `VersionError` (S: IndexedDB `open` semantics, known; not re-fetched). Rollback is a documented one-click action (*stores* §2.9) | Rule: `DB_VERSION` never decreases; a release that bumps it is rolled *forward* only; CI test: `DB_VERSION >=` the value in the last release tag |
| P5 | `attempts` is append-only and `getAllAttempts()` reads it whole at every session start (`shell/session.ts:97`) | A daily player writes thousands of rows a year, so start-up and the Elo replay grow linearly, and so does the backup file (U: not timed) | Keep a rolling raw window (e.g. 180 days) plus a compacted per-skill/per-item summary row; replay from summary + window. A migration step, not a rewrite (*evidence* §5.1 proposes "Attempt v2"; do both in one DB bump) |
| P6 | Restore has no size cap and the snapshot schema has no array `.max()` (R) | The Zod DoS above; a huge file from a sync bug | Size cap + `.max()` per array |
| P7 | No golden backup files | A format change can break restoring an old backup without any test noticing | `persistence/fixtures/backup-v1.json`, `-v2`, `-v3` (and one per future version, made from a real build), a test that restores each into a fresh DB and checks the result. Never delete a fixture |
| P8 | The Godot build saves `user://mathlings_save.json` in its own format (R: `godot/README.md`) | Two save formats to keep forever if Godot lives | Moot under the freeze/retire default |

The 2025 COPPA amendments require operators that collect children's personal information to keep a written
information-security program and a written data-retention policy (S: 90 FR 16918, 2025-04-22, effective
2025-06-23, compliance by 2026-04-22). Mathlings keeps the child's name and recording on the device only (R:
`profile`/`nameAudio` stores). *stores* §2.3 covers the legal analysis. The engineering point is narrower: P5's
retention window and P7's fixtures are the kind of written, tested data-handling rule that holds up in a review,
and PR #2 (Firebase shell sync) would change the analysis completely. It should stay unmerged until *stores* and
*sustainability* sign it off.

### 3.6 Bundle and asset budgets at 10x content

**Today (R).** `scripts/check-bundle-budget.mjs` gates gzip JS and CSS per chunk (entry 191,350 B, total 252,850 B),
with re-baselining recorded in the file. It is a good model. Nothing budgets the rest:

| Asset | Today | Precached by the service worker? | At about 10x content (U) |
|---|---|---|---|
| Sprites (`public/sprites`, WebP) | 18.4 MiB, ~1 MiB per animated animal, at least 5 of 57 natives drawn | **yes, all** (`sprites/**/*.webp`, R: `scripts/narration/workbox.ts`, whose comment still says "about 10 MB") | ~70 MiB when all natives are drawn; 100+ MiB with science/reading lands and more scenes |
| Narration sprite | 83 MiB WebM / 118 MiB MP3, 5,213 clips | no; fetched whole on the first spoken line, then cache-first | one file for every land, growing with every line, for every child, on the first word |
| Generated `scripts/narration/lines.json` | 1.8 MB, tracked, rewritten by each land (the Coral Reef commit's 39,782 changed lines were mostly this file) | n/a | merge conflicts between parallel land branches |
| Git pack (shallow clone) | 61 MB; 20.2 MB of tracked `public/` | n/a | every repaint adds megabytes to history forever (no LFS, no `.gitattributes`) |

Workbox does not activate a service worker until its whole precache has downloaded. The Chrome team's advice is to
precache only the critical shell and leave large assets to runtime caching (S: "Precaching dos and don'ts"). At
10x content, a family on a phone plan waits for 100+ MiB before the app works offline. On the current Firebase Spark
plan (360 MB/day transfer, *stores* §2.9), about 19 first installs a day exhaust hosting at today's 19 MB precache, and
about 3 a day once narration is counted (U: arithmetic). That is a hard ceiling for "blow up" on the web, separate
from the cost model in *stores* and *sustainability*.

**Proposal.**

1. **Per-land asset packs.** Precache the shell plus the land the child is in (and the World map). Cache other lands
   when first visited (CacheFirst per land, versioned by content hash). Add a grown-up toggle "keep every land offline"
   for classrooms with poor Wi-Fi. This matches the per-land narration already planned (R: CLAUDE.md 2026-11-01;
   *languages* §3.4).
2. **`npm run budget` grows a second half,** `scripts/check-asset-budget.mjs` over `dist/`: precache manifest total
   (start at 15 MiB), per-land total (start at 8 MiB), largest single file (150 KiB for sprites, as the workbox comment
   already claims), narration per land. Re-baseline exactly like the JS budget, with the reason written in the file.
3. **Binaries out of git history.** Put rendered narration and packed art in a content-addressed bucket (R2 has no
   egress fee, *sustainability* §6), keep a tracked `assets.lock.json` (path → SHA-256 → URL), and add `npm run
   assets:pull` with hash checks. CI and any new machine can then build the exact release. Without this, a release
   cannot be rebuilt from git: the narration exists only on the GPU machine (R: `.gitignore`), and a CI-built `dist/`
   ships without narration because `AUDIO_FEATURE_ENABLED` is `true` and the sprite is absent (R).
4. **Generated files:** split `lines.json` per land, mark generated files `linguist-generated` in `.gitattributes`, and
   regenerate after merges instead of hand-merging.

### 3.7 Test runtime growth

**Measured (R).** Unit suite: 177 tests (2026-06-01) → 476 (06-06) → 727 (10-16) → 1,101 (11-29, per CLAUDE.md) →
**1,151 measured** in 116 files, **43.9 s** wall on 4 CPUs. Vitest's own breakdown: environment 32.4 s, import
18.4 s, tests 52.1 s (summed across workers). Slowest files: `shell/App.test.tsx` 10.6 s, `BaseTenBlocks` 4.6 s,
`usePhysics` 4.6 s, `SandboxView` 3.7 s; the top 10 files take 66% of the time. stderr shows **3 refused connections to
127.0.0.1:3000** (happy-dom's default origin): some test fetches a relative URL for real. e2e: 91 tests; the last green
e2e job took 115 s with about half as many tests (R: run 33).

**Projection (U).** Tests grew about 1.6x in six weeks, mostly with lands. At 10x content, plan for 5,000-10,000
unit tests (4-8 min on 4 cores as configured) and about 300 e2e tests (15-25 min for one job). GitHub's standard
runner for private repos has fewer cores than this machine (U).

**Proposal.**

| Change | Effect |
|---|---|
| Vitest `projects`: `node` environment for `core/`, `content/`, `mastery/`, `persistence/` (with fake-indexeddb), `story/`, `scripts/`; happy-dom only for components | Removes most of the 32 s spent creating environments |
| Unit tests fail on any network: stub `fetch`/XHR in `vitest.setup.ts` to throw unless a test opts in | Fixes the 3 stray requests; the privacy rule holds inside the suite as well |
| Content tests table-driven over `story/lands.ts` (one row per place), not one file per land | A new land adds rows, not files or start-up cost |
| CI: `vitest --shard=i/n` matrix; e2e `--shard` across 2-4 jobs; `@smoke` tag (one test per place, desktop only) on every PR, full 3-project matrix on `main` and nightly | PR feedback stays under ~5 min; the full matrix still runs daily |
| A time budget per suite (e.g. fail CI if unit wall time > 4 min on the runner) | Growth becomes a deliberate decision, like the bundle budget |
| `vitest --changed` and `playwright test --only-changed` in the local loop | Faster loop for agents and Tyler |

### 3.8 Documentation: CLAUDE.md

**Measured (R).** 163 lines, 4,749 words, 36 KB, loaded into every agent session. Importing files with `@path` does
not reduce that cost, because imported files load at start-up too (S: Claude Code memory docs). Only moving text out
of the always-loaded file does. Most of it is dated status paragraphs (2026-05-29 to 2026-11-29). Stale or
contradictory facts found:

1. "Full suite: **727 tests / 75 files**" (Test setup) vs 1,151 / 116 measured.
2. "every voice plays at `NARRATION_RATE` (**0.5**…)" vs `core/constants.ts` `0.7`; a later paragraph says the
   rate is baked into the audio.
3. "Capacitor wrap **planned post-v1**" (Tech stack) vs the shipped mobile companion (2026-10-31).
4. "M5 in progress … **uncommitted on `main`** (ahead of `9a5d928`)": committed long ago.
5. Structure table: `worldmap/WorldMapView` as home and "8 creatures" in `rewards/` vs `world/` views and 45
   catalogue items.
6. "Narration is a pre-rendered **Kokoro** sprite" vs LibriTTS-R readers plus the PSOLA toon pass.
7. Two "gates" lines with different numbers (vitest 727 in one, 1101 in another).

`.geminirules` (91 lines) is a second rules file that will drift (R).

**Proposed structure.**

```
CLAUDE.md              always loaded, <= ~1,500 words:
                       what Mathlings is; the Non-negotiables; commands (verify, e2e:docker, assets:pull);
                       one line per domain pointing to its README; safety rules (DB_VERSION never decreases,
                       budgets are raised only by edit, the land definition of done); Tyler's standing
                       rules (visualization, plain words); pointers to the files below
CHANGELOG.md           the dated paragraphs, newest first, with Tyler's quotes (they are the "why")
docs/status.md         generated by a script: test counts, budgets, gate results, open lands
docs/architecture/     overview.md (engine summary, structure table) + one ADR per decision (adr-mobile-companion.md exists;
                       add adr-godot-freeze, adr-asset-packs, adr-visual-baselines)
<domain>/README.md     one per domain (persistence/README.md exists): purpose, invariants, how to extend
docs/howto/new-land.md the checklist in section 4, with links to the scripts that check it
.geminirules           one line: "Read CLAUDE.md" (or move the shared core to AGENTS.md and make both point to it)
```

Rule: **a number in a doc is either generated or dated.** Test counts, budgets and gate results come from
`docs/status.md`, written by `npm run status` (U: script to be written).

### 3.9 Smaller year-two hazards

| Hazard (R unless marked) | Fix |
|---|---|
| `ubuntu-latest` moved to Ubuntu 26.04 between 2026-10-19 and 11-19, while CI was dark (S: GitHub changelog 2026-09-17; R: the run annotation). `verify` and `lighthouse` run on it (Lighthouse uses the runner's Chrome) | Pin `ubuntu-24.04` now, move later on purpose; or run Lighthouse in the Playwright container so Chrome is pinned |
| Lighthouse `numberOfRuns: 1` | 3 runs, median; performance stays a warning |
| No pre-push gate: Knip broke CI twice and is broken now | A `pre-push` hook running `npm run verify` (add `knip` to `verify`) |
| 35 remote branches, 20 open PRs, 5 agent worktrees under `.claude/worktrees`, `main` 11 commits behind today's work | Turn on "automatically delete head branches", require PRs to `main` with required checks once green, close stale branches monthly |
| Deploys (family channel, public site, APK) run by hand from Tyler's PC (R: `scripts/mobile/deploy-family.mjs`, `docs/deployment/family-test.md`) | A tagged-release workflow: clean checkout, `assets:pull`, full gate, deploy behind a GitHub Environment with Tyler as required reviewer (*stores* §7 covers versioning) |
| `godot.yml` trigger paths kept by hand | Gone under the freeze |

---

## 4. Definition of done for a new land

A place moves from `charted` to live in `story/lands.ts` only when every line below holds. **Bold** items can be
checked by a machine today or with a small test (`story/land-dod.test.ts`, which iterates every live place of every
open land). The rest need a person.

| Area | Done when | Checked by |
|---|---|---|
| Curriculum | **Each place's skills are in `SKILL_DAG` with prerequisites; no orphan skill**; the standards a place teaches are named in its land README | `mastery/dag.test.ts` + DoD test; reviewer |
| Content | **Generators for every item family; every item is Zod-valid; every wrong-answer path has a `misconceptionTag` and hint-ladder coverage; concrete, pictorial and abstract tiers exist** | content invariants (build-failing), DoD test |
| Boards | **A lazy chunk per new board; JS budget passes**; a `numberLookFor` entry for the place (`game/padArt.tsx`) | `npm run budget`; DoD test |
| Story and cast | **The guide's cast id is in `NATIVE_IDS` and `DRAWN`; host line and `guideHello` exist; praise lines pass a process-praise lint** (no "smart", "genius", "natural") | DoD test; copy review |
| Art | **The land map is in `world/land-maps.json` and packed; a scene for each place; guide frames under `public/sprites/`; no file over 150 KiB; per-land total under budget**; provenance and licence recorded | `DRAWN` test; asset budget (§3.6); README |
| Audio | **Every speakable line rendered in the guide's voice, so the "pending batch" exception in `audio/lines.test.ts` does not list this land at release**; loudness target met; mouth data present | `audio/lines.test.ts`; render log |
| Rewards | **Skill stickers, a place sticker and the souvenir, all read from `lands.ts`; earned deterministically** (no chance) | `rewards/*.test.ts` |
| Accessibility | **Each place is axe-clean on desktop, iPad and phone; a keyboard path completes an item; every target is at least 56 px; reduced motion and calm mode are honoured; meaning is shown with colour plus icon (Okabe-Ito)** | e2e smoke per place (generated from `lands.ts`); a 56 px assertion helper |
| Layout | **`npm run check:fit` covers the land page and each place on the 6 phone sizes** | fit check |
| Privacy | **No new origin (CSP unchanged; the privacy spec passes); no new stored field without a migration** | `e2e/privacy.spec.ts`; review |
| Data | If the land stores anything new: **a `DB_VERSION` bump with its own ladder block, a migration test from every earlier version, a snapshot version and a golden backup fixture** | `persistence/*.test.ts` |
| Offline | **The land's pack caches on first visit and plays offline afterwards** | e2e offline test per land |
| Grown-ups | A play-together card (`parent/coplay.ts`) and parent-facing skill names | review |
| i18n readiness | All strings in the message catalog (*languages* §3.2) | lint, once the catalog exists |
| Docs | A `CHANGELOG.md` entry; `<land>/README.md` (who, skills, boards, art and voice credits); CLAUDE.md changes only if a rule changes | review |
| Godot | Not required (default D2) | — |
| People | A curriculum reviewer signs off; one family playtest note (*evidence* §5.6) | PR checklist |

Add the same list to `.github/pull_request_template.md`, so every land PR shows which lines are still open.

---

## 5. Recommendations ranked by impact on "blow up and last for years"

| # | Recommendation | Why it ranks here | Effort | Who |
|---|---|---|---|---|
| 1 | **Unlock Actions** (§3.1 checklist), then one PR to green: fix Knip, Docker-only visual baselines, the phone stone spacing or `fixme`, `push` limited to `main` | Without CI, none of the trust promises are machine-checked; every merge since 11-01 went in unverified | S (Tyler, 30 min) + M (agent) | Tyler, then agent |
| 2 | **Releases from CI only**: tagged workflow, clean checkout, `assets:pull` by hash, full gate, GitHub Environment approval | The project survives a dead laptop and a second maintainer; a parent's or teacher's report can be traced to an exact build | M | agent + Tyler (secrets) |
| 3 | **Per-land asset packs and an asset/precache budget** before more lands are painted | Avoids a 100+ MiB first install and the Spark ceiling; keeps "works offline" true at 10x content | M-L | agent |
| 4 | **Storage durability**: `persist()`, `blocked`/`blocking`, a boot error path, a rule that `DB_VERSION` only rises, a restore cap and `.max()`, golden backup fixtures | Lost progress is the most likely trust failure in a no-accounts app | S-M | agent |
| 5 | **Branch protection with required checks** (verify, e2e smoke, privacy) on `main`, once green | Stops the drift from coming back; lets agents work in parallel safely | S | Tyler |
| 6 | **Freeze Godot** now (tag, drop the drift test and path triggers); retire at the next milestone | Removes a parity tax from every content change | S | agent |
| 7 | **Dependency policy**: vite 7.3.8 and vitest 4.1.12 now; one toolchain-majors branch (vite 8, vitest 5, zod 4, plugin-react 6, happy-dom 21); auto-triage of dev-scoped alerts; grouped Dependabot; monthly upkeep day | Keeps 57 alerts from becoming noise and the toolchain from falling a major behind | S now, M batch | agent |
| 8 | **Land definition of done as a test** plus a PR template | Each new land is complete and accessible by default, at 10x the number of lands | M | agent |
| 9 | **Node and runner pinning**: `engines`, `packageManager`, `.nvmrc`, `ubuntu-24.04`, actions pinned by SHA; Node 24 before 2027-04-30 | Prevents surprise breakage from upstream changes | S | agent |
| 10 | **Bounded `attempts` log** (rolling window plus summary, in the same DB bump as *evidence*'s Attempt v2) | Start-up time and backup size stay flat over years of play | M | agent |
| 11 | **CLAUDE.md restructure** (§3.8) plus generated `docs/status.md` | Every agent session starts from correct facts; costs fewer tokens per session | S-M | agent, Tyler approves |
| 12 | **Test-suite split and sharding**, network-off unit tests, smoke vs full e2e | Feedback stays fast as tests grow 5-10x | S | agent |
| 13 | **Assets out of git history** (bucket + `assets.lock.json`), generated files split per land, `.gitattributes` | Clone stays small; parallel land branches stop conflicting | M | agent + Tyler (bucket) |
| 14 | **Branch and PR hygiene**: delete merged branches, close or rebase stale PRs (#1, #3), keep PR #2 (Firebase sync) parked until *stores* approves | A clear picture of what is shipping | S | Tyler |

---

## 6. Decisions for Tyler

| ID | Decision | Options | Recommended default |
|---|---|---|---|
| D1 | How CI is paid for | (a) fix the payment and set an Actions budget; (b) make the repo public (standard runners are free for public repos, S); (c) self-hosted runner (no GitHub fee today; a $0.002/min platform charge was announced for 2026-03-01 and then postponed, S) | **(a)**, budget **$50/month**, alerts at 75/90/100%. At today's volume CI costs well under $20/month above the included minutes (U). Revisit (b) together with *sustainability*'s open-source decision |
| D2 | Godot | parity / freeze / retire (§3.4) | **Freeze now, retire at the next milestone** |
| D3 | Visual baselines | per-OS baselines / Linux-in-Docker only | **Linux in the pinned Playwright image only** |
| D4 | Dependency cadence | as they come / monthly upkeep day / quarterly | **Production security fixes within 7 days; everything else on a monthly upkeep day; toolchain majors quarterly, in one branch** |
| D5 | Where binaries live | git / Git LFS / bucket with a lock file | **Bucket (R2) + `assets.lock.json`** (LFS pricing and quotas not verified, U) |
| D6 | Offline promise | everything precached / per-land on demand / per-land plus a "keep all offline" toggle | **Per-land plus the toggle** |
| D7 | Persistent storage | never ask / ask on first launch / ask after the grown-up's first visit | **After the grown-up's first visit (the name step), plus a backup reminder in the hub when not persisted** |
| D8 | Branch protection | none / required checks on `main` / merge queue | **Required checks on `main`** as soon as it is green; a merge queue only if parallel agents keep colliding |
| D9 | Node 24 | now / Q1 2027 / at end of life | **Q1 2027** (two months' margin before 2027-04-30) |
| D10 | CLAUDE.md | leave / restructure (§3.8) | **Restructure in one docs PR**: history moved, not deleted |

---

## 7. Upkeep calendar

| Cadence | Task |
|---|---|
| Every PR | smoke e2e, unit shards, budgets, privacy spec, land definition of done |
| Nightly (`schedule`, `main` only) | full 3-project e2e, Lighthouse x3 |
| Monthly upkeep day | merge Dependabot groups; `npm audit --omit=dev`; check GitHub billing usage and budget; bump Playwright (package and image together) and re-baseline in Docker if needed; close stale branches |
| Quarterly | toolchain majors in one branch; restore every golden backup by hand on a real iPad and a real Android phone; re-read CLAUDE.md for length and stale numbers |
| Each spring | Apple's minimum Xcode/SDK for uploads (*stores* §7) |
| By each 31 August | Google Play target API (*stores* §2.2) |
| By 2027-04-30 | Node 22 end of life: move to Node 24 (S) |
| On each runner-image migration notice | pin first, migrate on purpose (the Ubuntu 26.04 rollout ran 2026-10-19 to 11-19, S) |

---

## 8. Visualisation (specified, not built)

CLAUDE.md asks for an interactive marimo notebook on DuckDB with every explanation. This brief allows one file,
so the notebook is specified here and left for a follow-up task: `notebooks/engineering_health.py`, reading DuckDB
tables `ci_runs` (run, created_at, branch, event, conclusion, seconds, cause), `ci_jobs` (job, seconds, billed
minutes, failed step), `test_files` (file, seconds, tests, environment), `audit` (package, severity, advisory,
scope, ships_to_child, action) and `assets` (path, bytes, land, precached). Panels: CI runs over time coloured by
cause, with a date-range slider; billed minutes per month against the included allowance; test time per file,
sortable and filterable by domain; audit findings by scope and severity, with a filter; and a "content multiplier"
slider projecting precache size, first-install bytes and Spark-plan installs per day. Okabe-Ito palette, never red or
green for meaning. Every number comes from the commands in §2, so the notebook can regenerate them.

---

## 9. What could not be verified

- **The exact billing state** of `lundeen-labs` (payment history, budgets, other repos' usage) and **why no runs have
  been created since 2026-11-04**. The organisation's Actions permission API was blocked from this session (403).
  The causes in §3.1 are ranked by inference.
- **The Dependabot alert list** (403). The 57 was not reconciled with `npm audit`'s 52 advisory-package pairs.
- **docs.github.com pages could not be fetched** from this sandbox. Billing, Dependabot-on-runners, auto-triage and
  troubleshooting facts rest on web-search result text quoting those pages. A third-party post claims GitHub
  re-expressed included Actions usage in dollars in October 2026. No official page confirmed it.
- Whether **Zod 3.x** has an official fix for GHSA-mrhx-c7xc-m3w5 (trackers list `<= 4.6.5`).
- **Safari's eviction rules for home-screen web apps** and whether `persist()` is granted in current Safari.
- Whether Godot's AccessKit support is **desktop-only by design** (not confirmed in an official source).
- **`needs` outputs in `container.image`** expressions (believed allowed; confirm in a test run).
- Effort and cost estimates (Godot parity, CI dollars, test growth, asset growth) are arithmetic, marked U.
- The Docker-based e2e run could not be shown here (no Docker daemon in this container).

---

## 10. Sources

**GitHub Actions and Dependabot**
- GitHub Docs, How use of GitHub Actions is measured (included minutes; public repos free; $0 default limit): https://docs.github.com/en/billing/concepts/product-billing/github-actions
- GitHub Docs, About spending limits for GitHub Actions: https://docs.github.com/en/billing/managing-billing-for-github-actions/managing-your-spending-limit-for-github-actions
- GitHub Community #166876, "GitHub Action Failing Despite Adding Budget Amount" (budget vs limit; delays after payment): https://github.com/orgs/community/discussions/166876
- GitHub Docs, Troubleshooting workflows (billing errors; `GITHUB_TOKEN` pushes): https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/troubleshooting-workflows
- GitHub Docs, About Dependabot on GitHub Actions runners (not counted against included minutes): https://docs.github.com/en/enterprise-cloud@latest/code-security/concepts/supply-chain-security/about-dependabot-on-github-actions-runners
- GitHub Blog, Dependabot on GitHub Actions and self-hosted runners GA: https://github.blog/news-insights/product-news/dependabot-on-github-actions-and-self-hosted-runners-is-now-generally-available
- GitHub Docs, Dependabot auto-triage rules (dev-scoped preset): https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-auto-triage-rules
- GitHub Changelog 2025-12-16, Actions pricing update: https://github.blog/changelog/2025-12-16-coming-soon-simpler-pricing-and-a-better-experience-for-github-actions/ ; The Register, GitHub walks back the self-hosted runner charge: https://www.theregister.com/2025/12/17/github_charge_dev_own_hardware/
- GitHub Changelog 2026-09-17, Ubuntu 26 GA and `ubuntu-latest` migration: https://github.blog/changelog/2026-09-17-ubuntu-26-generally-available-and-latest-migration
- GitHub Changelog 2025-08-15, Actions policy supports blocking and SHA pinning: https://github.blog/changelog/2025-08-15-github-actions-policy-now-supports-blocking-and-sha-pinning-actions/ ; GitHub Docs, Secure use reference: https://docs.github.com/en/enterprise-cloud@latest/actions/reference/security/secure-use

**Playwright**
- Playwright, Docker: https://playwright.dev/docs/docker
- Argos, Playwright visual regression testing in CI (baselines in the CI image; secondary): https://argos-ci.com/blog/playwright-visual-regression-testing-ci

**Web platform storage and caching**
- WebKit, Updates to Storage Policy (Safari 17 quotas, persistent mode): https://webkit.org/blog/14403/updates-to-storage-policy/
- WebKit Bugzilla 271401 (`persist()` returning false in Safari 17): https://bugs.webkit.org/show_bug.cgi?id=271401
- WebKit, Full Third-Party Cookie Blocking and More (7-day cap on script-writable storage; reported via search): https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
- MDN, Storage quotas and eviction criteria: https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- MDN, IDBOpenDBRequest `blocked` event: https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event
- Chrome for Developers, Precaching dos and don'ts (Workbox): https://developer.chrome.com/docs/workbox/precaching-dos-and-donts

**Law**
- Federal Register, Children's Online Privacy Protection Rule, 90 FR 16918 (2025-04-22): https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule

**Toolchain and engines**
- Node.js releases (Node 22 EOL 2027-04-30; Node 24 to 2028-04-30): https://nodejs.org/en/about/previous-releases
- Godot 4.5 release notes (AccessKit screen-reader support): https://godotengine.org/releases/4.5/
- Claude Code memory (`@path` imports load at start-up): https://code.claude.com/docs/en/memory
- Advisories named in §3.3: GHSA-mrhx-c7xc-m3w5 (zod) https://github.com/advisories/GHSA-mrhx-c7xc-m3w5 ; OSV CVE-2023-54404 https://osv.dev/vulnerability/CVE-2023-54404 ; vite GHSA-587h-7wmj-h5pm https://github.com/advisories/GHSA-587h-7wmj-h5pm , GHSA-r825-w8mm-5pxw https://github.com/advisories/GHSA-r825-w8mm-5pxw , GHSA-fx2h-pf6j-xcff https://github.com/advisories/GHSA-fx2h-pf6j-xcff ; happy-dom GHSA-834v-8h66-3h79 https://github.com/advisories/GHSA-834v-8h66-3h79 ; extract-zip GHSA-7pqw-9j4j-h8q3 https://github.com/advisories/GHSA-7pqw-9j4j-h8q3 ; postcss GHSA-r28c-9q8g-f849 https://github.com/advisories/GHSA-r28c-9q8g-f849

**Repository files read:** `.github/workflows/ci.yml`, `.github/workflows/godot.yml`, `.github/dependabot.yml`,
`package.json`, `package-lock.json` (header), `playwright.config.ts`, `vite.config.ts`, `lighthouserc.json`,
`knip.json`, `firebase.json`, `.gitignore`, `scripts/check-bundle-budget.mjs`, `scripts/narration/workbox.ts`,
`scripts/mobile/deploy-family.mjs`, `persistence/db.ts`, `persistence/transfer.ts`, `persistence/db.test.ts`,
`shell/App.tsx` (boot), `shell/session.ts` (hydrate), `core/constants.ts`, `core/types.ts`, `src/index.css` (fonts),
`e2e/visual.spec.ts`, `e2e/visual-still.css`, `godot/README.md`, `CLAUDE.md`, the four sibling longevity documents
(headings and the hosting section), and the file list of commit `449b839` (Coral Reef).
