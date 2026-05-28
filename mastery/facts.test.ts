import { describe, it, expect } from "vitest";
import { initFact, reviewFact, dueFacts } from "./facts";
import { SM2_DEFAULTS } from "../core/constants";

const T0 = 1_000_000_000_000;
const DAY = 86_400_000;

describe("SM-2 fact scheduler", () => {
  it("init makes a fact due immediately at the initial ease", () => {
    const f = initFact("fact:7+6", T0);
    expect(f.dueAt).toBe(T0);
    expect(f.ease).toBe(SM2_DEFAULTS.initialEase);
    expect(f.repetitions).toBe(0);
  });

  it("first good review schedules one day out", () => {
    const f = reviewFact(initFact("f", T0), 5, T0);
    expect(f.repetitions).toBe(1);
    expect(f.intervalDays).toBe(1);
    expect(f.dueAt).toBe(T0 + 1 * DAY);
  });

  it("second good review schedules six days out", () => {
    let f = reviewFact(initFact("f", T0), 5, T0);
    f = reviewFact(f, 5, f.dueAt);
    expect(f.repetitions).toBe(2);
    expect(f.intervalDays).toBe(6);
  });

  it("third good review multiplies the interval by ease", () => {
    let f = reviewFact(initFact("f", T0), 5, T0);
    f = reviewFact(f, 5, f.dueAt);
    const beforeEase = f.ease;
    f = reviewFact(f, 5, f.dueAt);
    expect(f.intervalDays).toBe(Math.round(6 * beforeEase));
  });

  it("a lapse (grade < 3) resets repetitions and shortens the interval", () => {
    let f = reviewFact(initFact("f", T0), 5, T0);
    f = reviewFact(f, 5, f.dueAt);
    f = reviewFact(f, 1, f.dueAt);
    expect(f.repetitions).toBe(0);
    expect(f.intervalDays).toBe(SM2_DEFAULTS.firstIntervalDays);
  });

  it("ease never drops below the floor", () => {
    let f = initFact("f", T0);
    for (let i = 0; i < 10; i++) f = reviewFact(f, 0, f.dueAt);
    expect(f.ease).toBeGreaterThanOrEqual(SM2_DEFAULTS.minEase);
  });

  it("dueFacts returns only facts due at or before now", () => {
    const due = initFact("due", T0);
    const later = reviewFact(initFact("later", T0), 5, T0); // due T0 + 1 day
    expect(dueFacts([due, later], T0).map((f) => f.factId)).toEqual(["due"]);
  });
});
