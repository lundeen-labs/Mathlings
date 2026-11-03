import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB } from "idb";
import { createSession, leastRecentlyServed, type Session } from "./session";
import { CONTENT } from "../content/index";
import { REGIONS } from "../rewards/catalog";
import { getOwnedRewards, openMathlingsDB } from "../persistence/db"; // read saved rewards back
import { storyFor } from "../game/story"; // the ask the child sees and hears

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

  it("scopes the pool to a region when a regionId is given", async () => {
    for (const region of withItems) {
      const s = track(await createSession(undefined, region.id));
      const item = s.current();
      expect(item, region.id).not.toBeNull();
      expect(item!.skills.some((skill) => region.skills.includes(skill)), `${region.id} serves ${item!.id}`).toBe(true);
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

    // Master the whole Number Meadow region (count → cardinality → compare).
    const s1 = track(await createSession(undefined, "number_meadow", now));
    for (let i = 0; i < 60; i += 1) {
      await s1.submit({ correct: true });
    }
    const skills = ["number_sense.count", "number_sense.cardinality", "number_sense.compare"] as const;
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
