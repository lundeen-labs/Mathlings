import { describe, it, expect } from "vitest";
import { SKILLS_WITH_ITEMS } from "../content/index";
import { BKT_DEFAULTS, MASTERY_THRESHOLD } from "../core/constants";
import type { SkillId } from "../core/types";
import { SKILL_DAG } from "../mastery/dag";
import { RETENTION_HALF_LIFE_MS } from "../mastery/retention";
import type { MasteryState } from "../mastery/select";
import { REGIONS } from "../rewards/catalog";
import { BANNED_CHILD_WORDS } from "../story/terms";
import { hasSomethingToPlay, newtonsPick, PICK_WEIGHTS, type PickClock, pickReason, placeScores } from "./pick";

const DAY = 86_400_000;
const NOW = 1_800_000_000_000; // a fixed "now", so the review clock never depends on the test machine
const fresh: PickClock = { lastSeenAt: {}, now: NOW };
const mastered = { pKnown: MASTERY_THRESHOLD };
/** Every skill of every place mastered, practised just now (nothing due). */
const allMastered: MasteryState = Object.fromEntries(REGIONS.flatMap((r) => r.skills).map((s) => [s, mastered]));
/** The 15 skills with items at f95f5cd (Wave 1a as reviewed), written out. */
const F95_PLAYABLE: readonly SkillId[] = [
  "number_sense.count", "number_sense.cardinality", "number_sense.compare", "fluency.make_ten", "fluency.add_within_20",
  "place_value.teen", "place_value.two_digit", "equality.relation", "number_sense.count_sequence", "number_sense.one_more_less",
  "number_sense.compare_numerals", "operations.join_separate_10", "operations.number_bonds_10", "fluency.within_5", "equality.unknown_position",
];
const seenNow = (mastery: MasteryState): PickClock => ({ lastSeenAt: Object.fromEntries(Object.keys(mastery).map((s) => [s, NOW])), now: NOW });

describe("newtonsPick", () => {
  it("suggests Banana Grove on a fresh profile: counting is ready, and its reason says so", () => {
    const pick = newtonsPick({}, fresh, []);
    expect(pick?.regionId).toBe("number_meadow");
    expect(pick?.name).toBe("Banana Grove");
    expect(pick?.score).toMatchObject({ fringe: 1, review: 0, variety: 1, fringeSkill: "number_sense.count" });
    expect(pick?.reason).toBe("Newton suggests Banana Grove because your child is ready for counting.");
  });

  it("weighs fringe 0.5, review 0.3 and variety 0.2, and adds them up", () => {
    expect(PICK_WEIGHTS.fringe + PICK_WEIGHTS.review + PICK_WEIGHTS.variety).toBeCloseTo(1, 12);
    for (const s of placeScores({}, fresh, ["fact_forest"])) {
      expect(s.sum, s.regionId).toBeCloseTo(0.5 * s.fringe + 0.3 * s.review + 0.2 * s.variety, 12);
    }
  });

  it("counts a skill on the fringe only when it is ready, not mastered and has an item to play", () => {
    // Jaguar Rocks without Quick looks; how many in all has items too, so it stays a prerequisite that counts.
    const playable = new Set<SkillId>(["number_sense.one_more_less", "number_sense.compare_numerals", "number_sense.cardinality", "number_sense.compare"]);
    const regions = REGIONS.filter((r) => r.id === "jaguar_rocks");
    // Quick looks is a root (always ready) but has nothing to play, and one more / one less waits on how many in all.
    expect(placeScores({}, fresh, [], { regions, playable })[0]).toMatchObject({ fringe: 0, fringeSkill: undefined });
    // With items for Quick looks it would count.
    const withQuickLooks = new Set<SkillId>([...playable, "number_sense.subitize"]);
    expect(placeScores({}, fresh, [], { regions, playable: withQuickLooks })[0]).toMatchObject({ fringe: 1, fringeSkill: "number_sense.subitize" });
    // Once how many in all is well on the way, one more / one less is ready.
    const ready = { "number_sense.cardinality": { pKnown: 0.7 } };
    expect(placeScores(ready, fresh, [], { regions, playable })[0]).toMatchObject({ fringe: 1, fringeSkill: "number_sense.one_more_less" });
    // A mastered skill is never on the fringe.
    const done = { ...ready, "number_sense.one_more_less": mastered, "number_sense.compare": { pKnown: 0.1 } };
    expect(placeScores(done, fresh, [], { regions, playable })[0]).toMatchObject({ fringe: 0 });
  });

  it("reads readiness without prerequisites nothing trains, as the session does (Wave 1b's count_on and subitize)", () => {
    const pond = REGIONS.filter((r) => r.id === "fact_forest");
    const tenKnown: MasteryState = { "fluency.make_ten": mastered };
    // Counting on has no items yet: adding within 20 waits only on make ten, which is known. The playable set is
    // the 15 skills with items at f95f5cd, written out, so a package's items never change what this test reads.
    const before = new Set<SkillId>(F95_PLAYABLE);
    expect(placeScores(tenKnown, fresh, [], { regions: pond, playable: before })[0]).toMatchObject({ fringe: 1, fringeSkill: "fluency.add_within_20" });
    // Once counting on has items, adding within 20 waits on it too, and counting on is named once it is ready.
    const after = new Set<SkillId>([...before, "fluency.count_on"]);
    expect(placeScores(tenKnown, fresh, [], { regions: pond, playable: after })[0]).toMatchObject({ fringe: 0 });
    const onReady = { ...tenKnown, "number_sense.count_sequence": mastered, "operations.join_separate_10": mastered };
    expect(placeScores(onReady, fresh, [], { regions: pond, playable: after })[0]).toMatchObject({ fringe: 1, fringeSkill: "fluency.count_on" });
    // Facts to 5 at Hammock Hollow, with number bonds known: quick looks holds it back only once it has items.
    const hollow = REGIONS.filter((r) => r.id === "hammock_hollow");
    const bonds: MasteryState = { "operations.join_separate_10": mastered, "operations.number_bonds_10": mastered };
    expect(placeScores(bonds, fresh, [], { regions: hollow, playable: before })[0]).toMatchObject({ fringe: 1, fringeSkill: "fluency.within_5" });
    const withSpots = new Set<SkillId>([...before, "number_sense.subitize"]);
    expect(placeScores(bonds, fresh, [], { regions: hollow, playable: withSpots })[0]).toMatchObject({ fringe: 0 });
  });

  it("moves the fringe on as skills are mastered: counting done, the next ready skill with items is named", () => {
    const grove = REGIONS.filter((r) => r.id === "number_meadow");
    const all = new Set<SkillId>(grove[0].skills); // as once every Banana Grove skill has items
    expect(placeScores({ "number_sense.count": mastered }, fresh, [], { regions: grove, playable: all })[0].fringeSkill).toBe("number_sense.count_sequence");
    const without = new Set<SkillId>([...all].filter((s) => s !== "number_sense.count_sequence")); // before its kinds ship
    expect(placeScores({ "number_sense.count": mastered }, fresh, [], { regions: grove, playable: without })[0].fringeSkill).toBe("number_sense.cardinality");
  });

  it("weighs a due review by how far the skill has slipped, from mastery/retention.ts retrievability", () => {
    const mastery: MasteryState = { ...allMastered };
    const clock: PickClock = { lastSeenAt: { ...seenNow(mastery).lastSeenAt, "place_value.teen": NOW - 60 * DAY }, now: NOW };
    const score = placeScores(mastery, clock, []).find((s) => s.regionId === "place_valley");
    const slipped = 1 - 0.5 ** ((60 * DAY) / RETENTION_HALF_LIFE_MS); // the share of the learned part no longer retrievable
    expect(score?.review).toBeCloseTo(slipped, 9);
    expect(score?.reviewSkill).toBe("place_value.teen");
    // Fresh again (seen a day ago): not due, no weight.
    const day = placeScores(mastery, { ...clock, lastSeenAt: { ...clock.lastSeenAt, "place_value.teen": NOW - DAY } }, []).find((s) => s.regionId === "place_valley");
    expect(day?.review).toBe(0);
    // A skill never mastered is never due for review, however long ago it was seen.
    const learning = placeScores({ "place_value.teen": { pKnown: 0.5 } }, { lastSeenAt: { "place_value.teen": NOW - 90 * DAY }, now: NOW }, []).find((s) => s.regionId === "place_valley");
    expect(learning?.review).toBe(0);
    expect(BKT_DEFAULTS.pInit).toBeLessThan(MASTERY_THRESHOLD); // the floor forgetting decays toward is below mastery
  });

  it("suggests the place whose skill is due for review over one that is merely a change", () => {
    const mastery: MasteryState = { ...allMastered };
    const clock: PickClock = { lastSeenAt: { ...seenNow(mastery).lastSeenAt, "fluency.make_ten": NOW - 45 * DAY }, now: NOW };
    const pick = newtonsPick(mastery, clock, []);
    expect(pick?.regionId).toBe("fact_forest"); // 0.3 x review + 0.2 beats 0.2 elsewhere
    expect(pick?.reason).toBe("Newton suggests Lily Pond because it is time to review make ten.");
  });

  it("keeps a ready skill ahead of a due review, even in a place played just now", () => {
    const mastery: MasteryState = { ...allMastered, "place_value.two_digit": { pKnown: 0.4 } }; // two-digit numbers still to learn
    const clock: PickClock = { lastSeenAt: { ...seenNow(mastery).lastSeenAt, "fluency.make_ten": NOW - 90 * DAY }, now: NOW };
    const pick = newtonsPick(mastery, clock, ["place_valley"]); // Tower Cliffs was the last place played
    expect(pick?.regionId).toBe("place_valley"); // 0.5 beats at most 0.3 + 0.2
    expect(pick?.reason).toBe("Newton suggests Tower Cliffs because your child is ready for tens and ones."); // "&" written out
  });

  it("gives variety to every place but the last two played", () => {
    const scores = placeScores({}, fresh, ["fact_forest", "place_valley", "balance_bay"]);
    const variety = Object.fromEntries(scores.map((s) => [s.regionId, s.variety]));
    expect(variety.fact_forest).toBe(0);
    expect(variety.place_valley).toBe(0);
    expect(variety.balance_bay).toBe(1); // the third most recent counts as a change again
    expect(variety.number_meadow).toBe(1);
  });

  it("breaks a tie by the scope and sequence: the earlier place in REGIONS", () => {
    const clock = seenNow(allMastered); // everything mastered, nothing due: only variety is left
    expect(newtonsPick(allMastered, clock, [])?.regionId).toBe("number_meadow");
    const pick = newtonsPick(allMastered, clock, ["number_meadow", "fact_forest"]);
    expect(pick?.regionId).toBe("place_valley"); // the first place not played in the last two sessions
    expect(pick?.reason).toBe("Newton suggests Tower Cliffs, a change from the last two places played.");
    // One place played so far: the change is from that one place.
    const one = newtonsPick(allMastered, clock, ["number_meadow"]);
    expect(one?.regionId).toBe("fact_forest");
    expect(one?.reason).toBe("Newton suggests Lily Pond, a change from the last place played.");
    // Every place played recently and nothing else to weigh: the first place on the path.
    const two = REGIONS.slice(0, 2);
    const tied = newtonsPick(allMastered, clock, two.map((r) => r.id), { regions: two });
    expect(tied?.regionId).toBe("number_meadow");
    expect(tied?.reason).toBe("Newton suggests Banana Grove, the first place on the path.");
  });

  it("never suggests a place with nothing to play, and is null when nowhere has anything", () => {
    const empty = REGIONS.filter((r) => !hasSomethingToPlay(r)).map((r) => r.id); // Jaguar Rocks and Hammock Hollow until their items ship
    const scores = placeScores({}, fresh, []).map((s) => s.regionId);
    for (const id of empty) expect(scores, id).not.toContain(id);
    expect(scores).toEqual(REGIONS.filter((r) => hasSomethingToPlay(r)).map((r) => r.id)); // in REGIONS order
    // A place with a ready skill but no items loses to every place with something to play.
    const playable = new Set<SkillId>(["equality.relation"]);
    expect(newtonsPick({}, fresh, [], { playable })?.regionId).toBe("balance_bay");
    expect(newtonsPick({}, fresh, [], { playable: new Set() })).toBeNull();
  });

  it("agrees with the content: a place has something to play exactly when one of its skills has an item", () => {
    for (const r of REGIONS) expect(hasSomethingToPlay(r), r.id).toBe(r.skills.some((s) => SKILLS_WITH_ITEMS.has(s)));
  });
});

describe("pickReason", () => {
  /** Every reason the grown-ups' area can show: each skill ready or due, and each place as a change or first on the path. */
  function everyReason(): string[] {
    const out: string[] = [];
    for (const r of REGIONS) {
      const base = { regionId: r.id, fringe: 0 as const, review: 0, variety: 0 as const, sum: 0 };
      for (const s of r.skills) {
        out.push(pickReason(r.name, { ...base, fringe: 1, fringeSkill: s }, 2)); // ready to learn
        out.push(pickReason(r.name, { ...base, review: 0.5, reviewSkill: s }, 2)); // due for review
      }
      out.push(pickReason(r.name, { ...base, variety: 1 }, 1)); // a change from one place
      out.push(pickReason(r.name, { ...base, variety: 1 }, 2)); // a change from two
      out.push(pickReason(r.name, base, 0)); // first on the path
    }
    return out;
  }

  it("is one sentence of at most 14 words that names the place, for every place and every reason", () => {
    for (const reason of everyReason()) {
      expect(reason, reason).toMatch(/^Newton suggests [A-Z]/);
      expect(reason.endsWith("."), reason).toBe(true);
      expect(reason.slice(0, -1), reason).not.toMatch(/[.!?]/); // one sentence
      expect(reason.split(/\s+/).length, reason).toBeLessThanOrEqual(14);
      expect(reason, reason).not.toMatch(/undefined|number_sense|fluency|place_value|equality|operations/); // a topic, never a raw id
      expect(reason, reason).not.toContain("&"); // written out as "and"
      expect(reason, reason).not.toMatch(/ is due for review/); // "it is time to review", which agrees with a plural topic
    }
  });

  it("keeps every skill's reason within 14 words, the Wave 1b topics included", () => {
    // Every skill of the graph is some place's skill, so the check above covers every one of them.
    expect(new Set(REGIONS.flatMap((r) => r.skills))).toEqual(new Set(Object.keys(SKILL_DAG)));
    const ready = (name: string, skill: SkillId) => pickReason(name, { regionId: "", fringe: 1, review: 0, variety: 0, sum: 0.5, fringeSkill: skill }, 2);
    expect(ready("Lily Pond", "fluency.count_on")).toBe("Newton suggests Lily Pond because your child is ready for counting on.");
    expect(ready("Lily Pond", "fluency.doubles_near")).toBe("Newton suggests Lily Pond because your child is ready for doubles.");
    const heavier = ready("Seesaw River", "measurement.attributes");
    expect(heavier).toBe("Newton suggests Seesaw River because your child is ready for heavier and lighter.");
    expect(heavier.split(/\s+/).length).toBe(13);
  });

  it("reads right for a plural topic and one written with '&': the review form agrees with any topic", () => {
    const base = { regionId: "place_valley", fringe: 0 as const, review: 0.5, variety: 0 as const, sum: 0.15 };
    expect(pickReason("Tower Cliffs", { ...base, reviewSkill: "place_value.teen" }, 2)).toBe("Newton suggests Tower Cliffs because it is time to review teen numbers.");
    expect(pickReason("Tower Cliffs", { ...base, reviewSkill: "place_value.two_digit" }, 2)).toBe("Newton suggests Tower Cliffs because it is time to review tens and ones.");
  });

  it("uses none of the banned words, and never says a place is not ready", () => {
    for (const reason of everyReason()) {
      for (const w of BANNED_CHILD_WORDS) expect(reason.toLowerCase(), reason).not.toMatch(new RegExp(`\\b${w}\\b`));
      expect(reason, reason).not.toMatch(/not ready|locked|behind/i);
    }
  });

  it("names a change only when the child has played before, from one place or two as it was", () => {
    const score = { regionId: "place_valley", fringe: 0 as const, review: 0, variety: 1 as const, sum: 0.2 };
    expect(pickReason("Tower Cliffs", score, 2)).toBe("Newton suggests Tower Cliffs, a change from the last two places played.");
    expect(pickReason("Tower Cliffs", score, 1)).toBe("Newton suggests Tower Cliffs, a change from the last place played.");
    expect(pickReason("Tower Cliffs", score, 0)).toBe("Newton suggests Tower Cliffs, the first place on the path.");
  });
});
