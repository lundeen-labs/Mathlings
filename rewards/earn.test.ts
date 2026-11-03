/**
 * The earning engine (expansion plan §8 Wave A tests): deterministic; empty mastery gives nothing;
 * one rule unlocks exactly its item; nothing is ever revoked.
 */

import { describe, it, expect, vi } from "vitest"; // repo convention: import the test API explicitly
import { MASTERY_THRESHOLD } from "../core/constants"; // the P(known) at which a skill counts as mastered
import { SKILL_DAG } from "../mastery/dag"; // every skill
import type { MasteryState } from "../mastery/select"; // BKT state per skill
import { REGIONS } from "./catalog"; // the Jungle places and their skills
import { SKILLS_WITH_ITEMS } from "../content/index"; // the skills with something to play today
import { earnedItems, isAvailable, isRuleMet, landSkills, placeSkills, stampsKept } from "./earn"; // the engine under test
import { REWARD_CATALOGUE, rewardById } from "./rewardCatalog"; // the catalogue it reads
import type { RewardItem } from "./rewardTypes"; // the item shape

const ALL_SKILLS = Object.keys(SKILL_DAG); // the 17 Jungle skills
const EVERY_SKILL = new Set(ALL_SKILLS); // as if every skill had items to play
/** The 8 skills that had items before Wave 1a (what a save from then could master). */
const FIRST_EIGHT = ["number_sense.count", "number_sense.cardinality", "number_sense.compare", "fluency.make_ten", "fluency.add_within_20", "place_value.teen", "place_value.two_digit", "equality.relation"];
/** Wave 1a as integrated: every skill has items except Quick looks, whose kinds ship in Wave 1b. */
const WAVE_1A = new Set(ALL_SKILLS.filter((s) => s !== "number_sense.subitize"));

/** Mastery with the given skills mastered and every other skill just below the threshold. */
function masteryOf(mastered: readonly string[]): MasteryState {
  const state: MasteryState = {}; // one BKT entry per skill
  for (const s of ALL_SKILLS) state[s] = { pKnown: mastered.includes(s) ? MASTERY_THRESHOLD : MASTERY_THRESHOLD - 0.01 }; // at or just under the line
  return state; // the full state
}

/** The ids of a list of items, for compact comparisons. */
const ids = (items: readonly RewardItem[]) => items.map((r) => r.id); // item -> id

describe("rewards/earn", () => {
  it("gives nothing for empty mastery, and nothing for mastery all below the threshold", () => {
    expect(earnedItems({}, new Set())).toEqual([]); // no skills at all
    expect(earnedItems(masteryOf([]), new Set())).toEqual([]); // every skill just short of mastered
  });

  it("is deterministic: the same input always gives the same output, with no clock or randomness", () => {
    const random = vi.spyOn(Math, "random"); // watch for any random draw
    const now = vi.spyOn(Date, "now"); // watch for any clock read
    const m = masteryOf(["number_sense.count", "number_sense.cardinality", "fluency.make_ten"]); // a mid-way learner
    const first = ids(earnedItems(m, new Set())); // first evaluation
    for (let i = 0; i < 5; i++) expect(ids(earnedItems(m, new Set()))).toEqual(first); // identical every time
    expect(random).not.toHaveBeenCalled(); // no chance involved
    expect(now).not.toHaveBeenCalled(); // no timing involved
    random.mockRestore(); // stop watching Math.random
    now.mockRestore(); // stop watching Date.now
  });

  it("unlocks exactly the first skill's sticker, Mathling and the first milestone when one skill is mastered", () => {
    const earned = ids(earnedItems(masteryOf(["number_sense.count"]), new Set())); // master counting only
    expect(earned).toEqual(["sticker.skill.tally", "sticker.milestone.1", "tally"]); // its sticker, the 1-skill milestone, its Mathling
  });

  it("each skillMastered rule unlocks exactly its own items and nothing for other skills", () => {
    for (const r of REWARD_CATALOGUE.filter((x) => x.rule.type === "skillMastered")) {
      const skill = (r.rule as { skill: string }).skill; // the skill this rule names
      const earned = earnedItems(masteryOf([skill]), new Set()); // master only that skill
      expect(ids(earned), r.id).toContain(r.id); // its item is earned
      const otherSkillItems = earned.filter((x) => x.rule.type === "skillMastered" && (x.rule as { skill: string }).skill !== skill); // items of other skills
      expect(otherSkillItems, r.id).toEqual([]); // none leak in
    }
  });

  it("unlocks a place's background and thank-you sticker only when all of its skills are mastered", () => {
    const grove = REGIONS.find((r) => r.id === "number_meadow")!; // Banana Grove: 3 skills
    const partly = ids(earnedItems(masteryOf(grove.skills.slice(0, 2)), new Set())); // 2 of its 3 skills
    expect(partly).not.toContain("background.number_meadow"); // not helped yet
    expect(partly).not.toContain("sticker.place.number_meadow"); // not helped yet
    const fully = ids(earnedItems(masteryOf(grove.skills), new Set())); // all 3 skills
    expect(fully).toContain("background.number_meadow"); // helped: its scenery
    expect(fully).toContain("sticker.place.number_meadow"); // helped: its thank-you
    expect(fully).not.toContain("background.fact_forest"); // another place stays locked
  });

  it("unlocks the Jungle land rewards only when every live Jungle skill is mastered", () => {
    expect(landSkills("jungle", EVERY_SKILL).sort()).toEqual([...ALL_SKILLS].sort()); // the Jungle's live places cover the 17 skills
    expect(landSkills("jungle").sort()).toEqual(ALL_SKILLS.filter((s) => SKILLS_WITH_ITEMS.has(s)).sort()); // today: those with items
    const missingOne = ids(earnedItems(masteryOf(ALL_SKILLS.slice(1)), new Set())); // 7 of 8
    expect(missingOne).not.toContain("sticker.land.jungle"); // not yet
    const all = ids(earnedItems(masteryOf(ALL_SKILLS), new Set())); // all 8
    expect(all).toContain("sticker.land.jungle"); // the land sticker
    expect(all).toContain("background.jungle_map"); // the whole map
  });

  it("unlocks skill-count milestones as the total grows, whichever skills they are", () => {
    expect(isRuleMet({ type: "skillsMasteredCount", count: 3 }, new Set(["a", "b"]))).toBe(false); // 2 is short of 3
    expect(isRuleMet({ type: "skillsMasteredCount", count: 3 }, new Set(["a", "b", "c"]))).toBe(true); // 3 reaches 3
    const four = ids(earnedItems(masteryOf(ALL_SKILLS.slice(0, 4)), new Set())); // any 4 skills
    expect(four).toContain("theme.starry_night"); // the 4-skill theme
    expect(four).not.toContain("theme.festival"); // the 6-skill theme waits
  });

  it("never returns what is already owned, and never returns always-owned items", () => {
    const m = masteryOf(ALL_SKILLS); // everything mastered
    const everything = earnedItems(m, new Set()); // all earnable items
    expect(everything.some((r) => r.rule.type === "alwaysOwned")).toBe(false); // free items need no award
    expect(earnedItems(m, new Set(ids(everything)))).toEqual([]); // once owned, nothing new
  });

  it("never revokes: owned items stay available when mastery later drops", () => {
    const owned = new Set(ids(earnedItems(masteryOf(ALL_SKILLS), new Set()))); // earn everything once
    const after = earnedItems(masteryOf([]), owned); // mastery decays to nothing
    expect(after).toEqual([]); // nothing new, and the engine has no way to remove anything
    for (const id of owned) expect(isAvailable(rewardById(id)!, owned)).toBe(true); // every owned item is still choosable
  });

  it("treats unknown or charted places and lands as never helped", () => {
    expect(placeSkills("no_such_place")).toEqual([]); // unknown place
    expect(placeSkills("toucan_treetops")).toEqual([]); // a charted Jungle area counts toward nothing
    expect(placeSkills("jaguar_rocks", EVERY_SKILL)).toEqual(["number_sense.subitize", "number_sense.one_more_less", "number_sense.compare_numerals"]); // opened with Wave 1a: it counts
    expect(landSkills("no_such_land")).toEqual([]); // unknown land
    expect(isRuleMet({ type: "placeHelped", place: "no_such_place" }, new Set(ALL_SKILLS))).toBe(false); // nothing to help
    expect(isRuleMet({ type: "landHelped", land: "no_such_land" }, new Set(ALL_SKILLS))).toBe(false); // nothing to help
  });

  it("only adds: the newly earned list grows monotonically as mastery grows", () => {
    let owned = new Set<string>(); // nothing owned at the start
    for (let n = 1; n <= ALL_SKILLS.length; n++) {
      const fresh = earnedItems(masteryOf(ALL_SKILLS.slice(0, n)), owned, REWARD_CATALOGUE, EVERY_SKILL); // master one more skill, every skill playable
      for (const r of fresh) expect(owned.has(r.id)).toBe(false); // each award is new
      owned = new Set([...owned, ...ids(fresh)]); // persist the award
    }
    const earnable = REWARD_CATALOGUE.filter((r) => r.rule.type !== "alwaysOwned"); // everything that can be earned
    expect([...owned].sort()).toEqual(ids(earnable).sort()); // once every skill has items, mastering them all earns the whole catalogue
  });

  it("asks a place and the land only for the skills that have something to play", () => {
    // Today: a place's goal is exactly its skills that some item trains.
    for (const r of REGIONS) expect(placeSkills(r.id), r.id).toEqual(r.skills.filter((s) => SKILLS_WITH_ITEMS.has(s)));
    // Before any Wave 1a items (the eight first skills playable): a save with those eight keeps every
    // place reward it earned before, and the Jungle; the two new places, with nothing to play, ask nothing.
    const before = new Set(FIRST_EIGHT);
    const eight = ids(earnedItems(masteryOf(FIRST_EIGHT), new Set(), REWARD_CATALOGUE, before));
    for (const id of ["sticker.place.number_meadow", "sticker.place.fact_forest", "sticker.place.place_valley", "sticker.place.balance_bay", "sticker.land.jungle", "background.jungle_map"]) {
      expect(eight, id).toContain(id);
    }
    expect(eight).not.toContain("sticker.place.jaguar_rocks"); // nothing to play there yet
    expect(eight).not.toContain("sticker.place.hammock_hollow");
    // Wave 1a integrated: Quick looks still has no items, so it never blocks Jaguar Rocks or the Jungle.
    const allButQuickLooks = ALL_SKILLS.filter((s) => s !== "number_sense.subitize");
    const fresh = ids(earnedItems(masteryOf(allButQuickLooks), new Set(), REWARD_CATALOGUE, WAVE_1A));
    expect(fresh).toContain("sticker.place.jaguar_rocks"); // one more, one less and comparing numbers are enough
    expect(fresh).toContain("sticker.land.jungle"); // and the whole Jungle can be helped
    expect(fresh).not.toContain("peeka"); // the Quick looks Mathling still waits for its skill
    // A skill with items blocks its place until mastered: the eight-skill save misses count_sequence.
    const old = ids(earnedItems(masteryOf(FIRST_EIGHT), new Set(), REWARD_CATALOGUE, WAVE_1A));
    expect(old).not.toContain("sticker.place.number_meadow");
  });

  it("reads the stamps a child keeps from the place and land rewards they own", () => {
    const kept = stampsKept(new Set(["sticker.place.number_meadow", "background.fact_forest", "sticker.land.jungle", "tally", "sticker.skill.tally", "no_such_item"]));
    expect([...kept.places].sort()).toEqual(["fact_forest", "number_meadow"]); // a thank-you sticker or a place's background
    expect([...kept.lands]).toEqual(["jungle"]); // the land sticker
    expect(stampsKept(new Set(["background.jungle_map"])).lands).toEqual(new Set(["jungle"])); // the whole map says the same
    const none = stampsKept(new Set()); // nothing owned
    expect(none.places.size + none.lands.size).toBe(0); // nothing kept
  });
});
