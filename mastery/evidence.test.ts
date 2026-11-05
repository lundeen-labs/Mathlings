import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { MASTERY_THRESHOLD } from "../core/constants";
import { gatedPKnown, rangeShown, rungCost, skillLadders, solvedFromAttempts } from "./evidence";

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
const solved = (...ids: number[]) =>
  solvedFromAttempts(ids.map((n) => ({ activityId: `t:${n}`, skills: ["number_sense.count"] as const, correct: true })));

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
    expect(rungCost(items[3], s, ladders)).toBeLessThan(rungCost(items[0], s, ladders));
  });

  it("climbs a skill only on the items that name it first, unless no item does", () => { // a skill climbs only the items that name it first, unless none does
    const base = { type: "compare_quantity", a: 1, b: 2, cpa: "concrete", promptAudio: "a" }; // any compare item
    const pool = [ // a small pool of compare and join items
      { ...base, id: "c:1", skills: ["number_sense.compare"] }, // compare is the main skill
      { ...base, id: "c:2", skills: ["number_sense.compare"] }, // compare is the main skill
      { ...base, id: "n:1", skills: ["number_sense.compare_numerals", "number_sense.compare"] }, // compare is only the second skill
      { ...base, id: "j:1", skills: ["operations.join_separate_10", "operations.story_problems_10"] }, // story problems is never first
    ] as Activity[]; // treat the pool as activities
    const l = skillLadders(pool); // the ladders
    expect(l.get("number_sense.compare")).toEqual(["c:1", "c:2"]); // the numerals item is not compare's hardest rung
    expect(l.get("number_sense.compare_numerals")).toEqual(["n:1"]); // it climbs its own skill
    expect(l.get("operations.story_problems_10")).toEqual(["j:1"]); // a skill no item names first climbs every item that practises it
  });
});
