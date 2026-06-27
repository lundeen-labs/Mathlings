import { describe, it, expect } from "vitest";
import { MASTERY_THRESHOLD, SUCCESS_BAND, BKT_DEFAULTS, DSR_DEFAULTS } from "./constants";

describe("constants", () => {
  it("mastery threshold is a high probability", () => {
    expect(MASTERY_THRESHOLD).toBeGreaterThan(0.9);
    expect(MASTERY_THRESHOLD).toBeLessThanOrEqual(1);
  });

  it("success band is inside (0,1) and ordered", () => {
    expect(SUCCESS_BAND.min).toBeGreaterThan(0);
    expect(SUCCESS_BAND.max).toBeLessThan(1);
    expect(SUCCESS_BAND.min).toBeLessThan(SUCCESS_BAND.max);
  });

  it("BKT params are valid probabilities", () => {
    for (const p of Object.values(BKT_DEFAULTS)) {
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
    }
  });

  it("DSR difficulty bounds bracket the mean-reversion baseline", () => {
    expect(DSR_DEFAULTS.minDifficulty).toBeLessThan(DSR_DEFAULTS.defaultDifficulty);
    expect(DSR_DEFAULTS.defaultDifficulty).toBeLessThan(DSR_DEFAULTS.maxDifficulty);
  });

  it("DSR target retention and stability floors are sane", () => {
    expect(DSR_DEFAULTS.targetRetention).toBeGreaterThan(0);
    expect(DSR_DEFAULTS.targetRetention).toBeLessThan(1);
    expect(DSR_DEFAULTS.minStability).toBeGreaterThan(0);
    expect(DSR_DEFAULTS.minGrowth).toBeGreaterThan(1);
  });
});
