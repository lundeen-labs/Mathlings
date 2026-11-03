import { describe, it, expect } from "vitest";
import type { ActivityOf } from "../../core/types";
import { baseTenSentence } from "./baseTen";
import { base, text } from "./testHelpers";

describe("abstractSentence", () => {
  it("base_ten_compose: tens*10 + ones = ?", () => {
    const a: ActivityOf<"base_ten_compose"> = { ...base, id: "bt", type: "base_ten_compose", value: 34 };
    expect(text(baseTenSentence(a).tokens)).toBe("30 + 4 = ?");
    const round: ActivityOf<"base_ten_compose"> = { ...base, id: "bt", type: "base_ten_compose", value: 70 };
    expect(text(baseTenSentence(round).tokens)).toBe("70 + 0 = ?");
  });
});
