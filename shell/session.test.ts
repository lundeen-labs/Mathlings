import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { deleteDB } from "idb";
import { createSession, type Session } from "./session";
import { getOwnedRewards, openMathlingsDB } from "../persistence/db"; // read saved rewards back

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

    // Master the whole Number Meadow region: its six skills since curriculum wave 1a (count, counting on and
    // back, cardinality, one more and less, compare, compare numerals), so twice the answers it took for three.
    const s1 = track(await createSession(undefined, "number_meadow", now));
    for (let i = 0; i < 120; i += 1) { // answer correctly 120 times
      await s1.submit({ correct: true });
    }
    const skills = [ // the six Number Meadow skills
      "number_sense.count",
      "number_sense.count_sequence", // wave 1a
      "number_sense.cardinality", // how many objects a count ends on
      "number_sense.one_more_less", // wave 1a
      "number_sense.compare", // which of two quantities is more
      "number_sense.compare_numerals", // wave 1a
    ] as const; // end of the skill list
    for (const skill of skills) expect(s1.mastery()[skill].pKnown).toBeGreaterThanOrEqual(0.95);
    // Wait — endless adaptive practice continues past mastery across all regional kinds and scales levels!
    const endlessSeen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const cur = s1.current();
      expect(cur).not.toBeNull();
      expect(cur!.id.startsWith("endless:number_meadow/")).toBe(true);
      endlessSeen.add(cur!.id.split(":")[1]);
      await s1.submit({ correct: true });
    }
    expect(endlessSeen.size).toBeGreaterThanOrEqual(4);
    expect(s1.ladder()?.level).toBeGreaterThanOrEqual(4);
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
    const s1 = track(await createSession(undefined, "number_meadow", undefined, true));
    const seen: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      seen.push(s1.current()!.id);
      await s1.submit({ correct: true });
    }
    expect(new Set(seen).size).toBe(3);
    expect(s1.mastery()["number_sense.count"].pKnown).toBeLessThan(0.95);
  });

  it("predicts mastery with the same rule it records", async () => {
    const s1 = track(await createSession(undefined, "number_meadow", undefined, true));
    for (let i = 0; i < 30 && s1.current(); i += 1) {
      const predicted = s1.wouldMaster(true);
      const before = new Set(Object.keys(s1.mastery()).filter((k) => s1.mastery()[k as never].pKnown >= 0.95));
      await s1.submit({ correct: true });
      const after = Object.keys(s1.mastery()).filter((k) => s1.mastery()[k as never].pKnown >= 0.95 && !before.has(k));
      expect(predicted).toBe(after.length > 0);
    }
  });

  it("logs a strategy tag with the attempt, and an untagged answer exactly as before", async () => { // test: strategy tag is logged
    const s = track(await createSession()); // a new learner
    const item = s.current()!; // the first item
    await s.submit({ correct: true, strategy: "counted-all" }); // a right answer with a tag (its skill is a content skill)
    expect(s.mastery()[item.skills[0]].pKnown).toBeGreaterThan(0.2); // a content skill still learns from correctness
    await s.submit({ correct: true }); // no tag
    s.close(); // close so the log is saved
    const db = await openMathlingsDB(); // read the log back
    const rows = await db.getAll("attempts"); // every attempt
    db.close(); // close the connection
    expect(rows[0].strategy).toBe("counted-all"); // the tag was kept
    expect("strategy" in rows[1]).toBe(false); // no empty field on an untagged attempt
  });

  // Wave 0 exit check (docs/curriculum/architecture.md §5.3): every area is open, so a brand-new
  // learner who taps any place must get an activity of that place, never an empty session.
  it("serves an item of the place itself in every live place, on a fresh profile", async () => {
    const { REGIONS } = await import("../rewards/catalog"); // the live places
    const { regionOf } = await import("../game/guides"); // the place an activity belongs to
    for (const region of REGIONS) { // each place on the map
      await deleteDB("mathlings"); // a fresh profile each time
      const s = await createSession(undefined, region.id, undefined, true); // the open-world session for this place
      const item = s.current(); // the first activity it serves
      s.close(); // close before the next deleteDB
      expect(item, region.id).not.toBeNull(); // never empty
      expect(item!.skills.some((sk) => region.skills.includes(sk)), `${region.id} served ${item!.id}`).toBe(true); // a skill of this place
      expect(regionOf(item!), item!.id).toBe(region.id); // hosted by this place's guide
    }
  });
});
