import { describe, it, expect } from "vitest";
import {
  equilibriumSuccess,
  initLadder,
  levelProgress,
  pacingOffset,
  replayLadders,
  tierOf,
  updateLadder,
} from "./ladder";
import { ENDLESS_DEFAULTS, SUCCESS_BAND } from "../core/constants";
import type { Attempt } from "../core/types";

/** Deterministic PRNG (mulberry32) for the simulated learner. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("endless ladder (Kaernbach staircase)", () => {
  it("climbs a quarter tier per success and drops a whole tier per miss", () => {
    let s = initLadder(2);
    expect(tierOf(s)).toBe(2);
    for (let i = 0; i < 4; i += 1) s = updateLadder(s, true);
    expect(tierOf(s)).toBe(3); // four clean answers = one tier
    s = updateLadder(s, false);
    expect(tierOf(s)).toBe(2); // one miss = one tier back
    expect(s.answered).toBe(5);
  });

  it("never goes below tier 0 and respects a cap", () => {
    let s = initLadder(0);
    for (let i = 0; i < 5; i += 1) s = updateLadder(s, false);
    expect(s.rating).toBe(0);
    for (let i = 0; i < 100; i += 1) s = updateLadder(s, true, 4);
    expect(tierOf(s)).toBe(4);
  });

  it("targets the centre of the success band", () => {
    const p = equilibriumSuccess();
    expect(p).toBeCloseTo(ENDLESS_DEFAULTS.targetSuccess, 10);
    expect(p).toBeGreaterThanOrEqual(SUCCESS_BAND.min);
    expect(p).toBeLessThanOrEqual(SUCCESS_BAND.max);
  });

  it("converges a simulated learner to ~80% success", () => {
    // Logistic psychometric curve: P(success | tier) = 1 / (1 + e^(tier − ability)).
    const ability = 6.3;
    const rand = prng(42);
    let s = initLadder(0);
    let wins = 0;
    let n = 0;
    for (let i = 0; i < 20_000; i += 1) {
      const p = 1 / (1 + Math.exp(tierOf(s) - ability));
      const ok = rand() < p;
      if (i >= 2_000) {
        n += 1;
        if (ok) wins += 1;
      }
      s = updateLadder(s, ok);
    }
    expect(wins / n).toBeGreaterThan(0.75);
    expect(wins / n).toBeLessThan(0.85);
  });

  it("replaying the trace reproduces the live ladders", () => {
    const outcomes = [true, true, false, true, true, true, true, true, false, true];
    const trace: Attempt[] = outcomes.map((correct, i) => ({
      activityId: i % 2 === 0 ? `endless:make_ten:t2:${i}` : `fact:${i}+1`,
      skills: ["fluency.make_ten"],
      correct,
      predicted: 0.8,
      ts: 1000 + i,
    }));
    let live = initLadder(2);
    for (const a of trace) if (a.activityId.startsWith("endless:")) live = updateLadder(live, a.correct);
    const replayed = replayLadders(
      trace,
      (id) => (id.startsWith("endless:make_ten") ? "make_ten" : null),
      () => 2,
    );
    expect(replayed.get("make_ten")).toEqual(live);
    expect(replayed.size).toBe(1); // curriculum attempts don't move the ladder
  });
});

describe("level counter", () => {
  it("is monotone and advances one level per round", () => {
    let prev = 0;
    for (let n = 0; n < 60; n += 1) {
      const p = levelProgress(n, 5, 5);
      expect(p.level).toBeGreaterThanOrEqual(prev);
      expect(p.level).toBe(1 + Math.floor(n / 5));
      expect(p.inLevel).toBe(n % 5);
      prev = p.level;
    }
  });

  it("marks every fifth level as a challenge level", () => {
    expect(levelProgress(0, 5, 5).challenge).toBe(false);
    expect(levelProgress(20, 5, 5).level).toBe(5);
    expect(levelProgress(20, 5, 5).challenge).toBe(true);
    expect(levelProgress(25, 5, 5).challenge).toBe(false);
  });

  it("paces a sawtooth: warm-up first item, harder challenge levels", () => {
    expect(pacingOffset(levelProgress(5, 5, 5))).toBe(ENDLESS_DEFAULTS.warmupOffset); // level 2, item 0
    expect(pacingOffset(levelProgress(6, 5, 5))).toBe(0);
    expect(pacingOffset(levelProgress(20, 5, 5))).toBe(ENDLESS_DEFAULTS.challengeOffset); // level 5
    expect(pacingOffset(levelProgress(23, 5, 5))).toBe(ENDLESS_DEFAULTS.challengeOffset);
  });
});
