// Measures whether every Mathlings screen fits a phone without scrolling, in portrait and landscape.
//
// Usage: node e2e/fit-probe.mjs [baseURL]   (default http://127.0.0.1:4173, a `vite preview` of dist/)
// For each viewport it walks the map (every station, the globe and the signposts must answer a tap at their
// centre, and every shown label chip's subject pill must be uncovered), the first activity of every place
// (or its empty-state screen while the place has no activities yet), the same activity after a
// wrong answer (hint panel open), Tower Cliffs with Newton's offer docked beside the board (its buttons and
// every cell must answer a tap), Seesaw River with the offer docked beside a Quick Facts warm-up (every key,
// Back and Done must answer a tap), Seesaw River's number-sentence tier (a returning child with the sides
// in progress: every key of the sentence pad and Done must answer a tap), the World map, two land pages
// (Coral Reef, Word Waterfall), free play, the
// collection and the grown-up gate, and prints how many
// pixels the page overflows vertically and horizontally and whether the Done button is fully visible.
// Exit code 1 when anything overflows, so it can gate a change.
import { readFileSync } from "node:fs"; // reads the region list
import { chromium } from "@playwright/test"; // headless browser

const BASE = process.argv[2] ?? "http://127.0.0.1:4173"; // the app under test
const VIEWPORTS = [ // visible CSS pixel areas (browser bars already subtracted)
  { name: "phone-portrait-small", width: 360, height: 560 }, // small Android with Chrome's bars
  { name: "iphone-portrait", width: 390, height: 664 }, // iPhone 14 in Safari
  { name: "phone-portrait-large", width: 430, height: 800 }, // large phone
  { name: "phone-landscape-small", width: 640, height: 320 }, // small phone, landscape
  { name: "iphone-landscape", width: 844, height: 340 }, // iPhone 14 landscape in Safari
  { name: "phone-landscape-large", width: 932, height: 400 }, // large phone landscape
];
// Every live Jungle place, in map order, with its skills: scripts/regions.json, written from rewards/catalog.ts
// REGIONS by `npm run godot:data`.
const REGION_DATA = JSON.parse(readFileSync(new URL("../scripts/regions.json", import.meta.url), "utf8")).regions;
const REGIONS = REGION_DATA.map((r) => r.id);
/** Every skill of every live place (a returning child is seeded with all of them, the Wave 1b skills included). */
const REGION_SKILLS = REGION_DATA.flatMap((r) => r.skills);

/** Overflow in pixels of the page and whether the Done button (if any) sits fully inside the viewport. */
async function measure(page) {
  return page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement; // the page's scroller
    const done = [...document.querySelectorAll("button")].find((b) => /^\s*✓?\s*Done\s*$/.test(b.textContent ?? "")); // the Done button
    const r = done?.getBoundingClientRect(); // where it is on screen
    return {
      overflowY: Math.max(0, root.scrollHeight - window.innerHeight), // pixels you would have to scroll down
      overflowX: Math.max(0, root.scrollWidth - window.innerWidth), // pixels you would have to scroll sideways
      // Content cut off inside the fixed one-screen frame (unreachable without scrolling, so it counts as a failure).
      clipped: (() => { const el = document.querySelector('[data-testid="screen"]'); return el ? Math.max(0, el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth) : 0; })(),
      done: done ? (r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth ? "visible" : `off-screen (bottom ${Math.round(r.bottom)} of ${window.innerHeight})`) : "none",
    };
  });
}

/** Buttons on map screens that must answer a tap at their centre: stations, land tiles, area cards, signposts and the globe. */
const TAPPABLE = '[data-testid^="region-"], [data-testid="globe-button"], [data-testid^="signpost-"], [data-testid^="land-"][type="button"], button[data-testid^="area-"]';

/** The tappable buttons something else covers: a tap at the button's centre would land on another element. */
async function blockedOn(page) {
  return page.evaluate((sel) => [...document.querySelectorAll(sel)] // every tappable button on screen
    .filter((el) => !el.disabled && getComputedStyle(el).visibility !== "hidden") // a disabled, hidden paging arrow cannot be tapped, so it is not checked
    .filter((el) => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !hit || !el.contains(hit); }) // something else answers a tap at its centre
    .map((el) => el.getAttribute("data-testid")), TAPPABLE); // named by test id
}

/**
 * The station label chips whose subject pill (the MATH word and its picture) something else covers: a tap
 * or a look at the pill's centre would land on another chip or station, or under Newton's speech bubble.
 * A chip hidden on purpose (`data-shown="false"`: no clear spot on a crowded phone, its name still spoken
 * and in the station's accessible name) is skipped; so is one hidden in calm mode. Newton himself stands
 * below the stations (z-20), so he can never cover a pill; his bubble (z-40, pointer-events none) is
 * checked by its box. Returns the covered chips' test ids.
 */
async function pillsCovered(page) {
  return page.evaluate(() => {
    // Newton's bubble covers a pill only while it is drawn: where no spot clears every guide and
    // chip the map keeps it mounted but hidden (data-clear="false"), and Newton is heard, not seen.
    const offer = document.querySelector('[data-testid="map-offer"]');
    const bubble = offer && getComputedStyle(offer).visibility !== "hidden" ? offer.getBoundingClientRect() : undefined;
    return [...document.querySelectorAll('[data-testid^="chip-"]')]
      .filter((chip) => chip.getAttribute("data-shown") !== "false" && getComputedStyle(chip).visibility !== "hidden") // shown chips only
      .filter((chip) => {
        const pill = chip.querySelector('[data-testid^="subject-"]');
        const r = pill?.getBoundingClientRect();
        if (!r || r.width === 0) return false; // no pill drawn
        const [x, y] = [r.left + r.width / 2, r.top + r.height / 2]; // the pill's centre
        const hit = document.elementFromPoint(x, y);
        const underBubble = bubble !== undefined && x > bubble.left && x < bubble.right && y > bubble.top && y < bubble.bottom;
        return !hit || !chip.contains(hit) || underBubble; // something else answers there
      })
      .map((chip) => chip.getAttribute("data-testid"));
  });
}

/** Tab from the top to the next free piece and drop it in the next open slot (Enter picks it up, Enter places it). */
async function placeOne(page) {
  await page.evaluate(() => document.activeElement?.blur()); // Tab order from the top of the page
  for (let presses = 0; presses < 80; presses += 1) {
    await page.keyboard.press("Tab");
    const free = await page.evaluate(() => { const el = document.activeElement; return el?.getAttribute("data-testid") === "entity-node" && (el.textContent ?? "").includes(", free"); });
    if (free) { await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); return; }
  }
  throw new Error("Tab never reached a free piece");
}

/** Tab from the top to the Done button and press it. */
async function pressDone(page) {
  await page.evaluate(() => document.activeElement?.blur());
  for (let presses = 0; presses < 80; presses += 1) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => /^\s*✓?\s*Done\s*$/.test(document.activeElement?.textContent ?? ""))) { await page.keyboard.press("Enter"); return; }
  }
  throw new Error("Tab never reached Done");
}

/**
 * Play Tower Cliffs from a fresh session until Newton's offer of an easier place is docked beside the board
 * (it comes after three first-try misses in a row while the area is not ready): each item asks for N pieces
 * in its cells (the warm-up baskets and the teen crates come first there), and each is first missed by one
 * and then finished. Throws if another kind of board comes first, so the row is never measured on the wrong
 * screen.
 */
async function reachOffer(page) {
  await page.getByTestId("region-place_valley").press("Enter");
  for (let item = 0; item < 10; item += 1) {
    await page.getByTestId("board").waitFor();
    await page.waitForTimeout(900); // the item settles (its ask, its pieces)
    if (await page.getByTestId("session-offer").count()) return; // Newton's offer is up
    const ask = (await page.getByTestId("story-ask").innerText()).trim();
    const n = Number(/(\d+)/.exec(ask)?.[1] ?? Number.NaN); // the pieces asked for
    const cells = await page.locator("[data-snap-id]").count();
    if (!Number.isFinite(n) || cells < n) throw new Error(`Tower Cliffs item ${item} is not a cells board: "${ask}"`);
    const filled = () => page.locator('[data-snap-id][aria-label*="filled"]').count();
    // A first-try miss, one short, on every item: a right first try would make the child ready and end the
    // on-ramp. (A key on the board skips a demonstration that has not opened yet, so that try counts too.)
    while ((await filled()) < n - 1) await placeOne(page);
    await pressDone(page);
    await page.waitForTimeout(700); // the hint opens
    while ((await filled()) < n) await placeOne(page);
    await pressDone(page);
    await page.locator('[data-feedback="celebrating"]').waitFor(); // the celebration beat
    const go = page.getByTestId("beat-continue"); // its Continue button, armed after a moment
    await go.waitFor({ timeout: 8000 }).then(() => page.waitForTimeout(900)).then(() => go.press("Enter"), () => undefined);
    await page.locator('[data-feedback="celebrating"]').waitFor({ state: "detached", timeout: 15000 }); // and the next item
  }
  throw new Error("Newton's offer never came at Tower Cliffs");
}

/**
 * The board's cells and the offer's buttons that a tap at their centre would miss with Newton's offer docked:
 * a cell whose centre lands outside the board or on the "← Map" button, or an offer button something covers.
 */
async function offerBlocked(page) {
  return page.evaluate(() => {
    const board = document.querySelector('[data-testid="board"]');
    const back = document.querySelector('[data-testid="activity-back"]');
    const centreHit = (el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); };
    const cells = [...document.querySelectorAll("[data-snap-id]")].filter((el) => { const hit = centreHit(el); return !hit || !board?.contains(hit) || back?.contains(hit); });
    const buttons = ["offer-go", "offer-stay"].map((id) => document.querySelector(`[data-testid="${id}"]`)).filter((el) => !el || !el.contains(centreHit(el)));
    return [...cells.map((el) => `cell ${el.getAttribute("data-snap-id")}`), ...buttons.map((el, i) => el?.getAttribute("data-testid") ?? `offer button ${i} missing`)];
  });
}

/** Every button on the board (a pad's keys, Back, Clear, Done) and the offer's that a tap at its centre would miss. */
async function padBlocked(page) {
  return page.evaluate(() => {
    const centreHit = (el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); };
    const keys = [...document.querySelectorAll('[data-testid="board"] button')].filter((el) => !el.disabled);
    const offer = ["offer-go", "offer-stay"].map((id) => document.querySelector(`[data-testid="${id}"]`)).filter((el) => el !== null);
    return [...keys, ...offer].filter((el) => { const hit = centreHit(el); return !hit || !el.contains(hit); }).map((el) => el.getAttribute("data-testid") ?? el.textContent?.trim());
  });
}

/** Tuck the guide's ask bubble with one tap, as a child would, if it is up (it may cover keys while it is read). */
async function tuckBubble(page) {
  const bubble = page.getByTestId("guide-bubble");
  if (!(await bubble.isVisible())) return;
  // On a sideways phone the ask lets presses through to the board, and the first press on the board tucks it
  // (Wave 1b F5, E19 a). A tap on the bubble would land on the piece or key under it, and the guide's button
  // may sit under a pad's keys (z-35 over z-30), so the probe presses the board's own ground, under no piece or
  // key: what a child's first tap does, without moving anything. It must tuck the ask, or the row is not run.
  const through = await bubble.evaluate((el) => getComputedStyle(el).pointerEvents === "none");
  if (through) {
    await page.getByTestId("board").dispatchEvent("pointerdown", { pointerId: 1, pointerType: "touch", isPrimary: true });
    await bubble.waitFor({ state: "hidden", timeout: 3000 });
  } else {
    await bubble.click();
  }
  await page.waitForTimeout(300);
}

/** After a celebration beat: press its Continue once it arms, and wait for the next item. */
async function nextItem(page) {
  await page.locator('[data-feedback="celebrating"]').waitFor();
  const go = page.getByTestId("beat-continue");
  await go.waitFor({ timeout: 8000 }).then(() => page.waitForTimeout(900)).then(() => go.press("Enter"), () => undefined);
  await page.locator('[data-feedback="celebrating"]').waitFor({ state: "detached", timeout: 15000 });
}

/**
 * Play Seesaw River until Newton's offer docks beside a Quick Facts warm-up (the place's warm-ups are facts to
 * 20; the offer comes after three first-try misses in a row while the area is not ready): each fact is first
 * answered one off and then right, and the seesaw in between gets one stone, then stones until it reads
 * balanced. Throws if another board comes, so the row is never measured on the wrong screen.
 */
async function reachFactOffer(page) {
  await page.getByTestId("region-balance_bay").press("Enter");
  for (let item = 0; item < 10; item += 1) {
    await page.getByTestId("board").waitFor();
    await page.waitForTimeout(900); // the item settles
    if (await page.getByTestId("session-offer").count()) {
      if (!(await page.getByTestId("fact-recall").count())) throw new Error("Newton's offer at Seesaw River came with a board that is not Quick Facts");
      return;
    }
    if (await page.getByTestId("fact-recall").count()) {
      const eq = (await page.getByTestId("equation").innerText()).replace(/\s+/g, " ");
      const m = /(\d+) ([+−-]) (\d+)/.exec(eq);
      if (!m) throw new Error(`Seesaw River item ${item}: no fact in "${eq}"`);
      const answer = m[2] === "+" ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3]);
      const type = async (n) => { for (const d of String(n)) await page.getByTestId(`pad-${d}`).press("Enter"); await page.getByTestId("fact-done").press("Enter"); };
      await type(answer === 9 ? 8 : answer + 1); // a first-try miss
      await page.waitForTimeout(700);
      for (let i = 0; i < 3; i += 1) await page.getByTestId("fact-backspace").press("Enter");
      await type(answer);
    } else if (await page.getByTestId("balance").count()) {
      await placeOne(page); // one stone: a first-try miss (no item of the place balances on one)
      await page.getByTestId("balance-done").press("Enter");
      await page.waitForTimeout(700);
      for (let i = 0; i < 20 && !/balanced/.test(await page.getByTestId("balance-state").innerText()); i += 1) await placeOne(page);
      await page.getByTestId("balance-done").press("Enter");
    } else throw new Error(`Seesaw River item ${item} is neither Quick Facts nor a seesaw`);
    await nextItem(page);
  }
  throw new Error("Newton's offer never came at Seesaw River");
}

/**
 * The first nine items Seesaw River's three kinds serve (ids are permanent, contract D6), answered right a day
 * ago: with the sides in progress (P(known) 0.8) the session climbs those ladders to their drawn items, which a
 * child this far along plays as the number sentence on the pad.
 */
const SENTENCE_SEED = [
  ["balance:1+1:r", "equality.relation"], ["balance:1+1:l", "equality.relation"], ["balance:1+2:r", "equality.relation"],
  ["balance_equation:turnaround-1+2-rr", "equality.relation"], ["balance_equation:turnaround-2+1-rl", "equality.relation"], ["balance_equation:turnaround-1+3-ll", "equality.relation"],
  ["balance_equation:any_slot-1+1=2-lr", "equality.unknown_position"], ["balance_equation:any_slot-1+2=3-ll", "equality.unknown_position"], ["balance_equation:any_slot-3-1=2-lr", "equality.unknown_position"],
];

/**
 * Make this profile a returning child whose skills are all in progress (0.8), with Seesaw River's first items
 * played. Every skill of every live place is seeded (scripts/regions.json), so a skill a later wave adds is in
 * progress too, not left at the prior where the session would serve it first. A seed never lowers a skill
 * already known (heavier and lighter stays known from `seedHeavierKnown`).
 */
async function seedSentenceTier(page) {
  await page.evaluate(async ({ seed, skills }) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open("mathlings"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const put = (store, val) => new Promise((res, rej) => { const tx = db.transaction(store, "readwrite"); tx.objectStore(store).put(val); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    const get = (store, key) => new Promise((res, rej) => { const req = db.transaction(store, "readonly").objectStore(store).get(key); req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    for (const skill of skills) {
      const known = await get("mastery", skill); // the row an earlier seed or play wrote, if any
      if (!known || known.pKnown < 0.8) await put("mastery", { skill, pKnown: 0.8, lastSeenAt: Date.now() - 3_600_000 });
    }
    let ts = Date.now() - 86_400_000;
    for (const [activityId, skill] of seed) await put("attempts", { activityId, skills: [skill], correct: true, predicted: 0.8, ts: (ts += 1000) });
    db.close();
  }, { seed: SENTENCE_SEED, skills: REGION_SKILLS });
}

/**
 * Seesaw River's ready root, heavier and lighter (Wave 1b), known on this profile (0.97, with its Mathling Hefty
 * already met, so no friendship banner opens): once Which Is Heavier? has items, a fresh Seesaw River serves it
 * first and leaves its on-ramp, and the Quick Facts warm-ups the offer row is measured on would never come
 * (contract docs/curriculum/delivery/wave-1b.md §2.3 item 4). While it has no items this changes nothing.
 */
async function seedHeavierKnown(page) {
  await page.evaluate(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open("mathlings"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const put = (store, val) => new Promise((res, rej) => { const tx = db.transaction(store, "readwrite"); tx.objectStore(store).put(val); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    await put("mastery", { skill: "measurement.attributes", pKnown: 0.97, lastSeenAt: Date.now() - 3_600_000 });
    await put("collection", { id: "hefty", unlockedAt: Date.now() - 3_600_000 });
    db.close();
  });
}

/** Open the map: on a first launch measure the warm-up, then skip it and Newton's prologue (keyboard, so overlap cannot block it). */
async function openMap(page, rows, vp) {
  await page.goto(BASE); // the app's home
  const nameSkip = page.getByTestId("name-skip"); // the first-launch name screen's "Skip for now"
  if (await nameSkip.waitFor({ timeout: 4000 }).then(() => true, () => false)) { // first launch only
    await page.waitForTimeout(800); // let it settle
    rows?.push({ vp: vp.name, screen: "name", ...(await measure(page)) }); // the grown-up's name screen must fit too
    await nameSkip.press("Enter"); // go on without a name
  }
  const skip = page.getByTestId("placement-skip"); // the first-launch warm-up's Skip button
  if (await skip.waitFor({ timeout: 4000 }).then(() => true, () => false)) { // first launch only
    await page.waitForTimeout(1200); // let it settle
    rows?.push({ vp: vp.name, screen: "warm-up", ...(await measure(page)) });
    await skip.press("Enter"); // skip it
  }
  const later = page.getByTestId("story-later"); // Newton's prologue, first visit only
  if (await later.waitFor({ timeout: 4000 }).then(() => true, () => false)) await later.press("Enter");
  await page.getByTestId("world-map").waitFor(); // the map is up
}

const rows = []; // one result per screen and viewport
const browser = await chromium.launch(); // headless Chromium
for (const vp of VIEWPORTS) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); // phone-like
  const page = await context.newPage();
  await openMap(page, rows, vp);
  // Let the stations finish sliding in (jg-card-in: 620 ms, 80 ms later per station; six stations take about
  // 1 s), so the check sees where each one rests, not one passing over its neighbour on the way up.
  await page.waitForTimeout(1200);
  const blocked = [...(await blockedOn(page)), ...(await pillsCovered(page))]; // stations, the globe, the Jungle's signposts, and each shown chip's subject pill
  rows.push({ vp: vp.name, screen: "map", ...(await measure(page)), blocked: blocked.join(" ") || "-" }); // the home screen
  await page.getByTestId("globe-button").press("Enter"); // the World map
  await page.getByTestId("world-view").waitFor();
  await page.waitForTimeout(700); // the screen slides in
  rows.push({ vp: vp.name, screen: "world map", ...(await measure(page)), blocked: (await blockedOn(page)).join(" ") || "-" }); // the World map
  for (const land of ["reef", "waterfall"]) { // two land pages: four arrows each, waterfall with a corner arrow
    if (!(await page.getByTestId("world-view").count())) { await page.getByTestId("globe-button").press("Enter"); await page.getByTestId("world-view").waitFor(); } // back to the World map
    await page.getByTestId(`land-${land}`).press("Enter"); // open the land
    await page.getByTestId("land-view").waitFor();
    await page.waitForTimeout(900); // the trip and the slide-in finish
    rows.push({ vp: vp.name, screen: `land ${land}`, ...(await measure(page)), blocked: (await blockedOn(page)).join(" ") || "-" }); // the land's page
  }
  await openMap(page); // back to the Jungle map
  for (const region of REGIONS) { // first activity of each place, then with a hint showing
    await page.getByTestId(`region-${region}`).press("Enter"); // keyboard: a covered station is reported by the map check, not here
    // A place whose activities have not shipped yet opens on the empty-state screen instead of a board.
    await page.locator('[data-testid="board"], [data-testid="screen"][data-view="activity-empty"]').first().waitFor();
    await page.waitForTimeout(1200); // let the entrance animation settle (cards slide in)
    const empty = (await page.getByTestId("board").count()) === 0; // nothing to play here yet
    rows.push({ vp: vp.name, screen: empty ? `${region} (no activities yet)` : `${region}`, ...(await measure(page)) });
    const done = page.getByRole("button", { name: /done/i }).first(); // answer without doing anything: a miss
    if (await done.count()) {
      await done.press("Enter"); // keyboard: the measurement is the point even if it is off-screen
      await page.waitForTimeout(900); // the hint panel opens
      rows.push({ vp: vp.name, screen: `${region} + hint`, ...(await measure(page)) });
    }
    await openMap(page); // back to the map
  }
  // Newton's offer docked beside the board (after three first-try misses at Tower Cliffs): the screen still
  // fits, its buttons answer a tap, and every cell can still be tapped on the board, never on "← Map".
  await reachOffer(page);
  await tuckBubble(page); // the guide's ask may cover cells while it is read: one tap tucks it, as a child would
  rows.push({ vp: vp.name, screen: "place_valley + Newton's offer", ...(await measure(page)), blocked: (await offerBlocked(page)).join(" ") || "-" });
  await openMap(page); // back to the map
  // Newton's offer docked beside a number pad (Quick Facts at Seesaw River): every key, Back and Done answer a
  // tap, never the note's empty column or the guide's corner (fix-verify, 2026-11-05). Heavier and lighter is
  // known first, so Seesaw River stays on its on-ramp once Which Is Heavier? ships (Wave 1b).
  await seedHeavierKnown(page);
  await openMap(page); // reload, so the session reads the seed
  await reachFactOffer(page);
  await tuckBubble(page);
  rows.push({ vp: vp.name, screen: "balance_bay Quick Facts + Newton's offer", ...(await measure(page)), blocked: (await padBlocked(page)).join(" ") || "-" });
  await openMap(page); // back to the map
  // The number-sentence tier (a returning child): the sentence pad's 0, Clear, backspace and Done stay on screen
  // and answer a tap on every phone (fix-verify, 2026-11-05: they sat below a sideways phone's screen).
  await seedSentenceTier(page);
  await openMap(page);
  await page.getByTestId("region-balance_bay").press("Enter");
  await page.getByTestId("board").waitFor();
  await page.waitForTimeout(1200);
  if (!(await page.getByTestId("abstract-pad").count())) throw new Error("Seesaw River did not open on the number-sentence pad for the seeded child");
  await tuckBubble(page);
  await page.getByTestId("abstract-key-1").press("Enter"); // a digit, so Done is live and checked too
  rows.push({ vp: vp.name, screen: "balance_bay number sentence", ...(await measure(page)), blocked: (await padBlocked(page)).join(" ") || "-" });
  await openMap(page); // back to the map
  for (const [testid, label] of [["sandbox", "free play"], ["collection", "jungle friends"], ["journal", "my journal"], ["parent", "grown-ups"]]) { // other screens
    const opener = page.getByRole("button", { name: new RegExp(label, "i") }).first();
    if (!(await opener.count())) continue;
    await opener.press("Enter"); await page.waitForTimeout(1200); // open it and let the cards finish sliding in
    rows.push({ vp: vp.name, screen: label, ...(await measure(page)) });
    await openMap(page); // views are in-app state: reload to the map
  }
  await context.close();
}
await browser.close();
const bad = rows.filter((r) => r.overflowY > 0 || r.overflowX > 0 || r.clipped > 2 || r.done.startsWith("off") || (r.blocked && r.blocked !== "-")); // what fails
console.table(rows);
if (bad.length) { console.log("Failing screens:"); console.table(bad); } // the rows to fix, repeated at the end
console.log(`${bad.length} of ${rows.length} screens need scrolling or hide Done`);
process.exit(bad.length ? 1 : 0);
