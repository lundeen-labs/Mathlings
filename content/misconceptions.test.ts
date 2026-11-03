import { describe, it, expect } from "vitest";
import { CORRECTIONS, correctionFor } from "./misconceptions";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

const allTags = [...new Set(Object.values(PRODUCIBLE_TAGS).flat())];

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

  it("is the union of the family tables, and no two families claim the same tag", async () => {
    const tables = await Promise.all([
      import("./corrections/tenFrame").then((m) => m.TEN_FRAME_CORRECTIONS),
      import("./corrections/makeTen").then((m) => m.MAKE_TEN_CORRECTIONS),
      import("./corrections/compare").then((m) => m.COMPARE_CORRECTIONS),
      import("./corrections/numberLine").then((m) => m.NUMBER_LINE_CORRECTIONS),
      import("./corrections/baseTen").then((m) => m.BASE_TEN_CORRECTIONS),
      import("./corrections/fact").then((m) => m.FACT_CORRECTIONS),
      import("./corrections/balance").then((m) => m.BALANCE_CORRECTIONS),
    ]);
    const keys = tables.flatMap((t) => Object.keys(t));
    // A tag in two tables would let the later spread silently replace the earlier copy.
    expect(new Set(keys).size).toBe(keys.length);
    expect(Object.keys(CORRECTIONS)).toEqual(keys);
    for (const t of tables) for (const [tag, c] of Object.entries(t)) expect(CORRECTIONS[tag]).toBe(c);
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
