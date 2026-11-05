import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { MASTERY_THRESHOLD } from "../core/constants";
import { kindKey, rangeBand } from "../core/kind";
import { CONTENT } from "../content/index";
import { facetLookup } from "../content/kinds";
import { COUNT_ON_LADDER, countOnItem } from "../player/wave1bSamples";
import {
  countsAs,
  gatedPKnown,
  inefficientRight,
  kindLadders,
  kindsReachingRange,
  MASTERY_OWN_ITEMS,
  rangeShown,
  REACH_COST,
  reachCost,
  rungCost,
  skillLadders,
  skillsShownBy,
  solvedFromAttempts,
  STRATEGY_EVIDENCE,
} from "./evidence";

const items = Array.from({ length: 9 }, (_, i) => ({
  id: `t:${i + 1}`,
  type: "ten_frame_build",
  target: i + 1,
  frames: 1,
  skills: ["number_sense.count"],
  cpa: "concrete",
  promptAudio: "a",
})) as Activity[];
const ladders = skillLadders(items);
const byKind = kindLadders(ladders, items);
const solved = (...ids: number[]) =>
  solvedFromAttempts(ids.map((n) => ({ activityId: `t:${n}`, skills: ["number_sense.count"] as const, correct: true })));

/** A number-line count item, a different kind of the same skill. */
const line = (n: number, target: number): Activity => ({
  id: `l:${n}`,
  type: "number_line_jump",
  start: 0,
  target,
  step: target,
  skills: ["number_sense.count"],
  cpa: "concrete",
  promptAudio: "a",
});

describe("mastery evidence", () => {
  it("three right answers on the easiest items are not range", () => {
    expect(rangeShown("number_sense.count", solved(1, 2, 1), ladders)).toBe(false);
  });

  it("four different items reaching the hardest third are range", () => {
    expect(rangeShown("number_sense.count", solved(1, 3, 6, 9), ladders)).toBe(true);
    expect(rangeShown("number_sense.count", solved(1, 2, 3, 4), ladders)).toBe(false);
  });

  it("needs two right answers on a kind that masters the skill, the hardest-third one among them", () => {
    const range = solved(1, 3, 6, 9); // the hardest third is t:6 to t:9
    const own = (...ids: string[]) => (_s: string, id: string) => ids.includes(id);
    expect(rangeShown("number_sense.count", range, ladders, () => false)).toBe(false); // every answer from a supporting kind
    // Fix-verify, 2026-11-05: one answer of its own beside three supporting ones was enough before.
    expect(rangeShown("number_sense.count", range, ladders, own("t:3", "t:8"))).toBe(false);
    expect(rangeShown("number_sense.count", range, ladders, own("t:9", "t:8"))).toBe(false); // the hard one alone is still one
    expect(rangeShown("number_sense.count", range, ladders, own("t:9"))).toBe(true); // a ladder with one item of its own asks for one
    expect(rangeShown("number_sense.count", range, ladders, own("t:1", "t:3"))).toBe(false); // the hardest third came from a supporting kind
    expect(rangeShown("number_sense.count", range, ladders, own("t:3", "t:9"))).toBe(true);
    expect(MASTERY_OWN_ITEMS).toBe(2);
    expect(rangeShown("number_sense.count", solved(1, 2, 3, 4), ladders, () => true)).toBe(false); // and range is still range
  });

  it("knows which skills a pool can master: a skill the pool only supports is left out", () => {
    // Frames 1 to 3 train counting on their own; the lines train counting too, as a supporting kind.
    const pool = [items[0], items[1], items[2], line(1, 7), line(2, 8), line(3, 9), line(4, 10)];
    const ladder = skillLadders(pool);
    const isFrame = (_s: string, id: string) => id.startsWith("t:");
    expect([...skillsShownBy(pool, ladder)]).toEqual(["number_sense.count"]); // without `masters` any four reaching the top
    expect([...skillsShownBy(pool, ladder, isFrame)]).toEqual([]); // the frames never reach the hardest third
    expect([...kindsReachingRange(ladder, pool, isFrame).get("number_sense.count")!]).toEqual([]);
    const isLine = (_s: string, id: string) => id.startsWith("l:");
    expect([...skillsShownBy(pool, ladder, isLine)]).toEqual(["number_sense.count"]);
  });

  it("keeps the reach cost while the hardest third is solved only on a supporting kind", () => {
    // Ladder t:1 t:2 t:3 l:1 l:2 l:3 l:4, hardest third l:2 to l:4; the frames and l:1, l:2 master counting.
    const pool = [items[0], items[1], items[2], line(1, 7), line(2, 8), line(3, 9), line(4, 10)];
    const ladder = skillLadders(pool);
    const masters = (_s: string, id: string) => id.startsWith("t:") || id === "l:1" || id === "l:2";
    const reaching = kindsReachingRange(ladder, pool, masters);
    expect([...reaching.get("number_sense.count")!]).toEqual(["number_line_jump:default"]);
    const right = (...ids: string[]) => solvedFromAttempts(ids.map((activityId) => ({ activityId, skills: ["number_sense.count"] as const, correct: true })));
    expect(reachCost(items[2], right("t:1", "l:4"), ladder, reaching, new Set(), masters)).toBe(REACH_COST); // l:4 is a supporting kind's
    expect(reachCost(items[2], right("t:1", "l:4"), ladder, reaching, new Set())).toBe(0); // without `masters` any answer counts
    expect(reachCost(items[2], right("t:1", "l:2"), ladder, reaching, new Set(), masters)).toBe(0);
  });

  it("holds P(known) just under the threshold until the range is shown, and never un-masters", () => {
    expect(gatedPKnown(0.9, 0.98, false)).toBeLessThan(MASTERY_THRESHOLD);
    expect(gatedPKnown(0.9, 0.98, true)).toBe(0.98);
    expect(gatedPKnown(0.97, 0.98, false)).toBe(0.98);
  });

  it("ranks the next rung up the ladder ahead of the solved easiest item", () => {
    const s = solved(1);
    expect(rungCost(items[3], s, byKind)).toBeLessThan(rungCost(items[0], s, byKind));
  });

  it("sorts each skill's ladder by range band, keeping the authored order inside a band", () => {
    // A 20-band item authored first and a 5-band item authored last: the easy one leads the ladder.
    const pool = [line(1, 18), line(2, 3), line(3, 9), line(4, 4)];
    expect(skillLadders(pool).get("number_sense.count")).toEqual(["l:2", "l:4", "l:3", "l:1"]);
    // Over the real content every ladder is non-decreasing in band.
    for (const [skill, ids] of skillLadders(CONTENT)) {
      const bands = ids.map((id) => rangeBand(CONTENT.find((c) => c.id === id)!));
      expect(bands, skill).toEqual([...bands].sort((a, b) => a - b));
    }
  });

  it("interleaves the kinds of one band, so a kind appended later shares the hardest third", () => {
    // Six number lines then three ten-frames, all in the 10 band. Authored order alone would put the
    // three ten-frames at the end and the lines' hardest items out of the hardest third.
    const lines = [line(1, 6), line(2, 7), line(3, 8), line(4, 9), line(5, 10), line(6, 10)];
    const frames = [6, 8, 10].map((target, i) => ({ ...items[0], id: `f:${i + 1}`, target })) as Activity[];
    const pool = [...lines, ...frames];
    const ladder = skillLadders(pool).get("number_sense.count")!;
    // Lines sit at 1/12, 3/12 ... 11/12 of their run, frames at 1/6, 3/6, 5/6.
    expect(ladder).toEqual(["l:1", "f:1", "l:2", "l:3", "f:2", "l:4", "l:5", "f:3", "l:6"]);
    // Each kind keeps its own authored order.
    expect(ladder.filter((id) => id.startsWith("l:"))).toEqual(lines.map((a) => a.id));
    // Both kinds can show the hardest third (index 5 on).
    expect([...kindsReachingRange(skillLadders(pool), pool).get("number_sense.count")!].sort()).toEqual([
      "number_line_jump:default",
      "ten_frame_build:default",
    ]);
    // Over the real content, Lily Pond's own Make Ten boards can show making ten's range, although Under
    // the Leaf's and Coconut Spill's whole-10 items (authored after them, in the same band) train it too.
    const real = skillLadders(CONTENT);
    expect(kindsReachingRange(real, CONTENT).get("fluency.make_ten")).toContain("make_ten:default");
  });

  it("climbs an item that trains two skills by the area's own skill when it is given", () => {
    // Four lines, each training comparing numerals and comparing. Comparing has climbed to the top
    // (three right answers); comparing numerals has not started.
    const both = [2, 4, 6, 8].map((t, i) => ({ ...line(i + 1, t), skills: ["number_sense.compare_numerals", "number_sense.compare"] })) as Activity[];
    const kinds = kindLadders(skillLadders(both), both);
    const s = solvedFromAttempts(["x:1", "x:2", "x:3"].map((id) => ({ activityId: id, skills: ["number_sense.compare"] as const, correct: true })));
    const [bottom, , , top] = both;
    // Measured for both skills, the two heights pull opposite ways and the rungs tie.
    expect(rungCost(top, s, kinds)).toBeCloseTo(rungCost(bottom, s, kinds), 12);
    // Measured for the area's skill (comparing, at Banana Grove), the top rung leads.
    const area = { skills: new Set(["number_sense.compare"]) };
    expect(rungCost(top, s, kinds, area)).toBe(0);
    expect(rungCost(bottom, s, kinds, area)).toBeGreaterThan(0);
    // An item with none of the area's skills is measured for all of its own.
    const elsewhere = { skills: new Set(["number_sense.count"]) };
    expect(rungCost(top, s, kinds, elsewhere)).toBe(rungCost(top, s, kinds));
  });

  it("builds the kind ladders from the band-sorted skill ladder, one ladder per kind", () => {
    const pool = [...items.slice(0, 3), line(1, 18), line(2, 3)];
    const kinds = kindLadders(skillLadders(pool), pool).get("number_sense.count")!;
    expect([...kinds.keys()].sort()).toEqual(["number_line_jump:default", "ten_frame_build:default"]);
    expect(kinds.get("number_line_jump:default")!.ids).toEqual(["l:2", "l:1"]); // band order, not authored order
    expect(kinds.get("ten_frame_build:default")!.ids).toEqual(["t:1", "t:2", "t:3"]);
    // Over the real content, every kind ladder is its kind's items in the skill ladder's order.
    const real = kindLadders(skillLadders(CONTENT), CONTENT);
    for (const [skill, perKind] of real) {
      const skillOrder = skillLadders(CONTENT).get(skill)!;
      for (const [kind, ladder] of perKind) {
        expect(ladder.ids, `${skill} ${kind}`).toEqual(skillOrder.filter((id) => kindKey(CONTENT.find((c) => c.id === id)!) === kind));
      }
    }
  });

  it("climbs by the skill's right answers of any kind, on the ladder of the kind being played", () => {
    const pool = [...items, line(1, 2), line(2, 3), line(3, 4), line(4, 5)];
    const kinds = kindLadders(skillLadders(pool), pool);
    const s = solved(1, 2, 3); // three ten-frames solved: the skill is at the top of its climb
    expect(rungCost(items[8], s, kinds)).toBeLessThan(rungCost(items[3], s, kinds));
    // The number line, once played, is climbed to the same height: its top rung, not its first.
    const lines = pool.slice(9);
    expect(rungCost(lines[3], s, kinds)).toBe(0);
    expect(rungCost(lines[3], s, kinds)).toBeLessThan(rungCost(lines[0], s, kinds));
    // Halfway up (two of the three right answers it takes), the target is two thirds of the way up.
    const half = solved(1, 2);
    expect(rungCost(lines[2], half, kinds)).toBe(0); // round(2/3 * 3) = rung 2
  });

  it("a kind never played starts on its easiest item, the one its demonstration shows", () => {
    const pool = [...items, line(1, 2), line(2, 3), line(3, 4), line(4, 5)];
    const kinds = kindLadders(skillLadders(pool), pool);
    const lines = pool.slice(9);
    const s = solved(1, 2, 3);
    expect(rungCost(lines[0], s, kinds, { fresh: true })).toBe(0);
    expect(rungCost(lines[0], s, kinds, { fresh: true })).toBeLessThan(rungCost(lines[3], s, kinds, { fresh: true }));
  });

  it("on the floor (the on-ramp) the target stays on the lowest rung whatever is solved", () => {
    const s = solved(1, 2, 3, 4);
    expect(rungCost(items[4], s, byKind, { floor: true })).toBeLessThan(rungCost(items[8], s, byKind, { floor: true })); // the unsolved low rung leads
    expect(rungCost(items[8], s, byKind)).toBeLessThan(rungCost(items[4], s, byKind)); // off the floor the ladder has climbed
  });

  it("reads the hardest third by position on the band-sorted ladder, so the easy end of a wide band is no range", () => {
    // Three 5-band lines then six 10-band ones: the hardest third starts at index 5 (floor(8 * 2 / 3)).
    // l:4 is a 10-band item at index 3, so solving the first four items is not range; l:6 at index 5 is.
    const mixed = [line(1, 1), line(2, 2), line(3, 3), line(4, 6), line(5, 7), line(6, 8), line(7, 9), line(8, 10), line(9, 6)];
    const mixedLadder = skillLadders(mixed);
    const ids = (...list: string[]) => solvedFromAttempts(list.map((id) => ({ activityId: id, skills: ["number_sense.count"] as const, correct: true })));
    expect(mixedLadder.get("number_sense.count")!.indexOf("l:4")).toBe(3);
    expect(rangeShown("number_sense.count", ids("l:1", "l:2", "l:3", "l:4"), mixedLadder)).toBe(false);
    expect(rangeShown("number_sense.count", ids("l:1", "l:2", "l:3", "l:6"), mixedLadder)).toBe(true);
  });

  it("over the real content, building 11, 12, 13 and 14 right on the first try is not the teen range", () => {
    const real = skillLadders(CONTENT);
    const teen = real.get("place_value.teen")!;
    const low = ["ten_frame_build:11", "ten_frame_build:12", "ten_frame_build:13", "ten_frame_build:14"];
    for (const id of low) expect(teen, id).toContain(id);
    const s = solvedFromAttempts(low.map((id) => ({ activityId: id, skills: ["place_value.teen"] as const, correct: true })));
    expect(rangeShown("place_value.teen", s, real)).toBe(false);
    // The same three and the ladder's last item are range.
    const top = teen[teen.length - 1];
    const t = solvedFromAttempts([...low.slice(0, 3), top].map((id) => ({ activityId: id, skills: ["place_value.teen"] as const, correct: true })));
    expect(rangeShown("place_value.teen", t, real)).toBe(true);
  });

  it("prefers a kind that can show the hardest third once a skill is under way and still lacks it", () => {
    // Ten-frames only to 3; the number line reaches 10 (the hardest third starts at index 4, l:2).
    // After one right answer the ten-frame pays.
    const pool = [items[0], items[1], items[2], line(1, 2), line(2, 9), line(3, 10), line(4, 8)];
    const ladder = skillLadders(pool);
    const reaching = kindsReachingRange(ladder, pool);
    expect([...reaching.get("number_sense.count")!]).toEqual(["number_line_jump:default"]);
    const none = new Set<string>();
    expect(reachCost(items[2], solved(), ladder, reaching, none)).toBe(0); // nothing solved yet: the first item is free
    expect(reachCost(items[2], solved(1), ladder, reaching, none)).toBe(REACH_COST);
    expect(reachCost(pool[4], solved(1), ladder, reaching, none)).toBe(0); // the number line can show the range
    const shown = solvedFromAttempts([{ activityId: "l:2", skills: ["number_sense.count"], correct: true }]);
    expect(reachCost(items[2], shown, ladder, reaching, none)).toBe(0); // the hard item is already solved
    expect(reachCost(items[2], solved(1), ladder, reaching, new Set(["number_sense.count"]))).toBe(0); // mastered
  });

  it("a kind's demonstration rung is its first item that makes a real example, rung 0 without a rule", () => {
    const pool = [...items, line(1, 1), line(2, 2), line(3, 3)];
    const sk = skillLadders(pool);
    expect(kindLadders(sk, pool).get("number_sense.count")!.get("ten_frame_build:default")!.demo).toBe(0);
    const atLeastTwo = (a: Activity) => a.type !== "ten_frame_build" || a.target >= 2;
    const kinds = kindLadders(sk, pool, atLeastTwo).get("number_sense.count")!;
    expect(kinds.get("ten_frame_build:default")!.demo).toBe(1); // t:2
    expect(kinds.get("number_line_jump:default")!.demo).toBe(0); // the rule passes every line
    // A rule nothing passes falls back to rung 0.
    expect(kindLadders(sk, pool, () => false).get("number_sense.count")!.get("ten_frame_build:default")!.demo).toBe(0);
    // A fresh kind targets its demonstration rung, ahead of the floor.
    const byDemo = kindLadders(sk, pool, atLeastTwo);
    expect(rungCost(items[1], solved(), byDemo, { fresh: true })).toBe(0);
    expect(rungCost(items[1], solved(), byDemo, { fresh: true })).toBeLessThan(rungCost(items[0], solved(), byDemo, { fresh: true }));
    expect(rungCost(items[1], solved(), byDemo, { fresh: true, floor: true })).toBe(0);
  });

  it("a guided attempt (the guide demonstrated it first) is not solved evidence", () => {
    const s = solvedFromAttempts([
      { activityId: "t:1", skills: ["number_sense.count"], correct: true, guided: true },
      { activityId: "t:2", skills: ["number_sense.count"], correct: true },
    ]);
    expect([...(s.get("number_sense.count") ?? [])]).toEqual(["t:2"]);
  });
});

/** Contract wave-1b.md E14, E16 (f): the strategy rule, in one place. */
describe("strategy evidence (Count On From the Bigger)", () => {
  const COUNT = "fluency.count_on";
  const ADD = "fluency.add_within_20";
  const item = countOnItem(2, 7);

  it("names counting on's rule: only from the bigger addend, or straight onto the sum", () => {
    expect(STRATEGY_EVIDENCE).toEqual({ "number_line_jump:count_on": { skill: COUNT, efficient: ["count_on.from-bigger", "count_on.direct"] } });
  });

  it("an inefficient right answer is a miss for counting on and a success for adding within 20", () => {
    for (const s of ["count_on.from-bigger", "count_on.direct"]) {
      expect(countsAs(item, COUNT, true, s), s).toBe(true);
      expect(countsAs(item, ADD, true, s), s).toBe(true);
    }
    for (const s of ["count_on.started-smaller", "count_on.counted-all", "count_on.other-start", undefined]) {
      expect(countsAs(item, COUNT, true, s), String(s)).toBe(false); // a missing strategy is inefficient
      expect(countsAs(item, ADD, true, s), String(s)).toBe(true);
      expect(inefficientRight(item, true, s), String(s)).toBe(true);
    }
    expect(countsAs(item, COUNT, false, "count_on.from-bigger")).toBe(false); // a wrong sum is a miss either way
    expect(countsAs(item, ADD, false, "count_on.from-bigger")).toBe(false);
    expect(inefficientRight(item, false, "count_on.started-smaller")).toBe(false); // only a right answer counts the slow way
    expect(inefficientRight(item, true, "count_on.from-bigger")).toBe(false);
  });

  it("every other kind is judged by correctness alone, whatever strategy it carries", () => {
    for (const a of CONTENT.slice(0, 50)) {
      for (const s of a.skills) {
        expect(countsAs(a, s, true, "count_on.started-smaller"), a.id).toBe(true);
        expect(countsAs(a, s, false), a.id).toBe(false);
      }
      expect(inefficientRight(a, true), a.id).toBe(false);
    }
  });

  it("solvedFromAttempts judges each logged attempt by its strategy when it knows the items", () => {
    const itemById = new Map(COUNT_ON_LADDER.map((a) => [a.id, a] as const));
    const [a, b, c] = COUNT_ON_LADDER;
    const log = [
      { activityId: a.id, skills: a.skills, correct: true, strategy: "count_on.from-bigger" },
      { activityId: b.id, skills: b.skills, correct: true, strategy: "count_on.started-smaller" },
      { activityId: c.id, skills: c.skills, correct: true }, // no strategy traced: inefficient
    ];
    const judged = solvedFromAttempts(log, itemById);
    expect([...(judged.get(COUNT) ?? [])]).toEqual([a.id]);
    expect([...(judged.get(ADD) ?? [])]).toEqual([a.id, b.id, c.id]);
    // Without the items (or for an item no longer in the content) every right answer counts, as before strategies.
    expect([...(solvedFromAttempts(log).get(COUNT) ?? [])]).toEqual([a.id, b.id, c.id]);
  });
});

/** Contract wave-1b.md E24: a skill with facets needs one own solve in each. */
describe("range facets", () => {
  const COUNT = "fluency.count_on";
  const ladder = skillLadders(COUNT_ON_LADDER);
  const facetOf = facetLookup(COUNT_ON_LADDER);
  const solve = (...ids: string[]) => solvedFromAttempts(ids.map((activityId) => ({ activityId, skills: [COUNT], correct: true })));
  const smallerFirst = COUNT_ON_LADDER.filter((a) => a.start < (a.step ?? 0)).map((a) => a.id);
  const biggerFirst = COUNT_ON_LADDER.filter((a) => a.start > (a.step ?? 0)).map((a) => a.id);

  it("holds mastery back until every facet among the skill's own items is solved once", () => {
    const one = solve(...smallerFirst); // six right, the hardest third among them, but all written smaller first
    expect(rangeShown(COUNT, one, ladder)).toBe(true); // the four-item range alone is shown
    expect(rangeShown(COUNT, one, ladder, () => true, facetOf)).toBe(false);
    expect(rangeShown(COUNT, solve(...smallerFirst, biggerFirst[0]), ladder, () => true, facetOf)).toBe(true);
    expect(rangeShown(COUNT, solve(...smallerFirst, biggerFirst[0]), ladder, undefined, facetOf)).toBe(true);
    expect(rangeShown(COUNT, solve(...smallerFirst), ladder, undefined, facetOf)).toBe(false);
  });

  it("counts only the skill's own items towards a facet, and asks only for the facets they have", () => {
    const ownSmaller = (_: string, id: string) => smallerFirst.includes(id); // as if the bigger-first items only supported it
    expect(rangeShown(COUNT, solve(...smallerFirst), ladder, ownSmaller, facetOf)).toBe(true);
    // A skill without facets is unchanged by the lookup.
    expect(rangeShown("number_sense.count", solved(1, 3, 6, 9), ladders, () => true, facetOf)).toBe(true);
  });

  it("skillsShownBy passes the facets through: a pool holding one facet cannot show the skill", () => {
    const half = COUNT_ON_LADDER.filter((a) => smallerFirst.includes(a.id));
    expect(skillsShownBy(half, ladder, () => true).has(COUNT)).toBe(true);
    expect(skillsShownBy(half, ladder, () => true, facetOf).has(COUNT)).toBe(false);
    expect(skillsShownBy(COUNT_ON_LADDER, ladder, () => true, facetOf).has(COUNT)).toBe(true);
  });
});
