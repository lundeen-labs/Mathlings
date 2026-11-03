import { describe, it, expect } from "vitest";
import type { ActivityOf } from "../../core/types";
import { makeTenSentence } from "./makeTen";
import { base, text } from "./testHelpers";

describe("abstractSentence", () => {
  it("make_ten: addend + ? = 10", () => {
    const a: ActivityOf<"make_ten"> = { ...base, id: "mt", type: "make_ten", addend: 6 };
    expect(text(makeTenSentence(a).tokens)).toBe("6 + ? = 10");
  });
});
