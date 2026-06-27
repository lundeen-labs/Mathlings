import { describe, it, expect } from "vitest";
import { initFact, reviewFact, factRetrievability, dueFacts } from "./facts";
import { DSR_DEFAULTS } from "../core/constants";

const T0 = 1_000_000_000_000;
const DAY = 86_400_000;

describe("DSR fact scheduler (FSRS-lite)", () => {
  it("init makes a fact due immediately at the default difficulty/stability", () => {
    const f = initFact("fact:7+6", T0);
    expect(f.dueAt).toBe(T0);
    expect(f.difficulty).toBe(DSR_DEFAULTS.defaultDifficulty);
    expect(f.stability).toBe(DSR_DEFAULTS.initStability);
    expect(f.reps).toBe(0);
  });

  it("a correct review grows stability and schedules further out", () => {
    const f0 = initFact("f", T0);
    const f1 = reviewFact(f0, true, T0);
    expect(f1.reps).toBe(1);
    expect(f1.stability).toBeGreaterThan(f0.stability);
    expect(f1.dueAt).toBeGreaterThan(T0);
    // difficulty eases downward on success.
    expect(f1.difficulty).toBeLessThan(f0.difficulty);
  });

  it("consecutive correct reviews produce strictly growing intervals", () => {
    let f = initFact("f", T0);
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      const prevDue = f.dueAt;
      f = reviewFact(f, true, f.dueAt);
      intervals.push(f.dueAt - prevDue);
    }
    for (let i = 1; i < intervals.length; i++) {
      expect(intervals[i]).toBeGreaterThan(intervals[i - 1]);
    }
  });

  it("a lapse shrinks stability, schedules soon, and raises difficulty", () => {
    let f = reviewFact(initFact("f", T0), true, T0);
    f = reviewFact(f, true, f.dueAt);
    const beforeStability = f.stability;
    const beforeDifficulty = f.difficulty;
    const lapsed = reviewFact(f, false, f.dueAt);
    expect(lapsed.stability).toBeLessThan(beforeStability);
    expect(lapsed.difficulty).toBeGreaterThan(beforeDifficulty);
    expect(lapsed.dueAt - f.dueAt).toBeLessThan(beforeStability * DAY);
  });

  it("difficulty mean-reverts — repeated lapses never pin it at the max, recovery resumes growth (no SM-2 ease hell)", () => {
    let f = initFact("f", T0);
    // Hammer it with lapses.
    for (let i = 0; i < 6; i++) f = reviewFact(f, false, f.dueAt);
    expect(f.difficulty).toBeLessThanOrEqual(DSR_DEFAULTS.maxDifficulty);
    const postLapseInterval = f.stability;

    // Now recover with successes — stability must climb back well above the
    // collapsed post-lapse value (SM-2 would stay trapped at a tiny interval).
    for (let i = 0; i < 5; i++) f = reviewFact(f, true, f.dueAt);
    expect(f.difficulty).toBeLessThan(DSR_DEFAULTS.maxDifficulty); // reverted off the cap
    expect(f.stability).toBeGreaterThan(postLapseInterval * 2);
  });

  it("stability never drops below the floor", () => {
    let f = initFact("f", T0);
    for (let i = 0; i < 10; i++) f = reviewFact(f, false, f.dueAt);
    expect(f.stability).toBeGreaterThanOrEqual(DSR_DEFAULTS.minStability);
  });

  it("retrievability is ~target at one stability period out and decays after", () => {
    const f = reviewFact(initFact("f", T0), true, T0);
    const oneStabilityLater = f.lastReviewedAt + f.stability * DAY;
    expect(factRetrievability(f, oneStabilityLater)).toBeCloseTo(DSR_DEFAULTS.targetRetention, 2);
    expect(factRetrievability(f, oneStabilityLater + 30 * DAY)).toBeLessThan(DSR_DEFAULTS.targetRetention);
  });

  it("dueFacts returns only facts due at or before now", () => {
    const due = initFact("due", T0);
    const later = reviewFact(initFact("later", T0), true, T0); // scheduled into the future
    expect(dueFacts([due, later], T0).map((f) => f.factId)).toEqual(["due"]);
  });
});
