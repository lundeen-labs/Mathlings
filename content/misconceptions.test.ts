import { describe, it, expect } from "vitest";
import { CORRECTIONS, correctionFor } from "./misconceptions";
import { producibleTags } from "../player/diagnose"; // every tag the diagnoser can emit for one item
import { CONTENT } from "./index"; // every item the session serves

// Every tag the diagnoser can emit for any shipped item: the types' base tags plus the ones the kinds' fields open.
const allTags = [...new Set(CONTENT.flatMap((item) => producibleTags(item)))];

describe("CORRECTIONS", () => {
  it("has a non-empty entry for every producible tag (closure invariant)", () => {
    for (const tag of allTags) {
      const c = CORRECTIONS[tag];
      expect(c, `missing correction for ${tag}`).toBeDefined();
      expect(c.tag).toBe(tag);
      expect(c.speech.length).toBeGreaterThan(0);
      expect(c.caption.length).toBeGreaterThan(0);
      expect(c.icon.length).toBeGreaterThan(0);
      expect(["drop-to-concrete", "stay"]).toContain(c.cpaHint);
    }
  });

  it("does not declare orphan corrections beyond the producible set", () => {
    const producible = new Set(allTags);
    for (const tag of Object.keys(CORRECTIONS)) {
      expect(producible.has(tag), `orphan correction ${tag}`).toBe(true);
    }
  });

  it("routes the conceptual reversals to drop-to-concrete", () => {
    const reversals = [
      "baseten.tens-ones-swapped",
      "equality.operator-on-equals",
      "compare.chose-fewer",
      "maketen.filled-to-ten-total",
      "numberline.added-not-subtracted",
    ];
    for (const tag of reversals) {
      expect(CORRECTIONS[tag].cpaHint).toBe("drop-to-concrete");
    }
  });
});

describe("correctionFor", () => {
  it("returns the correction for a known tag", () => {
    expect(correctionFor("tenframe.off-by-one")).toBe(CORRECTIONS["tenframe.off-by-one"]);
  });

  it("returns undefined for undefined", () => {
    expect(correctionFor(undefined)).toBeUndefined();
  });

  it("returns undefined for an unknown tag", () => {
    expect(correctionFor("nope.not-a-tag")).toBeUndefined();
  });
});
