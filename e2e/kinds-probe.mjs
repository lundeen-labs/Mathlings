// Measures every shipped kind, at every tier it is drawn at, on the kind probe (contract
// docs/curriculum/delivery/wave-1b.md E23, F6): the play screen a child sees, opened on one item by the
// MATHLINGS_PROBE=1 build's `?probe` route (shell/probe/ProbeView.tsx).
//
// Usage: node e2e/kinds-probe.mjs <baseURL of a probe build> [--kinds=<kind>,<kind>] [--workers=<n>] [--record]
// (`npm run check:kinds` builds dist-probe/, serves it on PROBE_PORT and runs this.)
//
// The matrix (E23, trimmed so a full run stays near 30 minutes): every kind-tier's demonstration rung at
// all six sizes, fresh; the demonstration rung after one miss and with Newton's offer docked at 640x320
// and 844x340; the two more ladder items per kind-tier at 640x320, fresh; and axe once per item and tier,
// at 640x320, fresh, and again after the miss at 640x320 (Newton's docked words, F7). Each screen fails on:
//   fit:scroll-y / fit:scroll-x   the page scrolls
//   fit:clipped                   the one-screen frame cuts content off (more than 2 px)
//   fit:done-off-screen           a Done button is not wholly on screen
//   fit:hint-scrolls              Newton's words docked on a sideways phone are taller than their box (they scroll;
//                                 measured after the first miss, so a first miss's words fit their room)
//   tap:<name>                    a piece, key or choice on the board (or the offer's buttons) does not answer a
//                                 tap at its centre (document.elementFromPoint lands on something else; for a free
//                                 piece, another free piece of the same sort counts as answering: trays pack pieces
//                                 closer than their 56 px hit boxes, and the pitch check measures that)
//   pitch:<entity>                on a phone, a free piece's centre is under 24 CSS px from another free piece's
//   axe:<rule>                    an axe rule (wcag2a, wcag2aa, wcag21aa, wcag22aa; target-size included) of serious
//                                 or critical impact
//   tier:<shown>                  the screen is not at the tier asked (the probe clamps to what the item can draw)
// e2e/kinds-offenders.json is a no-new-violator ratchet over these: a failure it does not list fails the run,
// and so does a listed one that now passes (delete it). --record rewrites the entries of the kinds run (the
// foundation recorded Wave 1a's; afterwards the list may only shrink). Exit code 1 on any difference.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test"; // headless browser
import AxeBuilder from "@axe-core/playwright";

/** Stop with a message, not a stack trace, on a mistake in how the run was asked for. */
function usageError(message) {
  console.error(message);
  process.exit(2);
}

const args = process.argv.slice(2);
const BASE = args.find((a) => !a.startsWith("--"));
if (!BASE) usageError("usage: node e2e/kinds-probe.mjs <baseURL> [--kinds=a,b] [--workers=n] [--record]");
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ONLY = flag("kinds")?.split(",").map((k) => k.trim()).filter(Boolean) ?? null; // the kinds to run, or all
const WORKERS = Math.max(1, Number(flag("workers") ?? 2)); // pages measuring at once
const RECORD = args.includes("--record");
const OFFENDERS = new URL("./kinds-offenders.json", import.meta.url);

/** The six sizes (CSS px, browser bars already subtracted): five phones and an iPad held sideways. */
const SIZES = {
  "640x320": { width: 640, height: 320, phone: true }, // small phone, sideways
  "667x375": { width: 667, height: 375, phone: true }, // iPhone SE, sideways
  "844x340": { width: 844, height: 340, phone: true }, // iPhone 14 sideways in Safari
  "932x400": { width: 932, height: 400, phone: true }, // large phone, sideways
  "360x560": { width: 360, height: 560, phone: true }, // small Android, upright
  "1180x820": { width: 1180, height: 820, phone: false }, // iPad, sideways
};
const STATE_SIZES = ["640x320", "844x340"]; // where the miss and offer states are measured
const LADDER_SIZE = "640x320"; // where the two more ladder items are measured, and axe runs (fresh, and after the miss)
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const SETTLE_MS = 400; // after the screen is up: the board has fitted its box (motion is reduced)

/** The probe URL of one screen. */
const urlOf = (row) => `${BASE}/?probe=${encodeURIComponent(row.id)}&tier=${row.tier}&state=${row.state}`;
/** The offender list's key for one screen. */
const keyOf = (row) => `${row.kind} | ${row.id} | ${row.tier} | ${row.state} | ${row.size}`;

/** The browser context for one size: a phone is touch and mobile, the iPad touch; motion reduced, no service worker. */
function contextFor(browser, size) {
  const s = SIZES[size];
  return browser.newContext({
    viewport: { width: s.width, height: s.height },
    hasTouch: true,
    isMobile: s.phone,
    deviceScaleFactor: s.phone ? 2 : 1,
    reducedMotion: "reduce",
    serviceWorkers: "block",
    locale: "en-US",
  });
}

/** Every failure on the screen now (see the header). Runs in the page. */
function failuresInPage({ phone }) {
  const fails = [];
  const root = document.scrollingElement ?? document.documentElement;
  if (root.scrollHeight - window.innerHeight > 0) fails.push("fit:scroll-y");
  if (root.scrollWidth - window.innerWidth > 0) fails.push("fit:scroll-x");
  const frame = document.querySelector('[data-testid="screen"]');
  if (frame && Math.max(frame.scrollHeight - frame.clientHeight, frame.scrollWidth - frame.clientWidth) > 2) fails.push("fit:clipped");
  for (const done of [...document.querySelectorAll("button")].filter((b) => /^\s*✓?\s*Done\s*$/.test(b.textContent ?? ""))) {
    const r = done.getBoundingClientRect();
    if (!(r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth)) fails.push("fit:done-off-screen");
  }
  // Newton's docked words (player/ActivityPlayer.tsx DockedWords): a box of their own on a sideways phone, which must
  // hold them; floating in his bubble they lay nothing out (display: contents), and the bubble is measured as above.
  for (const words of document.querySelectorAll('[data-testid="hint-notes"], [data-testid="demonstration"]')) {
    if (getComputedStyle(words).display !== "contents" && words.scrollHeight - words.clientHeight > 1) fails.push("fit:hint-scrolls");
  }
  const nameOf = (el) => el.getAttribute("data-entity-id") ?? el.getAttribute("data-testid") ?? el.getAttribute("aria-label") ?? (el.textContent ?? "").trim().slice(0, 24);
  const isFree = (el) => el.getAttribute("data-testid") === "entity-node" && (el.textContent ?? "").includes(", free");
  /** A piece's sort, its name without its count ("nut 3" and "nut 4" are both "nut"). */
  const sortOf = (el) => (el.getAttribute("aria-label") ?? "").replace(/\s+\d+$/, "");
  /**
   * Whether a tap meant for `el` that lands on `hit` still gets the child what they reached for: the piece
   * itself, or (for a free piece in a tray) another free piece of the same sort, since trays pack their pieces
   * closer than a piece's 56 px hit box and every free nut is as good as the next. How close they sit is the
   * pitch check's business.
   */
  const answers = (el, hit) => {
    if (!hit) return false;
    if (el.contains(hit)) return true;
    const piece = hit.closest('[data-testid="entity-node"]');
    return piece !== null && isFree(el) && isFree(piece) && sortOf(piece) === sortOf(el);
  };
  const targets = new Set(
    document.querySelectorAll(
      '[data-testid="board"] button, [data-testid="board"] [role="button"], [data-testid="board"] [role="radio"], [data-testid="board"] label:has(input), [data-testid="offer-go"], [data-testid="offer-stay"]',
    ),
  );
  for (const el of targets) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === "hidden") continue; // not drawn
    if (!answers(el, document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) fails.push(`tap:${nameOf(el)}`);
  }
  if (phone) {
    const free = [...document.querySelectorAll('[data-testid="entity-node"]')]
      .filter(isFree)
      .map((el) => { const r = el.getBoundingClientRect(); return { id: nameOf(el), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const close = new Set();
    for (let i = 0; i < free.length; i += 1) {
      for (let j = i + 1; j < free.length; j += 1) {
        if (Math.hypot(free[i].x - free[j].x, free[i].y - free[j].y) < 24) close.add(free[i].id).add(free[j].id);
      }
    }
    for (const id of close) fails.push(`pitch:${id}`);
  }
  return [...new Set(fails)].sort();
}

/** Open one screen and measure it. Returns its sorted failures. Throws when the screen never comes up. */
async function measure(page, row) {
  await page.goto(urlOf(row), { waitUntil: "domcontentloaded" });
  const section = page.locator('section[aria-label="activity"]');
  await section.waitFor({ timeout: 20_000 });
  if (row.state === "miss") await page.getByTestId("hint-area").waitFor({ timeout: 10_000 });
  if (row.state === "offer") await page.getByTestId("session-offer").waitFor({ timeout: 10_000 });
  if (row.state === "fresh") await page.getByTestId("guide-bubble").waitFor({ timeout: 5_000 }); // the guide's ask is up
  const open = await page.evaluate(() => window.__probe);
  if (open?.id !== row.id || open?.state !== row.state) throw new Error(`the probe opened ${JSON.stringify(open)}, not ${row.id} ${row.state}`);
  await page.waitForTimeout(SETTLE_MS);
  const fails = await page.evaluate(failuresInPage, { phone: SIZES[row.size].phone });
  const shown = await section.getAttribute("data-cpa-level");
  if (shown !== row.tier) fails.push(`tier:${shown}`);
  if (row.axe) {
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    for (const v of results.violations) if (v.impact === "serious" || v.impact === "critical") fails.push(`axe:${v.id}`);
  }
  return [...new Set(fails)].sort();
}

const started = Date.now();
const browser = await chromium.launch();

// The kinds and their items, from the probe build itself (shell/probe/probeKinds.ts).
const index = await (await contextFor(browser, "1180x820")).newPage();
await index.goto(`${BASE}/?probe`);
await index.getByTestId("probe-index").waitFor({ timeout: 20_000 });
const kinds = await index.evaluate(() => window.__probeKinds);
if (!Array.isArray(kinds) || kinds.length === 0) usageError(`${BASE} is not a kind probe build (window.__probeKinds is empty): run npm run check:kinds`);
await index.context().close();
const unknown = (ONLY ?? []).filter((k) => !kinds.some((x) => x.kind === k));
if (unknown.length) usageError(`no shipped kind is called ${unknown.join(", ")} (kinds: ${[...new Set(kinds.map((k) => k.kind))].join(", ")})`);
const chosen = kinds.filter((k) => ONLY === null || ONLY.includes(k.kind));

/** Every screen of the matrix, grouped by size so each worker keeps one context per size. */
const rows = [];
for (const k of chosen) {
  const base = { kind: k.kind, tier: k.tier };
  for (const size of Object.keys(SIZES)) rows.push({ ...base, id: k.demo, state: "fresh", size, axe: size === LADDER_SIZE });
  for (const size of STATE_SIZES) for (const state of ["miss", "offer"]) rows.push({ ...base, id: k.demo, state, size, axe: state === "miss" && size === LADDER_SIZE });
  for (const id of k.more) rows.push({ ...base, id, state: "fresh", size: LADDER_SIZE, axe: true });
}
rows.sort((a, b) => a.size.localeCompare(b.size));

const listed = JSON.parse(readFileSync(OFFENDERS, "utf8"));
const offenders = listed.offenders ?? {};
const results = new Map(); // key -> failures

let next = 0;
async function worker() {
  const pages = new Map(); // size -> page
  while (next < rows.length) {
    const row = rows[next++];
    if (!pages.has(row.size)) pages.set(row.size, await (await contextFor(browser, row.size)).newPage());
    const page = pages.get(row.size);
    const expected = offenders[keyOf(row)] ?? [];
    let fails;
    try {
      fails = await measure(page, row);
    } catch (err) {
      fails = await measure(page, row).catch((again) => [`error:${String(again.message ?? again).split("\n")[0]}`]); // one retry: a slow load
      if (fails.length === 0) console.log(`retried after: ${String(err.message ?? err).split("\n")[0]} (${keyOf(row)})`);
    }
    // A difference from the list is measured once more on a fresh load, so a screen caught mid-change is not reported.
    if (fails.join() !== [...expected].sort().join()) fails = await measure(page, row).catch((err) => [`error:${String(err.message ?? err).split("\n")[0]}`]);
    results.set(keyOf(row), fails);
    const done = results.size;
    if (done % 25 === 0 || done === rows.length) console.log(`${done} of ${rows.length} screens (${Math.round((Date.now() - started) / 1000)} s)`);
  }
  for (const page of pages.values()) await page.context().close();
}
await Promise.all(Array.from({ length: Math.min(WORKERS, rows.length) }, () => worker()));
await browser.close();

// Compare with the ratchet: kinds outside this run keep their entries untouched.
const inRun = (key) => chosen.some((k) => key.startsWith(`${k.kind} | `) && key.split(" | ")[2] === k.tier);
const added = [];
const fixed = [];
for (const [key, fails] of results) {
  const was = new Set(offenders[key] ?? []);
  for (const f of fails) if (!was.has(f)) added.push(`${key}  ${f}`);
  for (const f of was) if (!fails.includes(f)) fixed.push(`${key}  ${f}`);
}
for (const key of Object.keys(offenders)) if (inRun(key) && !results.has(key)) for (const f of offenders[key]) fixed.push(`${key}  ${f}  (no such screen any more)`);

const seconds = Math.round((Date.now() - started) / 1000);
const failing = [...results.values()].filter((f) => f.length > 0).length;
console.log(`${results.size} screens, ${rows.filter((r) => r.axe).length} with axe, ${chosen.length} kind-tiers of ${new Set(chosen.map((k) => k.kind)).size} kinds, in ${Math.floor(seconds / 60)} min ${seconds % 60} s`);
console.log(`${failing} screens with a failure, all of them listed: ${added.length === 0 ? "yes" : "no"}`);

if (RECORD) {
  const kept = Object.fromEntries(Object.entries(offenders).filter(([key]) => !inRun(key)));
  for (const [key, fails] of results) if (fails.length) kept[key] = fails;
  const sorted = Object.fromEntries(Object.entries(kept).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(OFFENDERS, `${JSON.stringify({ ...listed, offenders: sorted }, null, 2)}\n`);
  console.log(`recorded ${Object.keys(sorted).length} screens with failures in e2e/kinds-offenders.json`);
  process.exit(0);
}
if (added.length) {
  console.log(`\nNew failures (${added.length}), not in e2e/kinds-offenders.json:`);
  for (const line of added) console.log(`  ${line}`);
}
if (fixed.length) {
  console.log(`\nListed in e2e/kinds-offenders.json but passing now (${fixed.length}): delete them from the list`);
  for (const line of fixed) console.log(`  ${line}`);
}
process.exit(added.length || fixed.length ? 1 : 0);
