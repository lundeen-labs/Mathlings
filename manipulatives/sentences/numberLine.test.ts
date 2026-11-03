import { describe, it, expect } from "vitest";
import type { ActivityOf } from "../../core/types";
import { numberLineSentence } from "./numberLine";
import { base, text } from "./testHelpers";

describe("abstractSentence", () => {
  it("number_line_jump: start + n = ? forward, start - n = ? back", () => {
    const fwd: ActivityOf<"number_line_jump"> = { ...base, id: "f", type: "number_line_jump", start: 3, target: 7, step: 4 };
    const back: ActivityOf<"number_line_jump"> = { ...base, id: "b", type: "number_line_jump", start: 8, target: 5, step: -3 };
    expect(text(numberLineSentence(fwd).tokens)).toBe("3 + 4 = ?");
    expect(text(numberLineSentence(back).tokens)).toBe("8 - 3 = ?");
  });
});
