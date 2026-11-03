import { describe, it, expect } from "vitest";
import type { ActivityOf } from "../../core/types";
import { makeTenHints } from "./makeTen";
import { answerKey } from "../../player/kernel";

/**
 * Matches `n` said as a whole number. `String.raw` keeps `\b` a word boundary: in a plain template
 * literal it is a backspace (0x08), and the pattern then never matches anything.
 */
const saysNumber = (n: number) => new RegExp(String.raw`\b${n}\b`);

describe("the narrowed rung scaffolds without stating the answer", () => {
  it("the whole-number check really fires (a planted leak is caught, a longer number is not)", () => {
    expect("Put in 4 more.").toMatch(saysNumber(4));
    expect("4 more to reach ten").toMatch(saysNumber(4));
    expect("Count to 14.").not.toMatch(saysNumber(4));
  });

  it("make ten does not name how many more", async () => {
    const { CONTENT } = await import("../index");
    const checked = CONTENT.filter((a): a is ActivityOf<"make_ten"> => a.type === "make_ten");
    expect(checked.length).toBeGreaterThan(0);
    for (const a of checked) {
      const h = makeTenHints(a).narrowed;
      expect(`${h.speech} ${h.caption}`, a.id).not.toMatch(saysNumber(answerKey(a))); // the missing part of the item's own whole
    }
  });
});
