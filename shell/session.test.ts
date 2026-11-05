import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB } from "idb";
import { createSession, demonstrable, leastRecentlyServed, MAX_WARM_UPS_IN_ROW, OFFER_AFTER_MISSES, type Session } from "./session";
import { CONTENT, SKILLS_WITH_ITEMS } from "../content/index";
import { mastersSkill } from "../content/kinds"; // which kinds can master a skill
import { REGIONS } from "../rewards/catalog";
import { getAllAttempts, getAllFacts, getOwnedRewards, openMathlingsDB, putAttempt, putMastery } from "../persistence/db"; // read saved rewards back
import { storyFor } from "../game/story"; // the ask the child sees and hears
import { ALL_KINDS, kindKey, type KindKey, rangeBand } from "../core/kind";
import type { Activity, SkillId } from "../core/types";
import { kindLadders, skillLadders, STRATEGY_EVIDENCE } from "../mastery/evidence";
import { bktParamsFor, KIND_HOLD_SUCCESSES } from "../mastery/kinds";
import { isMastered, rightAnswersToMaster } from "../mastery/bkt";
import { junglePlace, offerLine, offerPlaceFor, sessionLines } from "./sessionLines";
import { BANNED_CHILD_WORDS } from "../story/terms"; // the words a child never hears

/**
 * Answer every item a session serves: a demonstrated one is the guide's guided try (answered right, it
 * is no evidence either way); any other by `firstTry`. Stops early when `until` holds.
 */
async function play(s: Session, n: number, firstTry: (item: Activity, i: number) => boolean, until?: () => boolean): Promise<void> {
  for (let i = 0; i < n && !(until?.() ?? false); i += 1) {
    const item = s.current();
    if (!item) return;
    await s.submit(tryOf(item, s.presentation()?.demonstrate ? true : firstTry(item, i)));
  }
}

/**
 * A simulated learner's try on `item`: right or not and, on a kind with a strategy rule (Count On From the
 * Bigger, `mastery/evidence.ts` `STRATEGY_EVIDENCE`), the efficient start traced, as the player traces it.
 * Without it every count-on sum would be a slow start, never evidence for counting on, and its guide's
 * re-demonstration would fire every second item (F7's scratch landing found both). The same answer as
 * before on every other kind.
 */
function tryOf(item: Activity, correct: boolean): { correct: boolean; strategy?: string } {
  const efficient = STRATEGY_EVIDENCE[kindKey(item)]?.efficient[0];
  return efficient === undefined ? { correct } : { correct, strategy: efficient };
}

/** A seeded random stream (mulberry32), so a "random learner" answers the same way on every run. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const open: Session[] = [];
const track = (s: Session): Session => (open.push(s), s);

beforeEach(async () => {
  await deleteDB("mathlings");
});
afterEach(() => {
  // Close every connection opened during the test so the next deleteDB doesn't block.
  while (open.length) open.pop()!.close();
});

describe("session loop", () => {
  it("serves a playable item to a brand-new learner (cold start)", async () => {
    const s = track(await createSession());
    const first = s.current();
    expect(first).not.toBeNull();
    // Nothing is locked, but with nothing known yet the curriculum's first rung (counting) still comes first.
    expect(first?.skills).toContain("number_sense.count");
  });

  it("opens Banana Grove on a plain ten-frame for a brand-new learner (the item the e2e suite plays)", async () => {
    // e2e/helpers.ts startNumberMeadow: play, a11y, privacy, physics and visual all assume a fresh
    // profile's first Banana Grove item is an empty basket ten-frame whose ask names a number and whose
    // pieces are placed with Tab and Enter. Selection changes must keep this green.
    const meadow = track(await createSession(undefined, "number_meadow"));
    const first = meadow.current();
    expect(first?.type).toBe("ten_frame_build");
    expect(first?.id).toMatch(/^ten_frame_build:\d+$/); // the basket, not the monkey chains or another variant
    expect(first && "variant" in first ? first.variant : undefined).toBeUndefined();
    expect(storyFor(first!).ask).toMatch(/\d/); // askedCount() reads the number from the prompt
  });

  it("advances to a different item after a correct answer", async () => {
    const s = track(await createSession());
    const first = s.current();
    expect(first).not.toBeNull();
    await s.submit({ correct: true });
    const second = s.current();
    expect(second).not.toBeNull();
    expect(second?.id).not.toBe(first?.id);
  });

  it("awards (and persists) a Mathling once a skill is mastered", async () => {
    const s = track(await createSession());
    const earnedIds = new Set<string>();
    // Repeated correct answers drive the root counting skill past the mastery
    // threshold; the first skill mastered is number_sense.count -> "tally".
    for (let i = 0; i < 40; i += 1) {
      const fresh = await s.submit({ correct: true });
      for (const m of fresh) earnedIds.add(m.id);
      if (earnedIds.has("tally")) break;
    }
    expect(earnedIds.has("tally")).toBe(true);
    expect(s.owned().has("tally")).toBe(true);

    // The award persisted: a fresh session reads it back from the collection store.
    s.close();
    const s2 = track(await createSession());
    expect(s2.owned().has("tally")).toBe(true);
  });

  it("saves the rewards a mastered skill earns: its character and its sticker, once each", async () => {
    const s = track(await createSession()); // a new learner
    for (let i = 0; i < 40 && !s.owned().has("tally"); i += 1) await s.submit({ correct: true }); // master counting
    s.close(); // done playing
    const db = await openMathlingsDB(); // read the store directly
    const owned = await getOwnedRewards(db); // every reward saved
    db.close(); // tidy up
    const ids = owned.map((r) => r.id); // their ids
    expect(ids).toContain("tally"); // the Mathling, as an owned character
    expect(ids).toContain("sticker.skill.tally"); // the counting sticker
    expect(new Set(ids).size).toBe(ids.length); // nothing saved twice
  });

  // A region whose skills have no items yet (Jaguar Rocks and Hammock Hollow, opened with Wave 1a before
  // their families ship) has an empty pool: it serves nothing, and the shell shows its empty-state screen.
  const withItems = REGIONS.filter((r) => CONTENT.some((c) => c.skills.some((s) => r.skills.includes(s))));

  it("scopes the pool to a region when a regionId is given (a warm-up comes from the place's warm-up skills)", async () => {
    for (const region of withItems) {
      const s = track(await createSession(undefined, region.id));
      const item = s.current();
      expect(item, region.id).not.toBeNull();
      if (s.presentation()?.warmUp) {
        const warmUp = junglePlace(region.id)?.warmUp ?? [];
        expect(item!.skills.every((skill) => warmUp.includes(skill)), `${region.id} warms up with ${item!.id}`).toBe(true);
      } else {
        expect(item!.skills.some((skill) => region.skills.includes(skill)), `${region.id} serves ${item!.id}`).toBe(true);
      }
      s.close();
      await deleteDB("mathlings"); // the next region starts from a fresh profile too
    }
  });

  it("serves nothing, without throwing, in a region whose skills have no items yet", async () => {
    for (const region of REGIONS.filter((r) => !withItems.includes(r))) {
      const s = track(await createSession(undefined, region.id));
      expect(s.current(), region.id).toBeNull(); // an empty pool: never the whole CONTENT pool instead
      s.close();
      await deleteDB("mathlings");
    }
    expect(withItems.map((r) => r.id)).toEqual(expect.arrayContaining(["number_meadow", "fact_forest", "place_valley", "balance_bay"])); // the four first places always have items
  });

  it("never locks a region: every region with items serves one at a cold start and keeps serving over 60 answers", async () => {
    // Seesaw River's only skill (equality.relation) sits four prerequisites deep; it used to serve
    // nothing (null) until those were mastered. Mixed answers cover new learning, misses and stretch.
    for (const region of withItems) {
      const s = track(await createSession(undefined, region.id));
      expect(s.current(), `${region.id} at a cold start`).not.toBeNull();
      for (let i = 0; i < 60; i += 1) {
        await s.submit({ correct: i % 5 !== 4 });
        expect(s.current(), `${region.id} after ${i + 1} answers`).not.toBeNull();
      }
      s.close();
      await deleteDB("mathlings");
    }
  });

  it("the last resort replays the item served longest ago, never-served items first", () => {
    const [a, b, c] = CONTENT;
    expect(leastRecentlyServed([], new Map())).toBeNull(); // only an empty pool serves nothing
    expect(leastRecentlyServed([a, b, c], new Map([[a.id, 2], [b.id, 0], [c.id, 1]]))?.id).toBe(b.id);
    expect(leastRecentlyServed([a, b, c], new Map([[a.id, 2], [c.id, 1]]))?.id).toBe(b.id); // b never served
    expect(leastRecentlyServed([a, b], new Map())).toBe(a); // ties go to pool order
  });

  it("resurfaces mastered skills for spaced review after time passes (no dead-end)", async () => {
    const DAY = 86_400_000;
    const T0 = 1_000_000_000_000;
    let clock = T0;
    const now = () => clock;

    // Master the whole Number Meadow region (count → cardinality → compare): every skill that has items.
    const s1 = track(await createSession(undefined, "number_meadow", now));
    const skills = REGIONS.find((r) => r.id === "number_meadow")!.skills.filter((sk) => CONTENT.some((c) => c.skills.includes(sk)));
    expect(skills).toEqual(expect.arrayContaining(["number_sense.count", "number_sense.cardinality", "number_sense.compare"]));
    const allMastered = () => skills.every((sk) => isMastered(s1.mastery()[sk] ?? { pKnown: 0 }));
    await play(s1, 150, () => true, allMastered);
    for (const skill of skills) expect(s1.mastery()[skill].pKnown).toBeGreaterThanOrEqual(0.95);
    // Nothing is due right now, but the finished region still serves stretch practice
    // from its mastered skills instead of a dead end.
    expect(s1.current()).not.toBeNull();
    s1.close();

    // Come back two months later. Retention has decayed below the review bar, so
    // a fresh session must resurface review instead of dead-ending forever.
    clock = T0 + 60 * DAY;
    const s2 = track(await createSession(undefined, "number_meadow", now));
    expect(s2.current()).not.toBeNull();
  });

  it("raises mastery on the answered skill and persists across reload", async () => {
    const s1 = track(await createSession());
    // The first item of each new kind is the guide's demonstration, which is no evidence: get past it.
    while (s1.presentation()?.demonstrate) await s1.submit({ correct: true });
    const skill = s1.current()!.skills[0];
    const before = s1.mastery()[skill]?.pKnown ?? 0;
    await s1.submit({ correct: true });
    const after = s1.mastery()[skill].pKnown;
    expect(after).toBeGreaterThan(before);
    s1.close();

    // A fresh session reads the persisted mastery back.
    const s2 = track(await createSession());
    expect(s2.mastery()[skill].pKnown).toBeCloseTo(after, 10);
  });

  it("does not master a skill from three right answers on one easy item; it climbs the skill first", async () => {
    const s1 = track(await createSession(undefined, "number_meadow"));
    const seen: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      seen.push(s1.current()!.id);
      await s1.submit({ correct: true });
    }
    expect(new Set(seen).size).toBe(3);
    expect(s1.mastery()["number_sense.count"].pKnown).toBeLessThan(0.95);
  });

  it("predicts mastery with the same rule it records", async () => {
    const s1 = track(await createSession(undefined, "number_meadow"));
    for (let i = 0; i < 30 && s1.current(); i += 1) {
      const predicted = s1.wouldMaster(true);
      const before = new Set(Object.keys(s1.mastery()).filter((k) => s1.mastery()[k as never].pKnown >= 0.95));
      await s1.submit({ correct: true });
      const after = Object.keys(s1.mastery()).filter((k) => s1.mastery()[k as never].pKnown >= 0.95 && !before.has(k));
      expect(predicted).toBe(after.length > 0);
    }
  });
});

const LADDERS = kindLadders(skillLadders(CONTENT), CONTENT);
const regionSkills = (id: string) => REGIONS.find((r) => r.id === id)!.skills;

/**
 * Wave 1b's two skills that become ready roots at Lily Pond and Seesaw River while their prerequisites have
 * no items (contract wave-1b.md §2.3 item 3): doubles (its count_on prerequisite dropped by `playableGraph`
 * until count_on items land) and heavier and lighter (a root). The on-ramp and offer tests below seed them
 * known, so a package that lands either kind's items alone leaves those tests about what they test.
 */
const WAVE_1B_ROOTS_KNOWN: Record<SkillId, number> = { "fluency.doubles_near": 0.97, "measurement.attributes": 0.97 };

/** Seed P(known) for some skills before the session opens (as a placement or earlier play would). */
async function seed(pKnown: Record<SkillId, number>): Promise<void> {
  const db = await openMathlingsDB();
  for (const [skill, p] of Object.entries(pKnown)) await putMastery(db, skill, { pKnown: p }, 0);
  db.close();
}

describe("the on-ramp of an area whose skills are not ready", () => {
  it("Banana Grove (the root area) is never on the on-ramp: full ladder, authored tier, hints from the nudge", async () => {
    const s = track(await createSession(undefined, "number_meadow"));
    expect(s.presentation()).toMatchObject({ servedFrom: "learn", onRamp: false, warmUp: false, hintStart: "nudge", host: null, offer: null });
    expect(s.presentation()?.cpa).toBeUndefined();
  });

  it("Tower Cliffs on a cold start opens on a warm-up of counting how many, on its own board, concrete with the strategy hint", async () => {
    const s = track(await createSession(undefined, "place_valley"));
    const p = s.presentation()!;
    expect(p).toMatchObject({ servedFrom: "warm-up", onRamp: true, warmUp: true, cpa: "concrete", hintStart: "strategy", host: "place_valley" });
    expect(s.current()!.skills).toEqual(["number_sense.cardinality"]); // Tower Cliffs' warm-up skill
  });

  it("serves the area's own skills at the lowest rung of their kind ladders, never more than two warm-ups in a row", async () => {
    const s = track(await createSession(undefined, "place_valley"));
    const own = new Set(regionSkills("place_valley"));
    let run = 0;
    let firstOwn: Activity | null = null;
    for (let i = 0; i < 24; i += 1) {
      const item = s.current()!;
      const p = s.presentation()!;
      run = p.warmUp ? run + 1 : 0;
      expect(run, `warm-ups in a row at item ${i}`).toBeLessThanOrEqual(MAX_WARM_UPS_IN_ROW);
      if (!p.warmUp && item.skills.some((sk) => own.has(sk))) {
        firstOwn ??= item;
        expect(p).toMatchObject({ onRamp: true, cpa: "concrete", hintStart: "strategy", host: null }); // still on the on-ramp
      }
      await s.submit({ correct: false }); // a child who keeps trying: the area stays unready
    }
    expect(firstOwn, "the area's own items are served between the warm-ups").not.toBeNull();
    const ladder = LADDERS.get(firstOwn!.skills[0])!.get(kindKey(firstOwn!))!;
    expect(firstOwn!.id).toBe(ladder.ids[0]); // the lowest rung
  });

  it("Lily Pond and Seesaw River warm up with their own warm-up skills, drawn on their own boards", async () => {
    for (const region of ["fact_forest", "balance_bay"]) {
      // Wave 1b's ready roots known (contract §2.3 item 3): once doubles or heavier-and-lighter items land, a
      // ready skill of the area would take the place off its on-ramp, which is what this test is about.
      await seed(WAVE_1B_ROOTS_KNOWN);
      const s = track(await createSession(undefined, region));
      const warmUp = junglePlace(region)!.warmUp;
      let seen = 0;
      for (let i = 0; i < 9; i += 1) {
        const p = s.presentation()!;
        if (p.warmUp) {
          seen += 1;
          expect(s.current()!.skills.every((sk) => warmUp.includes(sk)), `${region}: ${s.current()!.id}`).toBe(true);
          expect(p.host).toBe(region);
        }
        await s.submit({ correct: false });
      }
      expect(seen, region).toBeGreaterThan(0);
      s.close();
      await deleteDB("mathlings");
    }
  });

  it("an area whose skills are ready has no on-ramp: counting how many known well, Tower Cliffs plays as usual", async () => {
    await seed({ "number_sense.count": 0.95, "number_sense.cardinality": 0.9 });
    const s = track(await createSession(undefined, "place_valley"));
    expect(s.presentation()).toMatchObject({ onRamp: false, warmUp: false, hintStart: "nudge", host: null });
    expect(regionSkills("place_valley")).toContain(s.current()!.skills[0]);
  });

  it("a skill whose prerequisites the child knows is ready, and so is a skill the child already shows", async () => {
    // make ten waits on counting how many and on number bonds, which Under the Leaf and Coconut Spill
    // train at Hammock Hollow: with counting how many known but number bonds not, Lily Pond is on its
    // on-ramp. (A prerequisite nothing trains is ignored: mastery/select.test.ts, playableGraph.)
    // Every session also knows Wave 1b's doubles and heavier and lighter (contract §2.3 item 3), so a
    // doubles item, once it lands, is never the ready skill that ends the on-ramp before count_on does.
    await seed({ ...WAVE_1B_ROOTS_KNOWN, "number_sense.count": 0.97, "number_sense.cardinality": 0.97 });
    const r = track(await createSession(undefined, "fact_forest"));
    expect(r.presentation()).toMatchObject({ onRamp: true, hintStart: "strategy" });
    r.close();
    await deleteDB("mathlings");
    // With number bonds known as well, Lily Pond is ready (and plays at the tier the mastery nudge picks,
    // not the floor).
    await seed({ ...WAVE_1B_ROOTS_KNOWN, "number_sense.count": 0.97, "number_sense.cardinality": 0.97, "operations.number_bonds_10": 0.97 });
    const s = track(await createSession(undefined, "fact_forest"));
    expect(s.presentation()).toMatchObject({ onRamp: false, warmUp: false, hintStart: "nudge" });
    expect(s.presentation()?.cpa).toBeUndefined();
    s.close();
    await deleteDB("mathlings");
    // Its own P(known): make ten at 0.75 is shown, whatever its prerequisites read.
    await seed({ ...WAVE_1B_ROOTS_KNOWN, "fluency.make_ten": 0.75 });
    const t = track(await createSession(undefined, "fact_forest"));
    expect(t.presentation()).toMatchObject({ onRamp: false, warmUp: false });
  });

  it("a child who gets the warm-ups right leaves the on-ramp: the area becomes ready", async () => {
    const s = track(await createSession(undefined, "place_valley"));
    let left = -1;
    for (let i = 0; i < 60 && left < 0; i += 1) {
      if (!s.presentation()!.onRamp && regionSkills("place_valley").includes(s.current()!.skills[0])) left = i;
      else await s.submit({ correct: true });
    }
    expect(left, "the on-ramp ends").toBeGreaterThan(0);
  });

  it("warm-ups climb their own ladder one rung at a time and stay on the kinds already played", async () => {
    // Seeded learners right 40% and 60% of the time, 60 items, in every region that serves warm-ups. A
    // warm-up never skips a rung of its kind's ladder that has not been tried yet (it climbs one rung per
    // item, never by the skill's height), apart from a kind's demonstration rung on its first visit; and it
    // never opens a kind the child has not played while a played kind of the warm-up skills still has an
    // item to give.
    const ladders = kindLadders(skillLadders(CONTENT), CONTENT, demonstrable);
    let warmUps = 0;
    for (const region of REGIONS) {
      const warmSkills = new Set(junglePlace(region.id)?.warmUp ?? []);
      if (warmSkills.size === 0 || !CONTENT.some((c) => c.skills.some((sk) => region.skills.includes(sk)))) continue; // nothing to play there
      const warmPool = CONTENT.filter((c) => c.skills.length > 0 && c.skills.every((sk) => warmSkills.has(sk)));
      for (const rate of [0.4, 0.6]) {
        await deleteDB("mathlings");
        let clock = 1_000_000_000_000;
        const s = track(await createSession(undefined, region.id, () => clock));
        const answer = seeded(Math.round(rate * 100));
        const tried = new Set<string>();
        const played = new Set<KindKey>();
        const recent: string[] = [];
        for (let i = 0; i < 60; i += 1) {
          const item = s.current()!;
          const p = s.presentation()!;
          if (p.warmUp) {
            warmUps += 1;
            for (const sk of item.skills) {
              const ladder = ladders.get(sk)!.get(kindKey(item))!;
              const at = ladder.at.get(item.id)!;
              const below = ladder.ids.slice(0, at).filter((id) => !tried.has(id));
              if (p.demonstrate) expect(at, `${region.id} ${item.id}: the demonstration rung`).toBe(ladder.demo);
              else expect(below, `${region.id} ${rate}: ${item.id} skipped untried rungs`).toEqual([]);
            }
            if (p.demonstrate) {
              const mastered = (c: Activity) => c.skills.every((sk) => isMastered(s.mastery()[sk] ?? { pKnown: 0 }));
              const familiar = warmPool.filter((c) => played.has(kindKey(c)) && !recent.includes(c.id) && !mastered(c));
              expect(familiar.map((c) => c.id), `${region.id}: ${item.id} opened a new kind`).toEqual([]);
            }
          }
          const right = p.demonstrate ? true : answer() < rate;
          await s.submit({ correct: right });
          tried.add(item.id);
          played.add(kindKey(item));
          recent.push(item.id);
          if (recent.length > 3) recent.shift();
          clock += 1000;
        }
        s.close();
      }
    }
    expect(warmUps, "the learners met warm-ups").toBeGreaterThan(10);
  }, 60_000);

  it("a child who knows a few small facts warms up at Seesaw River on the next small fact, never a new mechanic", async () => {
    // The facts to 20 known a little, two of the smallest facts answered right, and a child who keeps
    // missing (so the area stays on its on-ramp): the warm-ups go on from there (sums to 5), not up to the
    // facts the skill's height would reach, and never to Leap Frog.
    // Heavier and lighter known (contract §2.3 item 3): once its items land it is a ready root here.
    await seed({ "fluency.add_within_20": 0.3, "measurement.attributes": 0.97 });
    const db = await openMathlingsDB();
    for (const [n, id] of ["fact:1+1", "fact:1+2"].entries()) {
      await putAttempt(db, { activityId: id, skills: ["fluency.add_within_20"], correct: true, predicted: 0.5, ts: 1000 + n });
    }
    db.close();
    const s = track(await createSession(undefined, "balance_bay"));
    expect(s.presentation()).toMatchObject({ warmUp: true, demonstrate: false });
    expect(s.current()!.id).toBe("fact:2+1"); // the first small fact not yet answered right
    let warmUps = 0;
    for (let i = 0; i < 16; i += 1) {
      const item = s.current()!;
      const p = s.presentation()!;
      if (p.warmUp) {
        warmUps += 1;
        expect(item.type, item.id).toBe("fact_recall");
        expect(p.demonstrate, item.id).toBe(false);
        expect(rangeBand(item), item.id).toBe(5);
      }
      await s.submit({ correct: p.demonstrate });
    }
    expect(warmUps).toBeGreaterThan(5);
  });
});

describe("Newton's offer after three first-try misses in a row", () => {
  it("offers the warm-up's place after three misses; playing on turns it down, so the next waits for six; the line is listed", async () => {
    const s = track(await createSession(undefined, "place_valley"));
    const offers: { at: number; placeId: string; line: string; speaker: string }[] = [];
    let misses = 0; // first-try misses before the item on screen (demonstrations are no try)
    for (let i = 0; i < 40; i += 1) {
      const p = s.presentation()!;
      if (p.offer) {
        offers.push({ at: misses, ...p.offer });
        expect(p.demonstrate, "never over a demonstration").toBe(false);
      }
      if (!p.demonstrate) misses += 1;
      await s.submit({ correct: false }); // answering the item an offer came with: the child stayed
    }
    expect(offers.length).toBeGreaterThanOrEqual(3);
    expect(offers[0]).toMatchObject({ placeId: "number_meadow", line: "Want to try Banana Grove for a bit?", speaker: "newton" });
    expect(offers[0].at).toBe(OFFER_AFTER_MISSES);
    expect(offers[1].at - offers[0].at, "six more misses after the first was turned down").toBe(2 * OFFER_AFTER_MISSES);
    expect(offers[2].at - offers[1].at, "twelve more after the second").toBe(4 * OFFER_AFTER_MISSES);
    expect(sessionLines()).toContainEqual({ text: "Want to try Banana Grove for a bit?", speaker: "newton" });
  });

  it("Keep playing (declineOffer) turns the offer down once: three more misses bring none, six do", async () => {
    const s = track(await createSession(undefined, "place_valley"));
    s.declineOffer(); // no offer on screen: nothing to turn down, the first offer still waits for three
    let misses = 0;
    for (let i = 0; i < 20 && !s.presentation()!.offer; i += 1) {
      if (!s.presentation()!.demonstrate) misses += 1;
      await s.submit({ correct: false });
    }
    expect(s.presentation()!.offer, "the first offer").not.toBeNull();
    expect(misses).toBe(OFFER_AFTER_MISSES);
    s.declineOffer();
    s.declineOffer(); // pressed twice, or pressed and then the item answered: still one turn-down
    const after: boolean[] = []; // whether an offer is on screen after each further miss
    let since = 0;
    for (let i = 0; i < 30 && since < 2 * OFFER_AFTER_MISSES; i += 1) {
      const demo = s.presentation()!.demonstrate;
      await s.submit({ correct: false });
      if (!demo) {
        since += 1;
        after.push(s.presentation()!.offer !== null);
      }
    }
    expect(after.slice(0, OFFER_AFTER_MISSES), "three more misses: no offer").toEqual([false, false, false]);
    // By the sixth miss the next offer is made (shown with the next item that is not a demonstration).
    let shown = after[after.length - 1];
    for (let i = 0; i < 3 && !shown; i += 1) {
      await s.submit({ correct: true }); // a demonstration in the way: the guided try is no miss
      shown = s.presentation()!.offer !== null;
    }
    expect(after.slice(0, 2 * OFFER_AFTER_MISSES - 1).some(Boolean), "nothing before the sixth").toBe(false);
    expect(shown, "the sixth miss brings the next offer").toBe(true);
  });

  it("a first-try success resets the count, and Banana Grove (no warm-up place) never offers", async () => {
    const s = track(await createSession(undefined, "place_valley"));
    for (let i = 0; i < 12; i += 1) {
      expect(s.presentation()!.offer).toBeNull();
      const demo = s.presentation()!.demonstrate;
      await s.submit({ correct: demo ? true : i % 3 === 2 }); // two misses, then a success, again and again
    }
    s.close();
    await deleteDB("mathlings");
    const grove = track(await createSession(undefined, "number_meadow"));
    for (let i = 0; i < 15; i += 1) {
      expect(grove.presentation()!.offer).toBeNull();
      await grove.submit({ correct: false });
    }
  });

  it("an area that is ready makes no offer, however many misses", async () => {
    await seed({ "number_sense.count": 0.95, "number_sense.cardinality": 0.95 });
    const s = track(await createSession(undefined, "place_valley"));
    for (let i = 0; i < 12; i += 1) {
      expect(s.presentation()!.offer).toBeNull();
      await s.submit({ correct: false });
    }
  });

  it("offers a place where the child has something ready to learn, down the chain of warm-up places", () => {
    // A fresh learner: Seesaw River's warm-up home is Lily Pond, which is not ready either, so the offer
    // walks on to Banana Grove (counting is a root skill, always ready). Every map here also knows Wave 1b's
    // doubles and heavier and lighter (contract §2.3 item 3), so Lily Pond is never ready on doubles alone.
    const roots = Object.fromEntries(Object.entries(WAVE_1B_ROOTS_KNOWN).map(([sk, p]) => [sk, { pKnown: p }]));
    expect(offerPlaceFor("balance_bay", roots)).toEqual({ placeId: "number_meadow", placeName: "Banana Grove" });
    expect(offerPlaceFor("fact_forest", roots)).toEqual({ placeId: "number_meadow", placeName: "Banana Grove" });
    // Counting how many known: Lily Pond's make ten still waits on number bonds, so the offer walks on to
    // Hammock Hollow (Lily Pond's warm-up home for number bonds), where adding and taking away is ready.
    const known = { ...roots, "number_sense.count": { pKnown: 0.97 }, "number_sense.cardinality": { pKnown: 0.97 } };
    expect(offerPlaceFor("balance_bay", known)).toEqual({ placeId: "hammock_hollow", placeName: "Hammock Hollow" });
    // Number bonds known too: Lily Pond's make ten is ready, so Seesaw River offers Lily Pond.
    const bonds = { ...known, "operations.number_bonds_10": { pKnown: 0.97 } };
    expect(offerPlaceFor("balance_bay", bonds)).toEqual({ placeId: "fact_forest", placeName: "Lily Pond" });
    // A prerequisite nothing trains is ignored: with no number-bond items, counting how many is enough.
    const noBonds = new Set([...SKILLS_WITH_ITEMS].filter((sk) => sk !== "operations.number_bonds_10"));
    expect(offerPlaceFor("balance_bay", known, noBonds)).toEqual({ placeId: "fact_forest", placeName: "Lily Pond" });
    expect(offerPlaceFor("number_meadow", {})).toBeNull(); // the root area has no warm-up place
    // Whatever the mastery, the place named is one whose line is listed for narration.
    const listed = new Set(sessionLines().map((l) => l.text));
    const states: Record<SkillId, { pKnown: number }>[] = [{}, roots, known, bonds, { ...roots, "number_sense.count": { pKnown: 0.97 } }];
    for (const region of REGIONS) {
      for (const m of states) {
        const place = offerPlaceFor(region.id, m);
        if (place) expect(listed.has(offerLine(place.placeName)), `${region.id}: ${place.placeName}`).toBe(true);
      }
    }
  });

  it("every line the session says is short and uses none of the banned words", () => {
    for (const { text } of sessionLines()) {
      for (const sentence of text.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(14);
      for (const w of BANNED_CHILD_WORDS) expect(text.toLowerCase(), text).not.toMatch(new RegExp(`\\b${w}\\b`));
    }
  });

  it("lists one offer line per place an offer can name, and only places with something to play", () => {
    const lines = sessionLines();
    const names = REGIONS.filter((r) => r.skills.some((sk) => CONTENT.some((c) => c.skills.includes(sk)))).map((r) => r.name);
    for (const line of lines) {
      expect(line.speaker).toBe("newton");
      const name = /^Want to try (.+) for a bit\?$/.exec(line.text)?.[1];
      expect(name && names.includes(name), line.text).toBe(true);
    }
    expect(lines.map((l) => l.text)).toEqual(expect.arrayContaining(["Want to try Banana Grove for a bit?", "Want to try Lily Pond for a bit?"]));
    expect(sessionLines(new Set())).toEqual([]); // nothing to play: nothing to offer
  });

  it("names a warm-up skill's home only once that skill has items: quick looks at Hammock Hollow (Wave 1b E7)", () => {
    // Both playable sets are written from today's, with quick looks left out and put in, so Jaguar Spots landing on
    // a package branch changes neither.
    const offerTexts = (playable: ReadonlySet<SkillId>) => sessionLines(playable).map((l) => l.text);
    const jaguar = "Want to try Jaguar Rocks for a bit?";
    const noSpots = new Set<SkillId>([...SKILLS_WITH_ITEMS].filter((sk) => sk !== "number_sense.subitize")); // before Jaguar Spots ships
    const withSpots = new Set<SkillId>([...noSpots, "number_sense.subitize"]); // once it ships
    expect(offerTexts(noSpots)).not.toContain(jaguar); // no quick-looks items: nothing to warm up with there
    expect(offerTexts(withSpots)).toContain(jaguar);
    expect(SKILLS_WITH_ITEMS.has("number_sense.subitize") ? withSpots : noSpots).toEqual(SKILLS_WITH_ITEMS); // today's set is one of the two
    // A child who knows all of Banana Grove: Hammock Hollow offers Banana Grove while quick looks has no items, and
    // Jaguar Rocks once they play.
    const grove = Object.fromEntries(REGIONS[0].skills.map((sk) => [sk, { pKnown: 0.97 }]));
    expect(offerPlaceFor("hammock_hollow", grove, noSpots)).toEqual({ placeId: "number_meadow", placeName: "Banana Grove" });
    expect(offerPlaceFor("hammock_hollow", grove, withSpots)).toEqual({ placeId: "jaguar_rocks", placeName: "Jaguar Rocks" });
  });
});

describe("demonstrations make a real example", () => {
  it("a cold Banana Grove session demonstrates two bananas, never a single one", async () => {
    const s = track(await createSession(undefined, "number_meadow"));
    expect(s.presentation()!.demonstrate).toBe(true);
    expect(s.current()!.id).not.toBe("ten_frame_build:1");
    expect(s.current()!.id).toBe("ten_frame_build:2");
  });

  it("every kind's demonstration rung is its easiest item with a choice or an answer of 2 or more", () => {
    expect(demonstrable(CONTENT.find((c) => c.id === "ten_frame_build:1")!)).toBe(false);
    expect(demonstrable(CONTENT.find((c) => c.id === "ten_frame_build:2")!)).toBe(true);
    expect(demonstrable(CONTENT.find((c) => c.type === "compare_quantity")!)).toBe(true); // a choice, not a count
    for (const [skill, perKind] of kindLadders(skillLadders(CONTENT), CONTENT, demonstrable)) {
      for (const [kind, ladder] of perKind) {
        const item = CONTENT.find((c) => c.id === ladder.ids[ladder.demo])!;
        expect(demonstrable(item), `${skill} ${kind}: ${item.id}`).toBe(true);
        for (const id of ladder.ids.slice(0, ladder.demo)) expect(demonstrable(CONTENT.find((c) => c.id === id)!), id).toBe(false);
      }
    }
  });

  it("a match is demonstrable by its target card's count, not the matching card's place; a judge's verdict always is", () => {
    const base = { skills: ["number_sense.subitize"], cpa: "concrete" as const, promptAudio: "p" };
    const options = [{ count: 3, form: "row" as const, seed: 1 }, { count: 4, form: "frame" as const, seed: 2 }, { count: 2, form: "dice" as const, seed: 3 }];
    const spots = (a: number, first: number): Activity => ({
      ...base, id: `compare_quantity:spots-${a}`, type: "compare_quantity", variant: "spots", a, b: 4, targetForm: "scatter", scatterSeed: 7,
      options: [{ count: first, form: "fingers", seed: 4 }, ...options],
    });
    expect(demonstrable(spots(5, 5))).toBe(true); // the key is card 0, yet five spots make a real example
    expect(demonstrable(spots(1, 1))).toBe(false); // one spot is "one, two, all the way to 1" again
    const judge: Activity = { ...base, skills: ["equality.relation"], id: "balance_equation:true_false-1", type: "balance_equation", variant: "true_false", left: 1, right: 1, missing: "right" };
    expect(demonstrable(judge)).toBe(true);
  });
});

describe("kinds: the first item of a new kind is demonstrated, and a skill holds its kind for two successes", () => {
  it("demonstrates the first item of a kind never played, logs it as guided and leaves the evidence as it was", async () => {
    const s = track(await createSession(undefined, "number_meadow"));
    const first = s.current()!;
    expect(s.presentation()!.demonstrate).toBe(true);
    expect(s.wouldMaster(true)).toBe(false);
    await s.submit({ correct: true });
    for (const skill of first.skills) expect(s.mastery()[skill], skill).toBeUndefined(); // no BKT update at all
    expect(s.current()!.id).not.toBe(first.id);
    // The next item of the same kind is not demonstrated again.
    const same = s.current()!;
    expect(kindKey(same)).toBe(kindKey(first));
    expect(s.presentation()!.demonstrate).toBe(false);
    s.close();
    const db = await openMathlingsDB();
    const log = await getAllAttempts(db);
    db.close();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ activityId: first.id, guided: true, correct: true });
  });

  it("an answer given before the demonstration opened is an ordinary attempt, and its kind counts as played", async () => {
    const s = track(await createSession(undefined, "number_meadow"));
    const first = s.current()!;
    expect(s.presentation()!.demonstrate).toBe(true);
    expect(s.wouldMaster(true, false)).toBe(false); // one right answer masters nothing, but it is weighed as evidence
    await s.submit({ correct: true, guided: false }); // the child answered before Newton showed it
    for (const skill of first.skills) expect(s.mastery()[skill]?.pKnown, skill).toBeGreaterThan(0.2); // BKT moved
    expect(s.presentation()!.demonstrate).toBe(false); // the kind was played: not demonstrated again
    s.close();
    const db = await openMathlingsDB();
    const log = await getAllAttempts(db);
    db.close();
    expect(log).toHaveLength(1);
    expect(log[0].guided).toBeUndefined();
  });

  it("ignores a guided report on an item the session did not ask to demonstrate", async () => {
    const s = track(await createSession(undefined, "number_meadow"));
    await s.submit({ correct: true }); // the demonstration
    const second = s.current()!;
    expect(s.presentation()!.demonstrate).toBe(false);
    await s.submit({ correct: true, guided: true });
    expect(s.mastery()[second.skills[0]]?.pKnown).toBeGreaterThan(0.2); // counted as evidence all the same
  });

  it("remembers the kinds played across sessions: a later session demonstrates only kinds still new", async () => {
    const s1 = track(await createSession(undefined, "number_meadow"));
    const kind = kindKey(s1.current()!);
    await s1.submit({ correct: true });
    s1.close();
    const s2 = track(await createSession(undefined, "number_meadow"));
    expect(kindKey(s2.current()!)).toBe(kind);
    expect(s2.presentation()!.demonstrate).toBe(false);
  });

  it("a guided try is skipped by the solved sets and Elo too: the same item comes back as unsolved", async () => {
    const s1 = track(await createSession(undefined, "number_meadow"));
    const demo = s1.current()!;
    await s1.submit({ correct: true });
    s1.close();
    // With nothing solved and Elo untouched, a fresh session's ladder starts on its bottom rung: a solved
    // demonstration would have lifted the skill a third of the way up its ladder instead.
    const ladder = kindLadders(skillLadders(CONTENT), CONTENT, demonstrable).get(demo.skills[0])!.get(kindKey(demo))!;
    expect(ladder.at.get(demo.id)).toBe(ladder.demo);
    const s2 = track(await createSession(undefined, "number_meadow"));
    expect(s2.current()!.id).toBe(ladder.ids[0]);
    expect(s2.presentation()!.demonstrate).toBe(false);
  });

  it("holds counting on the ten-frame until two first-try successes, then moves to another kind of counting", async () => {
    const s = track(await createSession(undefined, "number_meadow"));
    const served: { id: string; kind: KindKey; demo: boolean }[] = [];
    for (let i = 0; i < 12; i += 1) {
      const item = s.current()!;
      if (item.skills[0] === "number_sense.count") served.push({ id: item.id, kind: kindKey(item), demo: s.presentation()!.demonstrate });
      await s.submit({ correct: true });
    }
    // The ten-frame: its demonstration, then two first-try successes; only then another kind.
    expect(served.slice(0, 3).map((x) => x.kind)).toEqual(["ten_frame_build:default", "ten_frame_build:default", "ten_frame_build:default"]);
    expect(served.slice(0, 3).map((x) => x.demo)).toEqual([true, false, false]);
    const next = served.find((x) => x.kind !== "ten_frame_build:default");
    expect(next?.demo, "a new kind opens with its demonstration").toBe(true);
  });

  it("keeps each fact's review slot under the fact itself, the key a Five-Finger Fact shares", async () => {
    await seed({ "fluency.make_ten": 0.95, "number_sense.cardinality": 0.95, "operations.number_bonds_10": 0.95 });
    const s = track(await createSession(undefined, "fact_forest"));
    await play(s, 40, () => true, () => false);
    s.close();
    const db = await openMathlingsDB();
    const facts = await getAllFacts(db);
    db.close();
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) expect(f.factId).toMatch(/^fact:\d+[+-]\d+$/);
  });
});

/** Every item served to an always-right learner in one area, with how it was served, until `n` items. */
async function trace(regionId: string, n: number, seeds: Record<SkillId, number> = {}): Promise<{ item: Activity; from: string; demo: boolean; mastered: SkillId[] }[]> {
  await seed(seeds);
  const s = track(await createSession(undefined, regionId, () => 1_000_000_000_000));
  const out: { item: Activity; from: string; demo: boolean; mastered: SkillId[] }[] = [];
  for (let i = 0; i < n; i += 1) {
    const item = s.current()!;
    const p = s.presentation()!;
    await s.submit({ correct: true });
    const mastered = Object.entries(s.mastery()).filter(([, st]) => isMastered(st)).map(([sk]) => sk);
    out.push({ item, from: p.servedFrom, demo: p.demonstrate, mastered });
  }
  return out;
}

describe("evidence a skill needs (wave review, 2026-11-04)", () => {
  it("rotates counting how many off Fill the Basket to Firefly Count, its main kind, before Barrel of Monkeys", async () => {
    const served = await trace("number_meadow", 30);
    const cardinality = served.filter((x) => x.from === "learn" && x.item.skills[0] === "number_sense.cardinality").map((x) => kindKey(x.item));
    const firstOther = cardinality.find((k) => k !== "ten_frame_build:default");
    expect(firstOther).toBe("ten_frame_build:scatter");
  });

  it("never masters number order at Jaguar Rocks: counting back is not counting forward or by tens", async () => {
    const served = await trace("jaguar_rocks", 40);
    expect(served.at(-1)!.mastered).not.toContain("number_sense.count_sequence");
    // and no count back of two or three trains one more and one less
    for (const x of served) if (x.item.variant === "count_back") expect(x.item.skills.includes("number_sense.one_more_less"), x.item.id).toBe(x.item.type === "number_line_jump" && x.item.step === -1);
  });

  it("never masters comparing two groups on bare numerals alone: Jaguar Rocks leaves it to Banana Grove", async () => {
    const served = await trace("jaguar_rocks", 40);
    expect(served.at(-1)!.mastered).toContain("number_sense.compare_numerals");
    expect(served.at(-1)!.mastered).not.toContain("number_sense.compare");
  });

  it("masters make ten at Lily Pond only through Make Ten itself, never through a spill", async () => {
    const served = await trace("fact_forest", 40);
    const when = served.findIndex((x) => x.mastered.includes("fluency.make_ten"));
    expect(when).toBeGreaterThan(-1);
    const makeTen = served.slice(0, when + 1).filter((x) => x.item.skills.includes("fluency.make_ten"));
    expect(makeTen.some((x) => x.item.variant === undefined && !x.demo)).toBe(true);
    for (const x of served) if (x.item.variant === "spill") expect(x.item.skills, x.item.id).toEqual(["operations.number_bonds_10"]);
  });

  it("demonstrates a kind first met in review or stretch on its demonstration rung, never on an answer of 1", async () => {
    // A save from before Wave 1a: Seesaw River's skills known, so Swap Sides and Mystery Stone first come as stretch.
    const served = await trace("balance_bay", 30, { "equality.relation": 0.97, "equality.unknown_position": 0.97 });
    const demos = served.filter((x) => x.demo);
    expect(demos.length).toBeGreaterThan(0);
    for (const x of demos) expect(demonstrable(x.item), `${x.item.id} (${x.from})`).toBe(true);
    // every kind played was demonstrated first
    const first = new Map<KindKey, boolean>();
    for (const x of served) if (!first.has(kindKey(x.item))) first.set(kindKey(x.item), x.demo);
    expect([...first].filter(([, demo]) => !demo).map(([k]) => k)).toEqual([]);
  });
});

/**
 * The own-skill rule (INT-1, `2e3d845`): in an area, new learning trains one of the area's own skills
 * still to master, so an item that only adds a skill homed elsewhere cannot hold the area. The case it
 * fixed is an area whose own skill is already known, pinned here with a seeded save.
 */
describe("new learning trains the area's own skills first", () => {
  it("Jaguar Rocks with one more and one less known serves no Coconut Countdown as new learning while numerals are to learn", async () => {
    const served = await trace("jaguar_rocks", 25, { "number_sense.one_more_less": 0.97 });
    for (const x of served) {
      if (x.mastered.includes("number_sense.compare_numerals")) break;
      if (x.from === "learn") expect(x.item.type === "number_line_jump" && x.item.variant === "count_back", x.item.id).toBe(false);
    }
  });

  it("Lily Pond with making ten known serves no Under the Leaf or Coconut Spill as new learning while facts to 20 are to learn", async () => {
    const served = await trace("fact_forest", 25, { "fluency.make_ten": 0.97 });
    for (const x of served) {
      if (x.mastered.includes("fluency.add_within_20")) break;
      if (x.from === "learn") expect(x.item.type === "make_ten" && (x.item.variant === "hidden" || x.item.variant === "spill"), x.item.id).toBe(false);
    }
  });

  it("once every skill of the area is known, new learning comes from the pool only for a skill this place can master", async () => {
    const known = (id: string): Record<SkillId, number> => Object.fromEntries(regionSkills(id).map((sk) => [sk, 0.97]));
    // Banana Grove can master comparing numerals (Number Showdown is homed there too), but never one more
    // and one less: its Coconut Countdowns only support it.
    const meadow = await trace("number_meadow", 20, known("number_meadow"));
    expect(meadow.some((x) => x.from === "learn")).toBe(true);
    for (const x of meadow) if (x.from === "learn") expect(x.item.skills, x.item.id).toContain("number_sense.compare_numerals");
    while (open.length) open.pop()!.close(); // the next deleteDB waits for every connection
    await deleteDB("mathlings");
    // Jaguar Rocks can master neither number order nor comparing groups: nothing is new learning there.
    const rocks = await trace("jaguar_rocks", 20, known("jaguar_rocks"));
    expect(rocks.filter((x) => x.from === "learn").map((x) => x.item.id)).toEqual([]);
    expect(rocks.some((x) => x.item.variant === "count_back")).toBe(true); // Coconut Countdown is still played, as stretch
  });
});

/**
 * Fix-verify, 2026-11-05: once a place's own skills were mastered, the session fell back to the whole pool,
 * where a skill homed elsewhere that the place only supports (number order at Jaguar Rocks, making ten at
 * Hammock Hollow) stayed just under the bar for good: four to nine items served over and over as new
 * learning, and stretch never started.
 */
describe("a finished place keeps the whole place in play", () => {
  const POST_GOAL = 60;
  for (const r of REGIONS) {
    it(`${r.name}: a perfect learner, ${POST_GOAL} items past the goal, plays at least 50 different items and every kind of the place`, async () => {
      const goal = regionSkills(r.id).filter((sk) => SKILLS_WITH_ITEMS.has(sk));
      const s = track(await createSession(undefined, r.id, () => 1_000_000_000_000));
      const done = () => goal.every((sk) => isMastered(s.mastery()[sk] ?? { pKnown: 0 }));
      await play(s, 200, () => true, done);
      expect(done(), "the goal is reached").toBe(true);
      const after: Activity[] = [];
      for (let i = 0; i < POST_GOAL; i += 1) {
        after.push(s.current()!);
        await s.submit(tryOf(s.current()!, true));
      }
      expect(new Set(after.map((a) => a.id)).size).toBeGreaterThanOrEqual(50);
      const placeKinds = new Set(CONTENT.filter((c) => c.skills.some((sk) => r.skills.includes(sk))).map((c) => kindKey(c)));
      expect([...placeKinds].filter((k) => !after.some((a) => kindKey(a) === k)), "kinds never served after the goal").toEqual([]);
    });
  }
});

/**
 * How fast a learner who is always right first try masters each skill, counting every item served for it,
 * demonstrations included (`docs/curriculum/architecture.md` §6, "Variety hurts practice": the tripwire is
 * more than 1.5 times the attempts of the 7-kind baseline, which mastered every skill in 4). Each region is
 * measured from a cold start and with the skills of the regions before it already mastered. An item counts
 * for the skills its kind can master (`mastersSkill`, contract wave-1b.md SIM-1's "its own items"): one that
 * only supports a skill is no try of it (F7's scratch landing: Count On From the Bigger's items carry adding
 * within 20, which E14 lets it support).
 */
describe("attempts to mastery (ratchet)", () => {
  const BASELINE_ATTEMPTS = 4;
  const MAX_ATTEMPTS = BASELINE_ATTEMPTS * 1.5;
  /**
   * A skill's bound: the ratchet, or more where no learner can do it in that many. BKT needs
   * `rightAnswersToMaster` right answers on the skill's quickest mastering kind, and the kind's first
   * item is its guide's demonstration, which is no evidence: counting on's start is a one-in-two guess
   * (contract wave-1b.md E14), so it needs 6 right answers and 7 items (F7's scratch landing). Every
   * Wave 1a skill needs at most 4 and keeps the bound of 6.
   */
  const boundFor = (sk: SkillId): number => {
    const kinds = new Set(CONTENT.filter((c) => mastersSkill(c, sk)).map((c) => kindKey(c)));
    const fewest = Math.min(...[...kinds].map((k) => rightAnswersToMaster(bktParamsFor(k, sk))));
    return Math.max(MAX_ATTEMPTS, fewest + 1);
  };
  it("keeps the bound of 6 for every skill but those no learner can master in 6 items", () => {
    for (const sk of SKILLS_WITH_ITEMS) {
      if (boundFor(sk) > MAX_ATTEMPTS) expect(sk, `${sk}'s bound ${boundFor(sk)}`).toBe("fluency.count_on");
    }
  });
  /**
   * Wave 1b's eight kinds (contract wave-1b.md section 3.2). Counted by own items only (F7), a skill would
   * stop counting the Wave 1a items that only support it (Under the Leaf's for making ten, Coconut Countdown's
   * for one more and one less: 6 items each by the old count at the F tip, 4 by the new). So a skill is also held
   * to its bound by the count before F7, every item that lists it, leaving out only a Wave 1b item that cannot
   * master it: Wave 1a's ratchet is as strict as it was, and a package's supporting items (Count On From the
   * Bigger's for adding within 20, the scratch landing) are no tries of the skill they support.
   */
  const WAVE_1B_KINDS: ReadonlySet<KindKey> = new Set<KindKey>([
    "ten_frame_build:separate", "ten_frame_build:double", "ten_frame_build:story", "balance_equation:true_false",
    "balance_equation:heavier", "number_line_jump:count_on", "base_ten_compose:another_way", "compare_quantity:spots",
  ]);
  it("names Wave 1b's eight kinds, every one a shipped kind of the content", () => {
    expect(WAVE_1B_KINDS.size).toBe(8);
    for (const k of WAVE_1B_KINDS) expect(ALL_KINDS, k).toContain(k);
  });
  const withItems = REGIONS.map((r, i) => ({ r, i })).filter(({ r }) => CONTENT.some((c) => c.skills.some((sk) => r.skills.includes(sk))));
  for (const { r, i } of withItems) {
    for (const start of ["cold", "after the places before it"] as const) {
      it(`${r.name}, ${start}: every skill is mastered within ${MAX_ATTEMPTS} of its own items, and of every Wave 1a item that lists it`, async () => {
        if (start !== "cold") {
          const seeds: Record<SkillId, number> = {};
          for (const before of REGIONS.slice(0, i)) for (const sk of before.skills) seeds[sk] = 0.97;
          await seed(seeds);
        }
        const s = track(await createSession(undefined, r.id, () => 1_000_000_000_000));
        const skills = r.skills.filter((sk) => CONTENT.some((c) => c.skills.includes(sk)));
        const tries: Record<SkillId, number> = {}; // its own items (SIM-1's count since F7)
        const listed: Record<SkillId, number> = {}; // every item listing it but a Wave 1b one that cannot master it
        const known = (sk: SkillId) => isMastered(s.mastery()[sk] ?? { pKnown: 0 });
        for (let n = 0; n < 200 && !skills.every(known); n += 1) {
          const item = s.current()!;
          for (const sk of item.skills) {
            if (known(sk)) continue;
            const own = mastersSkill(item, sk);
            if (own) tries[sk] = (tries[sk] ?? 0) + 1;
            if (own || !WAVE_1B_KINDS.has(kindKey(item))) listed[sk] = (listed[sk] ?? 0) + 1;
          }
          await s.submit(tryOf(item, true));
          for (const sk of skills) {
            if (!known(sk)) continue;
            expect(tries[sk] ?? 0, `${sk} mastered after ${tries[sk]} of its own items`).toBeLessThanOrEqual(boundFor(sk));
            expect(listed[sk] ?? 0, `${sk} mastered after ${listed[sk]} items that list it`).toBeLessThanOrEqual(boundFor(sk));
          }
        }
        expect(skills.filter((sk) => !known(sk)), "every skill mastered").toEqual([]);
      });
    }
  }
});

/**
 * Simulated learners in every region with items, 200 items each: a perfect learner (always right first
 * try), a struggling one (always wrong first try) and a random one (right 60% of the time, seeded). The
 * session must never come up empty, must demonstrate exactly the first item of each kind (and the
 * demonstration must leave BKT alone), must hold a skill on its kind until two first-try successes while
 * that kind has an item to serve, and must never serve more than two warm-ups in a row.
 */
describe("simulated learners in every region", () => {
  const withItems = REGIONS.filter((r) => CONTENT.some((c) => c.skills.some((sk) => r.skills.includes(sk))));
  const learners: [string, () => (item: Activity) => boolean][] = [
    ["perfect", () => () => true],
    ["struggling", () => () => false],
    ["random", () => { const r = seeded(7); return () => r() < 0.6; }],
  ];

  for (const region of withItems) {
    for (const [name, make] of learners) {
      it(`${name} learner at ${region.name}: never empty, demonstrations, kind holds and warm-ups as specified`, async () => {
        let clock = 1_000_000_000_000;
        const s = track(await createSession(undefined, region.id, () => clock));
        const pool = CONTENT.filter((c) => c.skills.some((sk) => region.skills.includes(sk)));
        const answer = make();
        const seen = new Set<KindKey>();
        const runs = new Map<SkillId, { kind: KindKey; successes: number }>();
        const recent: string[] = [];
        let warmRun = 0;
        let demos = 0;
        for (let i = 0; i < 200; i += 1) {
          const item = s.current();
          expect(item, `${region.id} ${name} at item ${i}`).not.toBeNull();
          const p = s.presentation()!;
          const kind = kindKey(item!);
          // Exactly the first item of each kind is demonstrated, and it makes a real example.
          expect(p.demonstrate, `${item!.id} demonstrated`).toBe(!seen.has(kind));
          if (p.demonstrate) expect(demonstrable(item!), `${item!.id} as a demonstration`).toBe(true);
          // A skill moves to another kind only after two first-try successes, unless its kind had nothing to
          // serve. A mastered skill is held no longer (mastery/kinds.ts kindCost): an item can carry one beside
          // its home skill, as Under the Leaf's and Coconut Spill's whole-10 items carry making ten.
          if (p.servedFrom === "learn") {
            for (const skill of item!.skills) {
              const run = runs.get(skill);
              if (!run || run.kind === kind || run.successes >= KIND_HOLD_SUCCESSES) continue;
              if (isMastered(s.mastery()[skill] ?? { pKnown: 0 })) continue;
              const mastered = (c: Activity) => c.skills.every((sk) => isMastered(s.mastery()[sk] ?? { pKnown: 0 }));
              const heldOpen = pool.filter((c) => c.skills.includes(skill) && kindKey(c) === run.kind && !recent.includes(c.id) && !mastered(c));
              expect(heldOpen.map((c) => c.id), `${item!.id} left ${skill}'s ${run.kind} after ${run.successes} successes`).toEqual([]);
            }
          }
          warmRun = p.warmUp ? warmRun + 1 : 0;
          expect(warmRun).toBeLessThanOrEqual(MAX_WARM_UPS_IN_ROW);
          const before = Object.fromEntries(item!.skills.map((sk) => [sk, s.mastery()[sk]?.pKnown]));
          const right = p.demonstrate ? true : answer(item!);
          await s.submit(tryOf(item!, right));
          if (p.demonstrate) {
            demos += 1;
            for (const sk of item!.skills) expect(s.mastery()[sk]?.pKnown, `${sk} after a demonstration`).toBe(before[sk]);
          }
          // Mirror the session's own bookkeeping: only a kind that can master a skill moves its run.
          seen.add(kind);
          for (const sk of item!.skills) {
            if (!mastersSkill(item!, sk)) continue;
            const run = runs.get(sk);
            const success = right && !p.demonstrate;
            if (run && run.kind === kind) run.successes += success ? 1 : 0;
            else runs.set(sk, { kind, successes: success ? 1 : 0 });
          }
          recent.push(item!.id);
          if (recent.length > 3) recent.shift();
          clock += 1000;
        }
        expect(demos, "every kind played was demonstrated once").toBe(seen.size);
      }, 60_000);
    }
  }

  // A kind that only supports a skill must never take it over (Wave 1b contract E16 (a), SIM-6). At f95f5cd a
  // supporting kind moved the skill's kind run onto itself, so the kind that can master the skill paid the hold
  // and the supporting one was served on: a 60% learner at Hammock Hollow played Coconut Spill 30 times in a
  // row as new learning, and number bonds were mastered on a spill. Five seeds, 200 items each.
  it("a 60% learner at Hammock Hollow is never served more than 6 learn items in a row of a kind that cannot master the skill it was served for", async () => {
    const region = REGIONS.find((r) => r.id === "hammock_hollow")!;
    const longest: number[] = [];
    for (const seedValue of [1, 2, 3, 4, 5]) {
      await deleteDB("mathlings");
      let clock = 1_000_000_000_000;
      const s = await createSession(undefined, region.id, () => clock);
      const right = seeded(seedValue);
      let run = 0;
      let runKind: KindKey | null = null;
      let worst = 0;
      for (let i = 0; i < 200; i += 1) {
        const item = s.current()!;
        const p = s.presentation()!;
        const known = (sk: SkillId) => isMastered(s.mastery()[sk] ?? { pKnown: 0 });
        // The skills it was served for: the area's own skills still to master, else any skill still to master.
        const own = item.skills.filter((sk) => region.skills.includes(sk) && !known(sk));
        const servedFor = own.length > 0 ? own : item.skills.filter((sk) => !known(sk));
        const supportingOnly = servedFor.length > 0 && servedFor.every((sk) => !mastersSkill(item, sk));
        if (p.servedFrom === "learn" && supportingOnly) {
          run = runKind === kindKey(item) ? run + 1 : 1;
          runKind = kindKey(item);
        } else {
          run = 0;
          runKind = null;
        }
        worst = Math.max(worst, run);
        await s.submit(tryOf(item, p.demonstrate ? true : right() < 0.6));
        clock += 1000;
      }
      s.close();
      longest.push(worst);
    }
    expect(Math.max(...longest), `longest supporting-kind learn runs per seed: ${longest.join(", ")}`).toBeLessThanOrEqual(6);
  }, 120_000);

  // An item that trains the area's skill and one homed elsewhere (Coconut Countdown: number order beside
  // one more and one less) must not hold the area once the area's skill is known: on the on-ramp's floor
  // it would come back on its lowest rungs over and over, and the area would never finish.
  for (const region of withItems) {
    it(`a cold learner who misses every tenth item finishes ${region.name} within 40 items, no item served more than 3 times`, async () => {
      const s = track(await createSession(undefined, region.id, () => 1_000_000_000_000));
      const skills = region.skills.filter((sk) => CONTENT.some((c) => c.skills.includes(sk)));
      const known = (sk: SkillId) => isMastered(s.mastery()[sk] ?? { pKnown: 0 });
      const served = new Map<string, number>();
      let n = 0;
      for (; n < 40 && !skills.every(known); n += 1) {
        const item = s.current()!;
        served.set(item.id, (served.get(item.id) ?? 0) + 1);
        await s.submit(tryOf(item, s.presentation()?.demonstrate ? true : n % 10 !== 9));
      }
      expect(skills.filter((sk) => !known(sk)), `${region.id} unmastered after ${n} items`).toEqual([]);
      const repeated = [...served].filter(([, times]) => times > 3);
      expect(repeated, `${region.id} items served more than 3 times`).toEqual([]);
    });
  }
});
