import { describe, it, expect } from "vitest";
import type { ActivityOf } from "../../core/types";
import { balanceSentence } from "./balance";
import { base, text } from "./testHelpers";

describe("abstractSentence", () => {
  it("balance_equation: both sides, the missing side as ?", () => {
    const right: ActivityOf<"balance_equation"> = {
      ...base,
      id: "r",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
    };
    const left: ActivityOf<"balance_equation"> = { ...right, id: "l", missing: "left" };
    expect(text(balanceSentence(right).tokens)).toBe("3 + 4 = ?");
    expect(text(balanceSentence(left).tokens)).toBe("? = 7");
  });
});
