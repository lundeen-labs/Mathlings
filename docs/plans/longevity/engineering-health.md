# Engineering that lasts years

*Research and design only. Written 2026-11-29 against branch `ccr-2277f031-evmsr4` (head `071e612`); `origin/main`
is still at `351b340` (2026-11-03). **Revision 2 (same day, head `b1e785d`):** every high and medium critique issue is
resolved in place; §11 lists each one. The biggest change: on 2026-11-03 **Tyler said GitHub is for version control
only, with no automations** (commit `7f1fed3`, re-read in revision 2), so §3.1 no longer assumes hosted CI comes back;
and PR #3 is a live, diverged second trunk, not a stale PR (§3.0). Every "today" gate result is now measured on a
clean export of a named commit, never on the shared checkout that other workflows edit. The cross-track plan is
`docs/plans/2026-11-29-longevity-plan.md`. Companion documents: `stores-and-compliance.md` (cited as *stores*),
`sustainability.md` (*sustainability*), `evidence-without-tracking.md` (*evidence*), `languages.md` (*languages*).*

**Labels.** **(R)** read or measured in this repository or its GitHub API on 2026-11-29. **(S)** a primary or official
source, found by web search this session (several official pages, docs.github.com among them, could not be fetched
from this sandbox, so the claim rests on the search result's text; §9 lists these). **(U)** unverified: an
estimate, an inference, or a source not reached.

---

## 1. Summary

1. **Hosted CI is off, most likely on purpose.** Every job of runs 38 to 74 (2026-11-01 04:50 to 11-04 02:42) ended in
   1 to 3 s with the billing annotation *"The job was not started because recent account payments have failed or your
   spending limit needs to be increased"* (R). Then, on **2026-11-03, Tyler said: "GitHub is used only for version
   control, no automations"** (R: commit `7f1fed3` on PR #3's branch, which deletes `ci.yml`, `godot.yml` and
   `dependabot.yml`). After 11-04, pushes to branches that still carry `ci.yml` created no runs while Dependabot's
   updater kept running, which is what GitHub's 2025-06-23 changelog describes when Actions is disabled ("Dependabot
   workflows will still run"; S, via search). **The leading explanation is that Actions was turned off deliberately;**
   that is an inference (the org's Actions-permission endpoints returned 403). §3.1 asks Tyler first whether he wants
   hosted CI back at all, and gives a no-hosted-CI option (D1 (d)).
2. **The gates run, but they are self-reported, not enforced.** Commits record local gate runs (R: `449b839` Coral
   Reef "vitest 1099, e2e 83 (new e2e/reef.spec.ts, axe-clean), lint, knip, build and bundle budget"; `3776bc7`
   Octopus Cave "e2e 85 passed, 6 failed"; `1fa9e47` "Gates (clean checkout): … knip …"), so the first draft's "no
   machine has checked the privacy e2e … on any commit" was false. The real gap: the same agent that makes a change
   reports its gates, a third party cannot reproduce them, and 6 known reds are normalized. **Knip is green on a clean
   `git archive HEAD` export**; the first draft's red Knip came from another workflow's untracked `audio/soundIds.ts`
   in the shared checkout and is withdrawn.
2a. **Two diverged trunks are the biggest engineering risk (§3.0).** PR #3 (208 commits, 356 files, +94,270/−20,428,
   mergeable state "dirty", R: GitHub API) carries the curriculum waves, a generator rewrite into
   `content/generators/*`, the CI removal and a phone e2e fix, while this branch built the Coral Reef on the old
   layout.
3. **Of the 6 e2e tests that fail in a cloud Linux container, 4 fail because of where they run, 1 is a known flake
   and 1 finds a real bug.** The 4 `visual.spec.ts` baselines depend on the host's fonts (R). Run visual tests and
   re-baseline only inside the pinned Playwright image (§3.2), and count a skipped visual run loudly. The phone
   **seesaw** test finds a real accessibility bug: stones sit closer than the 56 px touch-target minimum. The phone
   **banana** drag is a timing flake (CLAUDE.md: "the banana one intermittent"), with a fix already on PR #3
   (`f95f5cd`: wait until `elementFromPoint` at the banana's centre is the banana). Port that fix; fix the seesaw or
   `fixme` it with an issue.
4. **Only 1 of the reported vulnerabilities reaches a child's device:** Zod 3.25.76, a memory-exhaustion DoS (R:
   `npm audit --omit=dev`). Its only untrusted input is a backup file that a grown-up chooses to restore. The other
   34 vulnerable packages (52 advisory-package pairs; Dependabot reports 57) are build, test or CI tooling. The one
   that matters soonest is the **Vite dev server on Tyler's Windows machine** (Windows-only `fs.deny` bypass and
   command-execution advisories), fixed by the non-major PR #14 (§3.3).
5. **The Godot build is already frozen in practice.** It has 3,416 lines of GDScript, untouched since 2026-10-18,
   covering only the Jungle and 7 activity kinds (R). Even so, **edits to Jungle content and to the exporter's import
   graph** pay a parity cost: 23 trigger paths in `godot.yml` (guarded by a test that they cover the exporter's
   imports, not hand-kept) and a drift test inside `npm test` that filters to Jungle items, so Reef and later lands do
   not trip it (revision 2 correction). **Recommended: freeze it formally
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
   and one machine, a risk that grows every year. **Every byte a device loads must still come from the app's own
   origin** (§3.6 invariant): an asset bucket is a build input, never a runtime host.
9. **Tests are fast now and will stay fast if they are split.** 1,151 tests in 116 files take 44 s on 4 cores, and
   32 s of that is happy-dom start-up (R). Run pure-logic tests in the `node` environment, shard CI, and fail any unit
   test that touches the network: 3 stray requests to `127.0.0.1:3000` happen today (§3.7).
10. **CLAUDE.md is a changelog that every agent reads in full:** 4,749 words (36 KB), with at least 7 stale facts
    (R). Cut it to a short core of about 1,500 words. Move the dated history into `CHANGELOG.md`, put each domain's
    invariants into a nested `<domain>/CLAUDE.md` (loaded on demand by Claude Code) with a generated README for humans,
    and have a script write the numbers (§3.8). §4 sets a **definition of done for every new land** that a test can
    check. §5 ranks 15 recommendations (rec. 0 added), and §6 asks Tyler for 11 decisions, each with a default.

---

## 2. What was measured (read-only)

| Measure | Command or API | Result (R, 2026-11-29) |
|---|---|---|
| CI history | `gh api repos/lundeen-labs/Wonderlings/actions/workflows/ci.yml/runs` | 74 CI runs, 13 godot runs; CI green 5 times (runs 1-4 on 10-16, run 33 on 10-31) |
| Why the short runs failed | `gh api .../check-runs/<job>/annotations` (runs 38, 47, 69, 74) | billing annotation (quoted in §3.1), plus a notice that `ubuntu-latest` moves to Ubuntu 26 |
| Minutes used | sum of job durations for all 87 runs | 123 real jobs, **350 billed minutes** (rounded up per job), 285 raw minutes |
| Activity since 11-04 | `repos/.../events`, `commits/<sha>/check-suites` on PR #20, #21 heads | Dependabot PRs on 11-07, 11-13, 11-21; PR #21 on 11-29; **0** Actions check suites |
| Repo | `gh api repos/lundeen-labs/Wonderlings` | private, organisation-owned, not archived |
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

### 3.0 Two diverged trunks (revision 2, new)

| Line | Where | What it carries | State (R, 2026-11-29) |
|---|---|---|---|
| A | `main` / `ccr-2277f031-*` (this branch) | Coral Reef, Octopus Cave, reef rewards, Blender piece art, the longevity and engine specs | Ahead of `origin/main` (`351b340`) by many commits; still has `ci.yml` |
| B | PR #3 (`ccr-b012ae43-6596t3`, also `feat/curriculum-waves`) | 208 commits, 356 files, +94,270/−20,428: curriculum waves, `content/generators.ts` split into `content/generators/*`, `content/corrections/*`, delivery docs with decisions "taken under Tyler's go-ahead", knip in verify, the phone banana e2e fix (`f95f5cd`), and the removal of CI and Dependabot (`7f1fed3`) | Mergeable state "dirty"; last updated 2026-11-05; its body ("diff against main is currently empty") is out of date |

Line A built the reef on the old single-file generator layout that line B removed, and the two disagree on CI policy.
Every week they stay apart, the merge gets harder and the risk of losing an owner decision grows. **Recommendation 0
(new top three):** an integration plan: Tyler names the canonical line; an owner for conflicts; merge order (B's
generator split first, then A's reef content re-expressed in it, or the reverse); the full gate on the result; and
the CI decision (D1) recorded once. No other engineering work in this document should start a new long-lived branch
until this is done.

### 3.1 CI is dark: a billing lock, then no runs at all

**Start here (revision 2).** On 2026-11-03 07:44 UTC, commit `7f1fed3` on PR #3's branch recorded: *"Tyler
(2026-11-03): GitHub is used only for version control, no automations. The lundeen-labs org's Actions never assign a
runner"*, and deleted `ci.yml`, `godot.yml` and `dependabot.yml` (R: re-read through the GitHub API in revision 2).
This branch never received that commit. The billing lock below came first; the owner's decision came two days later.
So the first question is not "how do we pay?" but **"does Tyler want hosted CI back?"** (D1).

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

**Likely causes, most likely first (U, inference from the evidence; re-ranked in revision 2).**

1. **For the lock (11-01 to 11-04): a failed charge.** The lock began at 04:50 UTC, under five hours after runs 36 and
   37 started real jobs at 02:04 and 03:44 and just after a calendar-month reset, which makes it implausible that
   other repos had used up a fresh allowance; a declined charge on a billing date fits better. The annotation names
   this first (S: GitHub community discussions #166876 and similar). **The plan and its allowance are unverified**
   (U): GitHub Free's 2,000 Linux minutes is assumed, and one third-party post claims allowances moved to dollars on
   2026-10-28.
2. **For "no runs at all" after 11-04: Actions disabled, probably on purpose.** Tyler's 11-03 statement, the deletion
   of the workflows on PR #3's branch, three pushes to `feat/curriculum-waves` on 11-05 (`b5c8dee`, `6f5d265`,
   `aec4212`) that created no runs although that branch still has `ci.yml`, and Dependabot updater runs continuing on
   11-07, 13, 14, 21 and 28 all match GitHub's description of a repo or organisation with Actions disabled
   ("Dependabot workflows will still run", 2025-06-23 changelog; S, github.blog not fetchable here). Confirmed only by
   Tyler (the Actions-permission endpoints returned 403).
3. **A $0 budget with "stop usage" on**, while other private repos used a shared allowance (S: GitHub billing docs).
4. **An incident** (githubstatus.com history for 11-04).

**What Tyler must check (about 30 minutes).**

0. **Which GitHub plan is `lundeen-labs` on?** Settings → Billing → Plan. Branch protection with required checks on a
   private repo, and environment approvals, depend on it (GitHub Team or Enterprise, or a public repo; S/U: community
   discussions #72725 and #174419 report rules unenforced on private repos in a Free organisation; custom deployment
   protection rules in private repos are Enterprise-only per GitHub docs via search). Recommendations 2 and 5 and D8
   depend on the answer.
1. **Did you turn Actions off after 11-03, and do you want hosted CI back?** If no: choose D1 (d), local gates plus a
   gate report per release, and stop here. If yes, continue.
1a. Organisation `lundeen-labs` → Settings → **Billing and licensing** → Payment information and Payment history: any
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

**If hosted CI comes back, expect the known reds, not a clean slate.** Measure on a clean export of a named commit, not
the shared checkout: at `b1e785d` Knip is green on `git archive HEAD` (revision 2; the first draft's Knip failure came
from another workflow's untracked `audio/soundIds.ts`, which must **not** be deleted). The 6 e2e failures in §3.2 are
known. The workflow runs every push on every branch plus every pull request, so restrict `push` to `main` (pull
requests still run). Plan one "get to green" PR: take §3.2 and nothing else.

**Why gate evidence still ranks high, hosted or not.** The privacy e2e (zero third-party requests), the CSP, the axe
checks and the 56 px target checks are the machine evidence behind what *stores* and *evidence* promise parents and
schools. The Coral Reef, Octopus Cave and rewards merges **did** run them locally (commit messages above); what is
missing is evidence a third party can reproduce. With or without hosted CI, each release needs a **gate report**: a
script on a clean checkout of the release tag that runs every gate and saves the output with the release (it is the
*stores* R6 "How we know" page's evidence). A pre-push hook runs the fast gates locally.

### 3.2 The six cloud-Linux e2e failures

**The four visual failures come from the environment, not the app.** `playwright.config.ts` keeps baselines per
project *and* platform (`-{platform}` in `snapshotPathTemplate`), so the repo carries both `*-win32.png` and
`*-linux.png` for 2 screens on 2 projects (R). The CI comment says the Linux baselines were "rendered inside this exact
image". A plain Ubuntu 24.04 container with its own 133 system fonts (R: `fc-list`) is a different image. Glyphs that
fall through the font stack (`"Atkinson Hyperlegible", system-ui, …`) to a system font, or that are hinted
differently, change pixels. Playwright's own guidance is to match the container image to the package version, and
secondary guides add: generate every baseline inside the image CI uses, and match the CPU architecture too (S:
playwright.dev/docs/docker; Argos and others, secondary).

**The two phone physics failures are two different things (revision 2).**
- **Seesaw (`e2e/physics.spec.ts`, the test near line 74): a real bug.** Free play's seesaw trays pack 20 stones closer
  than 56 px on a 667 × 375 screen, so a particular stone cannot be picked (R: CLAUDE.md, "Known gap"). That breaks a
  non-negotiable (accessibility-first touch targets). Fix it, or `fixme` it with an issue.
- **Banana drag (near line 41): a known flake** ("the banana one intermittent", CLAUDE.md). Commit `f95f5cd` on PR #3
  found the cause: on the 667 × 375 phone the guide's ask bubble covered the first banana's centre by about a pixel, and
  the drag now waits until `document.elementFromPoint` at the banana's centre is the banana. Port that commit.
A test that is known to be red teaches everyone to ignore red.

**Proposal (not implemented here: this brief allows one file).**

| Change | Where | Effect |
|---|---|---|
| `npm run e2e:docker` and `e2e:docker:update`: a small Node script (`scripts/e2e-docker.mjs`) that reads the installed `@playwright/test` version and runs `docker run --rm --ipc=host -e PW_DOCKER=1 -v <repo>:/work -v wonderlings-nm:/work/node_modules -w /work mcr.microsoft.com/playwright:v<version>-noble bash -lc "npm ci && npx playwright test …"` | `package.json`, `scripts/` | Same pixels on Windows, a Mac, the cloud container and CI. The named volume keeps Linux `node_modules` separate from Tyler's Windows ones (native esbuild/rollup binaries differ) |
| Visual tests run only in the image: `test.skip(!process.env.PW_DOCKER && !process.env.CI, "visual baselines are rendered only in the pinned Playwright image")`, **and the skip is loud**: a warning plus a counted "visual: not run" line in the gate report, because hosted CI is off and cloud containers have no Docker daemon, so a silent skip would remove visual coverage everywhere (revision 2) | `e2e/visual.spec.ts`, gate report | Plain `npm run e2e` anywhere is green or meaningfully red, and a missing visual run is visible |
| One baseline set: drop `-{platform}` from `snapshotPathTemplate`, delete the 4 `*-win32.png`, re-baseline once with `e2e:docker:update` | `playwright.config.ts`, `e2e/visual.spec.ts-snapshots/` | Half the baselines to review; no Windows-only drift |
| Playwright version in one place, simpler (revision 2): an `e2e/Dockerfile` with `FROM mcr.microsoft.com/playwright:vX-noble`, read by both the CI job (if any) and `e2e:docker`; Dependabot updates Dockerfile `FROM` tags (it does not update `container: image:` in workflows, S), and a multi-ecosystem group (GA since 2025-07-01, S) bumps it together with `@playwright/test`, `playwright-core` and `@axe-core/playwright` in one PR | `e2e/Dockerfile`, `dependabot.yml` | Replaces the `versions` job and its `needs`-in-`container.image` uncertainty; today **every Dependabot Playwright bump fails CI** until someone edits the image tag by hand |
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
- **Dev dependencies:** batched monthly on an "upkeep day". GitHub's preset *"Dismiss low impact issues for
  development-scoped dependencies"* (opt-in for private repos) **dismisses less than the first draft implied**: it
  covers npm, `scope:development`, and a fixed list of CWEs such as CWE-1333 regex complexity (S: GitHub "criteria for
  preset rules", via search). Path traversal, code injection and symlink-write advisories in vitest, happy-dom,
  extract-zip and tmp stay open. Turn it on, but read the remaining alerts; do not treat the count as "what reaches
  children".
- **Dev-scoped is not harmless (revision 2).** For a static PWA the main supply-chain threat is a malicious build or
  test package whose install script tampers with `dist/`, not a CVE: the Shai-Hulud worm (2025-09-14) "injected
  malicious post-install scripts into popular JavaScript packages" (S: GitHub, "Our plan for a more secure npm supply
  chain"), and `trivy-action` had 76 of 77 tags force-pushed in March 2026 (S: GHSA-69fq-xp46-6x23). Defences, all
  cheap:
  - a Dependabot `cooldown` of 7 days or more for version updates (S: changelog 2025-07-01; a 3-day default since
    2026-07-14);
  - `npm ci --ignore-scripts` wherever the build allows it, with an explicit allow-list for packages that need
    install scripts (esbuild's binary, for example);
  - `npm audit signatures` in the gate report;
  - a lockfile-diff review for **new transitive packages** in every dependency PR;
  - a **diff of `dist/` between releases** (file list, sizes and hashes) in the gate report, so an injected file shows.
- **Native dependencies are outside every policy today.** `.github/dependabot.yml` covers only `npm` and
  `github-actions`; the store apps also ship Gradle dependencies (`android/build.gradle`, `android/app/build.gradle`,
  `android/variables.gradle`, the Gradle wrapper) and SwiftPM ones (`ios/App/CapApp-SPM/Package.swift`), which `npm
  audit` cannot see. Add `gradle` (directory `/android`) and `swift` (directory `/ios/App/CapApp-SPM`) entries on the
  same cadence and grouping (if Dependabot stays on; under D1 (d), run `./gradlew dependencyUpdates` and a SwiftPM
  outdated check on the upkeep day instead), and include native dependencies in the "reaches a child" triage: **they
  do reach the child**.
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
The parity machinery costs **Jungle content changes and edits to the exporter's import graph** (revision 2
correction): `godot.yml` triggers on **23 paths** (awk count), which are **not hand-kept**: a "godot.yml triggers" suite
in `scripts/godot-data.test.ts` checks that they cover every file the exporter imports. The drift export filters to
Jungle items (`CONTENT.filter((a) => a.place === undefined)` and `jungleSkills`), so Reef and later lands do not trip
it. The Coral Reef commit still had to edit `godot.yml` (+6 lines) along with `scripts/godot-data.ts` and its test.
Any change to Jungle skills, content or story copy fails `npm test` until someone runs `npm run godot:data`. The
freeze default stands on its other merits. The web app is the only accessible browser build: Godot's AccessKit screen-reader support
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
| P1 | No `navigator.storage.persist()` anywhere | Safari removes all script-writable storage (IndexedDB included) for a site after 7 days of Safari use without interaction with that site. A child on a Safari tab who skips a week can lose everything (S: WebKit ITP policy, as reported; a 2024 WebKit bug confirms it applies to all script-writable storage). Safari 17 says persistent mode exempts an origin from eviction (S: WebKit "Updates to Storage Policy", via secondary write-ups), but a WebKit bug reports `persist()` returning false in Safari 17 (S: bug 271401). Home Screen web apps "have their own counter of days of use", reset by actual use, and their first-party data is not expected to be deleted (S: the WebKit post cited in §10, blog 10218, via search text; revision 2 settles the earlier "reported both ways"). The Capacitor apps keep data in the app container, which is not subject to Safari's cap (U) | Call `persist()` by the voicepacks spec's rule: asked once at the first launch with sound on in Chromium and WebKit, which decide silently; in Firefox, which shows a permission prompt, only from the grown-ups' area, so no prompt ever appears in front of a child (*voicepacks* §5.1; revision 2 adopts it instead of this document's first "after the name step"). **In a Safari tab on iOS, prompt grown-ups in the hub to Add to Home Screen**, the documented mitigation (`family-test.md` already tells iPhone users to). Show "progress is saved on this device; make a backup" when `persisted()` is false. One trigger across *stores* G25, *evidence* EG7 and *voicepacks* |
| P2 | `openDB` has no `blocked` / `blocking` / `terminated` callbacks | With `registerType: "autoUpdate"`, a second tab or an old window running the previous version blocks the upgrade. The new tab waits forever (S: MDN `blocked` event; the old tab must close its connection on `versionchange`) | `blocking()`: close the connection **immediately**, then defer the reload to the next natural break (back on the map, or between items), never mid-activity; show any notice at grown-up level only, never a child-facing error (revision 2: an immediate `location.reload()` would break the calm, no-surprise rule). `blocked()` shows "close the other Wonderlings window" to grown-ups |
| P3 | The boot effect awaits `openWonderlingsDB()` with no `catch` (R: `shell/App.tsx` around line 261) | A failed open (storage disabled, quota, `VersionError`) is an unhandled rejection and the app never finishes hydrating (U: the visible result was not tested) | Fall back to an explicit in-memory session with a grown-up-visible notice |
| P4 | No rule against lowering `DB_VERSION` | A Firebase rollback to a release with a lower `DB_VERSION` makes every updated device fail with `VersionError` (S: IndexedDB `open` semantics, known; not re-fetched). Rollback is a documented one-click action (*stores* §2.9) | Rule: `DB_VERSION` never decreases; a release that bumps it is rolled *forward* only; CI test: `DB_VERSION >=` the value in the last release tag |
| P5 | `attempts` is append-only and `getAllAttempts()` reads it whole at every session start (`shell/session.ts:97`) | A daily player writes thousands of rows a year, so start-up and the Elo replay grow linearly, and so does the backup file (U: not timed) | Keep a rolling raw window plus a compacted per-skill/per-item summary (persisted Elo and solved snapshots); replay from summary + window. **One retention window across the docs (revision 2):** *evidence* D7's **24 months**, which a one-school-year correlational study needs, not the first draft's 180 days. This needs a DB version bump (new stores), while Attempt v2's new fields alone do not; ship both in the **v4 schema** of *evidence* EG13, alone in its release (*stores* §7.4) |
| P6 | Restore has no size cap and the snapshot schema has no array `.max()` (R) | The Zod DoS above; a huge file from a sync bug | Size cap + `.max()` per array |
| P7 | No golden backup files | A format change can break restoring an old backup without any test noticing | `persistence/fixtures/backup-v1.json`, `-v2`, `-v3` (and one per future version), **generated by a script from a seeded synthetic profile** (an obviously fake name such as "Testy McTest", a synthetic tone instead of a voice recording), never exported from a family device, plus a test that fails if a fixture's name is not on an allow-list. A second test restores each into a fresh DB and checks the result. Never delete a fixture (revision 2: v3 backups include the child's name by default and can include the grown-up's recording) |
| P8 | The Godot build saves `user://mathlings_save.json` in its own format (R: `godot/README.md`) | Two save formats to keep forever if Godot lives | Moot under the freeze/retire default |

The 2025 COPPA amendments require operators that collect children's personal information to keep a written
information-security program and a written data-retention policy (S: 90 FR 16918, 2025-04-22, effective
2025-06-23, compliance by 2026-04-22). Wonderlings keeps the child's name and recording on the device only (R:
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

**Invariant (revision 2): every byte a device loads comes from the app's own origin.** The CSP is `img-src 'self' data:
blob:`, `media-src 'self' blob: data:`, `connect-src 'self'` (R: `vite.config.ts`), and `e2e/privacy.spec.ts` fails on any
other origin. A bucket (item 3 below) is a **build input** that `assets:pull` copies into `dist/`, or it is served behind
the app's own hostname; any cross-origin asset host needs a CSP change and a privacy-spec change signed off by Tyler and
*stores* (D7). An e2e loads a land pack offline and asserts no new origin.

Workbox does not activate a service worker until its whole precache has downloaded. The Chrome team's advice is to
precache only the critical shell and leave large assets to runtime caching (S: "Precaching dos and don'ts"). At
10x content, a family on a phone plan waits for 100+ MiB before the app works offline. On the current Firebase Spark
plan (360 MB/day transfer, *stores* §2.9), about 19 **first visits** a day exhaust hosting at today's 19 MB precache
(revision 2: the precache runs on every first visit, install or not, because the public site serves the app at its
root), and about 3 a day once narration is counted (U: arithmetic). The failure mode is the public site going dark,
possibly until the next month: search reports both a 360 MB/day figure and a 10 GB/month quota with sites "disabled
until the start of the next month" (S, conflicting; firebase.google.com not fetchable here). It also silently spends a
family's mobile data in the background, a parent-trust issue: precache art only after an install or the grown-up's
first visit. That is a hard ceiling for "blow up" on the web, separate
from the cost model in *stores* and *sustainability*.

**Proposal.**

1. **Per-land asset packs.** Precache the shell plus the land the child is in (and the World map). Cache other lands
   when first visited (CacheFirst per land, versioned by content hash). Add a grown-up toggle "keep every land offline"
   for classrooms with poor Wi-Fi. This matches the per-land packs of `docs/plans/specs/voicepacks.md`, which owns the
   audio side (hashed parts, bundled in the native apps).
2. **`npm run budget` grows a second half,** `scripts/check-asset-budget.mjs` over `dist/`: precache manifest total
   (start at 15 MiB), per-land total (start at 8 MiB), largest single file **with separate caps measured first** (revision 2: 28
   files in `public/sprites` already exceed 150 KiB, including every land map, for example `reef/map.webp` at 217,330 B
   and the Jungle's `map_landscape_wide.webp` at 431,092 B; the workbox comment "none over 150 KB" is wrong). Start with
   today's maximum per class as the baseline: character frames at their current maximum, maps and scenes at about 450
   KiB, then ratchet down the way `check-bundle-budget.mjs` does. Narration per land. Re-baseline exactly like the JS budget, with the reason written in the file.
3. **Binaries out of git history.** Put rendered narration and packed art in a content-addressed bucket (a build
   input only, per the invariant above; R2's lack of an egress fee matters only for CI and new machines pulling it), keep a tracked `assets.lock.json` (path → SHA-256 → URL), and add `npm run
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
| Unit tests fail on any network, **after tracing the source first** (revision 2): the 3 `ECONNREFUSED 127.0.0.1:3000` errors come from a raw socket with no test frame and print before any test name, so they look like happy-dom's own resource loader, which a `fetch`/XHR stub would not catch. Guard at the socket level (patch `net.connect`, or undici `MockAgent` with `disableNetConnect`) or through happy-dom's resource-loading settings, and fail the test that triggers it | Fixes the 3 stray requests; the privacy rule holds inside the suite as well |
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
                       what Wonderlings is; the Non-negotiables; commands (verify, e2e:docker, assets:pull);
                       one line per domain pointing to its README; safety rules (DB_VERSION never decreases,
                       budgets are raised only by edit, the land definition of done); Tyler's standing
                       rules (visualization, plain words); pointers to the files below
CHANGELOG.md           the dated paragraphs, newest first, with Tyler's quotes (they are the "why")
docs/status.md         generated by a script: test counts, budgets, gate results, open lands
docs/architecture/     overview.md (engine summary, structure table) + one ADR per decision (adr-mobile-companion.md exists;
                       add adr-godot-freeze, adr-asset-packs, adr-visual-baselines)
<domain>/CLAUDE.md     per-domain invariants that agents must obey (DB_VERSION only rises, the CPA rule, the land definition of
                       done). Claude Code loads a nested CLAUDE.md on demand when it reads files in that folder, and
                       .claude/rules/*.md with a `paths` field loads only for matching files (S: Claude Code memory docs,
                       fetched by the critique); a plain README is never loaded automatically (revision 2)
<domain>/README.md     the same facts for humans, generated from <domain>/CLAUDE.md (or the reverse) so the two cannot drift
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
| Art | **The land map is in `world/land-maps.json` and packed; a scene for each place; guide frames under `public/sprites/`; each file under its class cap (§3.6: frames vs maps and scenes); per-land total under budget; no file loaded from another origin**; provenance and licence recorded | `DRAWN` test; asset budget (§3.6); README |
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
| 0 | **Integrate the two trunks (§3.0):** Tyler names the canonical line; an owner for conflicts; a merge order; the full gate on the result; record the CI decision once | Two diverged lines with contradictory policy is the largest risk to everything below | M-L | Tyler decides, agent merges |
| 1 | **Ask, then act on CI (§3.1, D1):** Tyler answers step 0 (plan) and step 1 (does he want hosted CI back?). Either way: a **gate report per release** from a clean checkout of the tag, a pre-push hook for fast gates, port `f95f5cd`, `fixme` or fix the seesaw, loud visual skips. If hosted CI returns: unlock, one PR to green, `push` limited to `main` | Trust promises need evidence a third party can reproduce, with or without GitHub Actions | S (Tyler, 30 min) + M (agent) | Tyler, then agent |
| 2 | **Releases from a clean, scripted build only**: a release script (or tagged workflow if D1 (a)) on a clean checkout, `assets:pull` by hash, full gate, the gate report saved with the release, and an approval step (a GitHub Environment only if the plan supports it; otherwise a local approval step in the script) | The project survives a dead laptop and a second maintainer; a parent's or teacher's report can be traced to an exact build | M | agent + Tyler (secrets) |
| 3 | **Per-land asset packs and an asset/precache budget** before more lands are painted, served only from the app's own origin (§3.6 invariant) | Avoids a 100+ MiB first visit and the Spark ceiling; keeps "works offline" true at 10x content; keeps the privacy core intact | M-L | agent |
| 4 | **Storage durability**: `persist()`, `blocked`/`blocking`, a boot error path, a rule that `DB_VERSION` only rises, a restore cap and `.max()`, golden backup fixtures | Lost progress is the most likely trust failure in a no-accounts app | S-M | agent |
| 5 | **Branch protection with required checks** (verify, e2e smoke, privacy) on `main`, once green, **only if the plan supports it on a private repo** (§3.1 step 0) and hosted CI is back; otherwise the pre-push hook and gate report of rec. 1 | Stops the drift from coming back; lets agents work in parallel safely | S | Tyler |
| 6 | **Freeze Godot** now (tag, drop the drift test and path triggers); retire at the next milestone | Removes a parity tax from every content change | S | agent |
| 7 | **Dependency and supply-chain policy**: vite 7.3.8 and vitest 4.1.12 now; one toolchain-majors branch (vite 8, vitest 5, zod 4, plugin-react 6, happy-dom 21); a `cooldown` of 7+ days; `--ignore-scripts` with an allow-list; `npm audit signatures`; lockfile-diff review; a `dist/` diff per release; Gradle and SwiftPM in the same policy; monthly upkeep day | Keeps 57 alerts from becoming noise and the toolchain from falling a major behind | S now, M batch | agent |
| 8 | **Land definition of done as a test** plus a PR template | Each new land is complete and accessible by default, at 10x the number of lands | M | agent |
| 9 | **Node and runner pinning**: `engines`, `packageManager`, `.nvmrc`, `ubuntu-24.04`, actions pinned by SHA; Node 24 before 2027-04-30 | Prevents surprise breakage from upstream changes | S | agent |
| 10 | **Bounded `attempts` log** (rolling window plus summary, in the same DB bump as *evidence*'s Attempt v2) | Start-up time and backup size stay flat over years of play | M | agent |
| 11 | **CLAUDE.md restructure** (§3.8) plus generated `docs/status.md` | Every agent session starts from correct facts; costs fewer tokens per session | S-M | agent, Tyler approves |
| 12 | **Test-suite split and sharding**, network-off unit tests, smoke vs full e2e | Feedback stays fast as tests grow 5-10x | S | agent |
| 13 | **Assets out of git history** (bucket + `assets.lock.json`), generated files split per land, `.gitattributes` | Clone stays small; parallel land branches stop conflicting | M | agent + Tyler (bucket) |
| 14 | **Branch and PR hygiene**: delete merged branches, close or rebase PR #1, keep PR #2 (Firebase sync) parked until *stores* approves. **PR #3 is not hygiene: it is rec. 0** | A clear picture of what is shipping | S | Tyler |

---

## 6. Decisions for Tyler

| ID | Decision | Options | Recommended default |
|---|---|---|---|
| D1 | CI | (a) fix the payment and set an Actions budget; (b) make the repo public (standard runners are free for public repos, S), **only after** a full-history secret and PII scan, removal or rotation of family links and APK shares (`docs/deployment/family-test.md` holds a family preview URL and an anyone-with-the-link Drive URL to a signed APK), a decision on history rewrite versus a fresh public repo, and confirmation that no fixture holds a real child's name or voice; (c) self-hosted runner (no GitHub fee today; a $0.002/min platform charge was announced for 2026-03-01 and then postponed, S); **(d) no hosted CI: gates run locally plus a pre-push hook, and a release script on a clean checkout saves a gate report with each release** | **(d), because it is what Tyler stated on 2026-11-03**, unless he now wants hosted CI back, in which case (a) with a $50/month budget plus **macOS minutes or a named Mac for iOS builds** (Linux-only pricing understated the cost), alerts at 75/90/100% (U). (b) only with the preconditions listed and with *sustainability*'s open-source decision |
| D2 | Godot | parity / freeze / retire (§3.4) | **Freeze now, retire at the next milestone** |
| D3 | Visual baselines | per-OS baselines / Linux-in-Docker only | **Linux in the pinned Playwright image only** |
| D4 | Dependency cadence | as they come / monthly upkeep day / quarterly | **Production security fixes within 7 days; everything else on a monthly upkeep day; toolchain majors quarterly, in one branch** |
| D5 | Where binaries live | git / Git LFS / bucket with a lock file | **Bucket (R2) + `assets.lock.json`** (LFS pricing and quotas not verified, U) |
| D6 | Offline promise | everything precached / per-land on demand / per-land plus a "keep all offline" toggle | **Per-land plus the toggle** |
| D7 | Persistent storage | never ask / ask on first launch / ask when a grown-up is present | **The voicepacks rule: once at the first launch with sound on in Chromium and WebKit (they decide silently); in Firefox only from the grown-ups' area, so its prompt never reaches a child; plus "Add to Home Screen" for iOS Safari tabs and a backup reminder when not persisted. One trigger across *stores* G25, *evidence* EG7 and *voicepacks* §5.1** |
| D8 | Branch protection | none / required checks on `main` / merge queue | **Required checks on `main`** as soon as it is green, **if** hosted CI returns and the plan enforces rules on a private repo (§3.1 step 0); otherwise the pre-push hook and gate report; a merge queue only if parallel agents keep colliding |
| D11 | The canonical trunk | this branch (reef) / PR #3 (curriculum waves, generator split) / merge both | **Merge both, PR #3's generator layout first, with the reef re-expressed in it** (my judgement; Tyler decides the order) |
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


## 11. Revision 2: response to the critique

| Sev. | Critique issue | What changed (section) | Agree? |
|---|---|---|---|
| High | CI section ignores Tyler's 11-03 "version control only" decision | Header; §1 item 1; §3.1 "Start here", re-ranked causes (Actions disabled on purpose leads), checklist steps 0 and 1; D1 option (d) as default; recs re-ranked. Re-read `7f1fed3` through the GitHub API in revision 2 | Agree |
| High | PR #3 is a live diverged trunk, not stale | New §3.0; §1 item 2a; rec. 0; rec. 14 no longer lists #3; new D11. PR #3's numbers re-read through the API | Agree |
| Medium | Knip red was an artifact of a dirty shared checkout | §1 item 2 and §3.1: measured on a clean export; "fix or remove the unused file" withdrawn | Agree |
| Medium | "No gate since 10-31" false; real gap is self-reporting | §1 item 2; §3.1 "Why gate evidence still ranks high": gate report per release, pre-push hook | Agree |
| Medium | One phone failure is a flake with a fix on PR #3 | §1 item 3 and §3.2 split; rec. 1 ports `f95f5cd` | Agree |
| Medium | Branch protection and environments depend on the plan; macOS minutes missing | §3.1 step 0; recs 2 and 5; D1 and D8 | Agree |
| Medium | Packs and an R2 bucket could add a third-party origin | §3.6 invariant; §1 item 8; rec. 3; DoD art line; bucket is a build input | Agree |
| Medium | Dev-scoped packages treated as harmless; auto-triage overstated | §3.3 auto-triage reworded; new "Dev-scoped is not harmless" bullet (cooldown, ignore-scripts, audit signatures, lockfile and `dist/` diffs); rec. 7 | Agree |
| Medium | Native Gradle and SwiftPM deps outside the policy | §3.3 native bullet; rec. 7 | Agree |
| Medium | Making the repo public has no history-audit precondition | D1 (b) preconditions | Agree |
| Medium | Conflicts with *evidence* and *voicepacks* on retention and the persist trigger | P1 and D7 adopt the voicepacks trigger (silent first-launch call in Chromium and WebKit; Firefox only from the grown-ups' area); P5: 24 months, a v4 bump | Agree. One window (24 months) and one trigger now appear in all four docs |
| Medium | Golden fixtures could commit a child's PII | P7: synthetic, script-generated, allow-list test | Agree |
| Low | Docker-only visual tests remove coverage silently; version source | §3.2: loud skip; `e2e/Dockerfile` plus a multi-ecosystem Dependabot group | Agree |
| Low | 150 KiB cap fails on 28 files | §3.6 item 2 and the DoD: measure first, class caps | Agree |
| Low | Hosting ceiling is per visitor | §3.6 Spark paragraph | Agree |
| Low | Safari Home Screen question answered by WebKit's post | P1 | Agree (S, via search text) |
| Low | Per-domain CLAUDE.md or path rules suit Claude Code better | §3.8 layout | Agree |
| Low | Billing cause ranking ignores timing; plan unverified | §3.1 cause 1 | Agree |
| Low | Godot parity tax overstated | §1 item 5; §3.4 | Agree |
| Low | `blocking` reload would interrupt a child | P2 | Agree |
| Low | Network stub may miss the stray requests | §3.7 row | Agree |
