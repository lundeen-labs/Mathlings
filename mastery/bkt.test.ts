import { describe, it, expect } from "vitest";
import { initBkt, updateBkt, isMastered, type BktState } from "./bkt";
import { BKT_DEFAULTS, MASTERY_THRESHOLD } from "../core/constants";

describe("BKT", () => {
  it("init uses the prior", () => {
    expect(initBkt().pKnown).toBeCloseTo(BKT_DEFAULTS.pInit, 10);
  });

  it("a correct answer raises pKnown", () => {
    const before = initBkt();
    const after = updateBkt(before, true);
    expect(after.pKnown).toBeGreaterThan(before.pKnown);
  });

  it("an incorrect answer lowers the knowledge estimate relative to a correct one", () => {
    const start = initBkt();
    const afterRight = updateBkt(start, true);
    const afterWrong = updateBkt(start, false);
    expect(afterWrong.pKnown).toBeLessThan(afterRight.pKnown);
  });

  it("repeated correct answers cross the mastery threshold", () => {
    let state: BktState = initBkt();
    for (let i = 0; i < 25; i++) state = updateBkt(state, true);
    expect(isMastered(state)).toBe(true);
    expect(state.pKnown).toBeGreaterThanOrEqual(MASTERY_THRESHOLD);
  });

  it("pKnown stays within [0,1]", () => {
    let state = initBkt();
    for (const correct of [true, false, true, true, false]) {
      state = updateBkt(state, correct);
      expect(state.pKnown).toBeGreaterThanOrEqual(0);
      expect(state.pKnown).toBeLessThanOrEqual(1);
    }
  });
});
