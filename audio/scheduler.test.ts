import { describe, it, expect } from "vitest";
import { cycleAt, IDLE, idleStage, motifOnInCycle, msUntilNextIdleStage, nextBoundary, RateLimiter, VariantCounter } from "./scheduler";

describe("loop phase", () => {
  it("finds the next boundary of the bed's phase, never one in the past", () => {
    expect(nextBoundary(0.5, 1, 12)).toBe(1); // not started: its start
    expect(nextBoundary(1, 1, 12)).toBe(1); // exactly on a boundary
    expect(nextBoundary(1.002, 1, 12)).toBe(1); // a hair after counts as now
    expect(nextBoundary(5, 1, 12)).toBe(13);
    expect(nextBoundary(25.5, 1, 12)).toBe(37);
  });

  it("counts cycles from the loop's start", () => {
    expect(cycleAt(0, 1, 24)).toBe(0);
    expect(cycleAt(24.999, 1, 24)).toBe(0);
    expect(cycleAt(25, 1, 24)).toBe(1);
    expect(cycleAt(73, 1, 24)).toBe(3);
  });

  it("breathes the motif: 2 loops on, 1 off on a land page; 1 on, 1 off elsewhere; never in calm", () => {
    expect([0, 1, 2, 3, 4, 5].map((c) => motifOnInCycle([1, 1, 0], c))).toEqual([true, true, false, true, true, false]);
    expect([0, 1, 2, 3].map((c) => motifOnInCycle([1, 0], c))).toEqual([true, false, true, false]);
    expect(motifOnInCycle([0], 7)).toBe(false);
    expect(motifOnInCycle([], 0)).toBe(false);
  });
});

describe("idleness", () => {
  it("fades the bed at 3 minutes, everything at 8, and restores on any input", () => {
    expect(idleStage(0)).toBe("active");
    expect(idleStage(IDLE.bedAfterMs - 1)).toBe("active");
    expect(idleStage(IDLE.bedAfterMs)).toBe("bedOff");
    expect(idleStage(IDLE.allAfterMs)).toBe("allOff");
    expect(msUntilNextIdleStage(0)).toBe(180_000);
    expect(msUntilNextIdleStage(200_000)).toBe(280_000);
    expect(msUntilNextIdleStage(500_000)).toBeNull();
  });
});

describe("variation without randomness", () => {
  it("round-robins 0, 1, 2 per event, each event on its own", () => {
    const v = new VariantCounter();
    expect([v.next("tap"), v.next("tap"), v.next("snap"), v.next("tap"), v.next("tap")]).toEqual([0, 1, 0, 2, 0]);
  });
});

describe("rate limits", () => {
  it("spaces taps 60 ms, pickups 80 ms and snaps 50 ms apart", () => {
    const r = new RateLimiter();
    expect(r.allow("tap", 0)).toBe(true);
    expect(r.allow("tap", 59)).toBe(false);
    expect(r.allow("tap", 60)).toBe(true);
    expect(r.allow("pickup", 0)).toBe(true);
    expect(r.allow("pickup", 79)).toBe(false);
    expect(r.allow("snap", 0)).toBe(true);
    expect(r.allow("snap", 50)).toBe(true);
    expect(r.allow("correct", 0)).toBe(true);
    expect(r.allow("correct", 1)).toBe(true); // no limit on answers (the machine allows one commit at a time)
  });

  it("plays one guide's sting at most every 600 ms, and rests 3 s after 3 stings in 4 s", () => {
    const r = new RateLimiter();
    expect(r.allow("guide", 0, "beaker")).toBe(true);
    expect(r.allow("guide", 500, "beaker")).toBe(false);
    expect(r.allow("guide", 700, "rhythm")).toBe(true);
    expect(r.allow("guide", 1400, "beaker")).toBe(true);
    expect(r.allow("guide", 2000, "atlas")).toBe(false); // the fourth in 4 s: rest
    expect(r.allow("guide", 4900, "atlas")).toBe(false); // still resting
    expect(r.allow("guide", 5100, "atlas")).toBe(true);
  });

  it("shares one 4 s slot between the big cues; a reward right after a celebration takes it over (critique H3)", () => {
    const r = new RateLimiter();
    expect(r.allow("celebrate", 0)).toBe(true);
    expect(r.allow("reward", 40)).toBe(true); // the same answer earned a reward: it replaces the celebration
    expect(r.allow("reward", 1500)).toBe(false); // nothing else in the moment's 4 s
    expect(r.allow("celebrate", 3000)).toBe(false);
    expect(r.allow("celebrate", 4000)).toBe(true);
    expect(r.allow("reward", 5500)).toBe(false); // too late to take over: skipped
    expect(r.allow("reward", 8000)).toBe(true);
  });
});
