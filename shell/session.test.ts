import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB } from "idb";
import { createSession, type Session } from "./session";
import { openMathlingsDB, putMastery } from "../persistence/db";
import { SKILL_DAG } from "../mastery/dag";

const open: Session[] = [];
const track = (s: Session): Session => (open.push(s), s);

/** Deterministic PRNG (mulberry32) for the selector tie-breaks and endless draws. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
    // A cold-start learner can only be served a root (no-prerequisite) skill.
    expect(first?.skills).toContain("number_sense.count");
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

  it("scopes the pool to a region when a regionId is given", async () => {
    // Balance Bay's only skill (equality.relation) is locked at cold start, so a
    // region-scoped cold-start session has nothing playable there.
    const bay = track(await createSession(undefined, "balance_bay"));
    expect(bay.current()).toBeNull();
    // Number Meadow's root skill is unlocked, so it serves an item.
    const meadow = track(await createSession(undefined, "number_meadow"));
    expect(meadow.current()).not.toBeNull();
  });

  it("resurfaces mastered skills for spaced review after time passes (no dead-end)", async () => {
    const DAY = 86_400_000;
    const T0 = 1_000_000_000_000;
    let clock = T0;
    const now = () => clock;

    // Master the whole Number Meadow region (count → cardinality → compare).
    const s1 = track(await createSession(undefined, "number_meadow", now, false, prng(11)));
    for (let i = 0; i < 400 && !s1.progress().endless; i += 1) {
      await s1.submit({ correct: true });
    }
    // The curriculum is exhausted, but the region never dead-ends: it is now
    // serving endless levels.
    expect(s1.progress().endless).toBe(true);
    expect(s1.current()).not.toBeNull();
    s1.close();

    // Come back two months later. Retention has decayed below the review bar, so
    // a fresh session opens with spaced review before the endless levels resume.
    clock = T0 + 60 * DAY;
    const s2 = track(await createSession(undefined, "number_meadow", now, false, prng(12)));
    const first = s2.current();
    expect(first).not.toBeNull();
    expect(first!.id.startsWith("endless:")).toBe(false);
  });

  it("never dead-ends: a mastered region serves endless levels indefinitely", async () => {
    const s = track(await createSession(undefined, "number_meadow", () => 1_000, false, prng(13)));
    for (let i = 0; i < 400 && !s.progress().endless; i += 1) await s.submit({ correct: true });
    expect(s.progress().endless).toBe(true);

    const kinds = new Set<string>();
    let prevLevel = s.progress().level;
    let prevId = "";
    for (let i = 0; i < 150; i += 1) {
      const item = s.current();
      expect(item).not.toBeNull();
      expect(item!.id).not.toBe(prevId); // the board always remounts on a new problem
      prevId = item!.id;
      kinds.add(item!.type);
      // Endless items stay inside the region's skills.
      for (const skill of item!.skills) {
        expect(["number_sense.count", "number_sense.cardinality", "number_sense.compare"]).toContain(skill);
      }
      await s.submit({ correct: i % 5 !== 4 }); // ~80% first-try
      const level = s.progress().level;
      expect(level).toBeGreaterThanOrEqual(prevLevel); // levels never go backwards
      prevLevel = level;
    }
    // The region's activity kinds rotate instead of one kind monopolising play.
    expect(kinds.size).toBeGreaterThanOrEqual(3);
  });

  it("counts a level every five finished items", async () => {
    const s = track(await createSession(undefined, "number_meadow", () => 1_000, false, prng(14)));
    expect(s.progress()).toMatchObject({ level: 1, inLevel: 0, roundSize: 5 });
    for (let i = 0; i < 5; i += 1) await s.submit({ correct: true });
    expect(s.progress()).toMatchObject({ level: 2, inLevel: 0 });
    await s.submit({ correct: false });
    expect(s.progress()).toMatchObject({ level: 2, inLevel: 1 }); // a miss never costs a level
  });

  it("adapts the endless tier to performance and replays the ladder after reload", async () => {
    let clock = 1_000;
    const now = () => clock++;
    const s1 = track(await createSession(undefined, "balance_bay", now, true, prng(15)));
    // bypassLocks opens Balance Bay; drive its single skill to mastery first.
    for (let i = 0; i < 400 && !s1.progress().endless; i += 1) await s1.submit({ correct: true });
    expect(s1.progress().endless).toBe(true);

    const startTier = s1.ladders().get("balance_equation")?.rating ?? 2;
    for (let i = 0; i < 12; i += 1) await s1.submit({ correct: true });
    const afterWins = s1.ladders().get("balance_equation")!.rating;
    expect(afterWins).toBeGreaterThan(startTier);
    await s1.submit({ correct: false });
    await s1.submit({ correct: false });
    const afterMisses = s1.ladders().get("balance_equation")!;
    expect(afterMisses.rating).toBeLessThan(afterWins);
    s1.close();

    // The ladder lives in the attempts trace: a fresh session rebuilds it exactly.
    const s2 = track(await createSession(undefined, "balance_bay", now, true, prng(16)));
    expect(s2.ladders().get("balance_equation")).toEqual(afterMisses);
  });

  it("climbs Fact Forest into two-digit facts once place value is mastered", async () => {
    const T = 5_000;
    const db = await openMathlingsDB();
    for (const skill of Object.keys(SKILL_DAG)) await putMastery(db, skill, { pKnown: 0.99 }, T);
    const s = track(await createSession(db, "fact_forest", () => T, false, prng(18)));
    let twoDigit = 0;
    for (let i = 0; i < 120; i += 1) {
      const item = s.current()!;
      expect(item).not.toBeNull();
      if (item.type === "fact_recall" && Math.max(item.fact[0], item.fact[2]) >= 20) twoDigit += 1;
      await s.submit({ correct: true });
    }
    expect(twoDigit).toBeGreaterThan(0);
  });

  it("spreads curriculum practice across tied items instead of repeating two", async () => {
    const s = track(await createSession(undefined, "number_meadow", () => 1_000, false, prng(17)));
    const seen = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      seen.add(s.current()!.id);
      await s.submit({ correct: false }); // stay in the curriculum phase
    }
    expect(seen.size).toBeGreaterThanOrEqual(8);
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
});
