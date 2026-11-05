import { describe, it, expect } from "vitest";
import { initBkt, updateBkt, isMastered, rightAnswersToMaster, type BktState } from "./bkt";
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

  it("a wrong answer never increases pKnown across the prior range", () => {
    for (const p of [0.0, 0.05, 0.1, 0.15, 0.2, 0.5, 0.9]) {
      const after = updateBkt({ pKnown: p }, false);
      expect(after.pKnown).toBeLessThanOrEqual(p + 1e-9);
    }
  });

  it("a correct answer never decreases pKnown across the prior range", () => {
    for (const p of [0.0, 0.2, 0.5, 0.9]) {
      const after = updateBkt({ pKnown: p }, true);
      expect(after.pKnown).toBeGreaterThanOrEqual(p - 1e-9);
    }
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

  it("counts the right answers in a row a skill needs to reach mastery from its prior, by the guess", () => {
    const withGuess = (pGuess: number) => rightAnswersToMaster({ ...BKT_DEFAULTS, pGuess });
    expect(withGuess(0.1)).toBe(2); // a built answer
    expect(withGuess(1 / 3)).toBe(4); // a three-way choice
    expect(withGuess(0.5)).toBe(6); // Count On From the Bigger's start
    expect(rightAnswersToMaster()).toBe(3); // the default guess, 0.2
    // The count is exact: one answer fewer is still under the threshold.
    let state: BktState = initBkt({ ...BKT_DEFAULTS, pGuess: 0.5 });
    for (let i = 0; i < 5; i++) state = updateBkt(state, true, { ...BKT_DEFAULTS, pGuess: 0.5 });
    expect(isMastered(state)).toBe(false);
    expect(rightAnswersToMaster({ ...BKT_DEFAULTS, pTransit: 0, pGuess: 1 - BKT_DEFAULTS.pSlip })).toBe(Number.POSITIVE_INFINITY); // a guess as likely as knowing it
    expect(rightAnswersToMaster({ ...BKT_DEFAULTS, pInit: MASTERY_THRESHOLD })).toBe(0);
  });
});
