import { describe, it, expect } from "vitest";
import { retrievability, isDueForReview, REVIEW_THRESHOLD, RETENTION_HALF_LIFE_MS } from "./retention";
import { MASTERY_THRESHOLD, BKT_DEFAULTS } from "../core/constants";

const DAY = 86_400_000;

describe("mastery/retention", () => {
  it("returns full pKnown when no time has elapsed", () => {
    expect(retrievability({ pKnown: 0.95 }, 0)).toBeCloseTo(0.95, 6);
    expect(retrievability({ pKnown: 0.95 }, -100)).toBeCloseTo(0.95, 6);
  });

  it("relaxes toward the prior as time passes (never below the floor)", () => {
    const fresh = retrievability({ pKnown: 0.95 }, 0);
    const day = retrievability({ pKnown: 0.95 }, DAY);
    const month = retrievability({ pKnown: 0.95 }, 30 * DAY);
    expect(day).toBeLessThan(fresh);
    expect(month).toBeLessThan(day);
    // Floor is the prior — retrievability never decays below it.
    expect(retrievability({ pKnown: 0.95 }, 10_000 * DAY)).toBeGreaterThanOrEqual(BKT_DEFAULTS.pInit - 1e-9);
  });

  it("drops to the midpoint between pKnown and the floor after one half-life", () => {
    const p = 0.95;
    const mid = (p + BKT_DEFAULTS.pInit) / 2;
    expect(retrievability({ pKnown: p }, RETENTION_HALF_LIFE_MS)).toBeCloseTo(mid, 2);
  });

  it("flags a once-mastered skill as due once retrievability decays past the review threshold", () => {
    const mastered = { pKnown: MASTERY_THRESHOLD }; // 0.95
    // Just mastered → retrievable → not due.
    expect(isDueForReview(mastered, 0)).toBe(false);
    // Far in the future → decayed below REVIEW_THRESHOLD → due.
    expect(isDueForReview(mastered, 10_000 * DAY)).toBe(true);
  });

  it("never flags an unmastered skill for review (it is still being learned, not reviewed)", () => {
    const learning = { pKnown: 0.4 };
    expect(isDueForReview(learning, 10_000 * DAY)).toBe(false);
  });

  it("REVIEW_THRESHOLD sits below MASTERY_THRESHOLD so review is a gentler bar than mastery", () => {
    expect(REVIEW_THRESHOLD).toBeLessThan(MASTERY_THRESHOLD);
  });
});
