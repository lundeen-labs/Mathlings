import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { MASTERY_THRESHOLD } from "../core/constants";
import { kindKey, rangeBand } from "../core/kind";
import { CONTENT } from "../content/index";
import {
  gatedPKnown,
  kindLadders,
  kindsReachingRange,
  rangeShown,
  REACH_COST,
  reachCost,
  rungCost,
  skillLadders,
  solvedFromAttempts,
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

  it("with the bands, every item of the band where the hardest third starts counts as hard", () => {
    // Five 5-band lines then four 10-band ones: the hardest third starts at index 5 (floor(8 * 2 / 3)),
    // the first 10-band item. By position only the last three 10-band items would count.
    const pool = [line(1, 1), line(2, 2), line(3, 3), line(4, 4), line(5, 5), line(6, 6), line(7, 7), line(8, 8), line(9, 9)];
    const ladder = skillLadders(pool);
    const bands = new Map(pool.map((a) => [a.id, rangeBand(a)] as const));
    const s = solvedFromAttempts(["l:1", "l:2", "l:3", "l:6"].map((id) => ({ activityId: id, skills: ["number_sense.count"] as const, correct: true })));
    expect(rangeShown("number_sense.count", s, ladder)).toBe(true); // l:6 sits at index 5 itself
    const t = solvedFromAttempts(["l:1", "l:2", "l:3", "l:4"].map((id) => ({ activityId: id, skills: ["number_sense.count"] as const, correct: true })));
    expect(rangeShown("number_sense.count", t, ladder, bands)).toBe(false); // four 5-band items are no range
    // Three 5-band lines then six 10-band ones: the cut (index 5) falls inside the 10-band, so l:4, a
    // 10-band item at index 3, is hard by its band though not by its position.
    const mixed = [line(1, 1), line(2, 2), line(3, 3), line(4, 6), line(5, 7), line(6, 8), line(7, 9), line(8, 10), line(9, 6)];
    const mixedLadder = skillLadders(mixed);
    const mixedBands = new Map(mixed.map((a) => [a.id, rangeBand(a)] as const));
    const u = solvedFromAttempts(["l:1", "l:2", "l:3", "l:4"].map((id) => ({ activityId: id, skills: ["number_sense.count"] as const, correct: true })));
    expect(mixedLadder.get("number_sense.count")!.indexOf("l:4")).toBe(3);
    expect(rangeShown("number_sense.count", u, mixedLadder)).toBe(false);
    expect(rangeShown("number_sense.count", u, mixedLadder, mixedBands)).toBe(true);
  });

  it("prefers a kind that can show the hardest third once a skill is under way and still lacks it", () => {
    // Ten-frames only to 3; the number line reaches 10 (the hardest third starts at l:2, a 10-band item).
    // After one right answer the ten-frame pays.
    const pool = [items[0], items[1], items[2], line(1, 2), line(2, 9), line(3, 10), line(4, 8)];
    const ladder = skillLadders(pool);
    const bands = new Map(pool.map((a) => [a.id, rangeBand(a)] as const));
    const reaching = kindsReachingRange(ladder, pool, bands);
    expect([...reaching.get("number_sense.count")!]).toEqual(["number_line_jump:default"]);
    const none = new Set<string>();
    expect(reachCost(items[2], solved(), ladder, bands, reaching, none)).toBe(0); // nothing solved yet: the first item is free
    expect(reachCost(items[2], solved(1), ladder, bands, reaching, none)).toBe(REACH_COST);
    expect(reachCost(pool[4], solved(1), ladder, bands, reaching, none)).toBe(0); // the number line can show the range
    const shown = solvedFromAttempts([{ activityId: "l:2", skills: ["number_sense.count"], correct: true }]);
    expect(reachCost(items[2], shown, ladder, bands, reaching, none)).toBe(0); // the hard item is already solved
    expect(reachCost(items[2], solved(1), ladder, bands, reaching, new Set(["number_sense.count"]))).toBe(0); // mastered
  });

  it("a guided attempt (the guide demonstrated it first) is not solved evidence", () => {
    const s = solvedFromAttempts([
      { activityId: "t:1", skills: ["number_sense.count"], correct: true, guided: true },
      { activityId: "t:2", skills: ["number_sense.count"], correct: true },
    ]);
    expect([...(s.get("number_sense.count") ?? [])]).toEqual(["t:2"]);
  });
});
