import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { MASTERY_THRESHOLD } from "../core/constants";
import { kindKey, rangeBand } from "../core/kind";
import { CONTENT } from "../content/index";
import { gatedPKnown, kindLadders, rangeShown, rungCost, skillLadders, solvedFromAttempts } from "./evidence";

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

  it("climbs each kind's ladder by that kind's own solved items", () => {
    const pool = [...items, line(1, 2), line(2, 3), line(3, 4), line(4, 5)];
    const kinds = kindLadders(skillLadders(pool), pool);
    const s = solved(1, 2, 3); // three ten-frames solved: the ten-frame ladder is at its top
    expect(rungCost(items[8], s, kinds)).toBeLessThan(rungCost(items[3], s, kinds));
    // The number line has nothing solved, so it starts on its own lowest rung, not at the top.
    const lines = pool.slice(9);
    expect(rungCost(lines[0], s, kinds)).toBeLessThan(rungCost(lines[3], s, kinds));
    expect(rungCost(lines[0], s, kinds)).toBe(0);
  });

  it("on the floor (the on-ramp) the target stays on the lowest rung whatever is solved", () => {
    const s = solved(1, 2, 3, 4);
    expect(rungCost(items[4], s, byKind, true)).toBeLessThan(rungCost(items[8], s, byKind, true)); // the unsolved low rung leads
    expect(rungCost(items[8], s, byKind)).toBeLessThan(rungCost(items[4], s, byKind)); // off the floor the ladder has climbed
  });

  it("a guided attempt (the guide demonstrated it first) is not solved evidence", () => {
    const s = solvedFromAttempts([
      { activityId: "t:1", skills: ["number_sense.count"], correct: true, guided: true },
      { activityId: "t:2", skills: ["number_sense.count"], correct: true },
    ]);
    expect([...(s.get("number_sense.count") ?? [])]).toEqual(["t:2"]);
  });
});
