import { describe, it, expect } from "vitest";
import { baseTenHints } from "./baseTen";

describe("the narrowed rung scaffolds without stating the answer", () => {
  it("base ten does not spell out the sticks and singles", async () => {
    const { CONTENT } = await import("../index");
    for (const a of CONTENT) {
      if (a.type !== "base_ten_compose") continue;
      const h = baseTenHints(a).narrowed;
      expect(`${h.speech} ${h.caption}`).not.toMatch(/\d+ long stick|\d+ single|\d+ tens? and/);
    }
  });
});
