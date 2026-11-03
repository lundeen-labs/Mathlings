import { describe, it, expect } from "vitest";
import type { ActivityOf } from "../../core/types";
import { tenFrameSentence } from "./tenFrame";
import { base, text } from "./testHelpers";

const tf = (target: number): ActivityOf<"ten_frame_build"> => ({
  ...base,
  id: `tf${target}`,
  type: "ten_frame_build",
  target,
  frames: target > 10 ? 2 : 1,
});

describe("abstractSentence", () => {
  it("ten_frame_build anchors to 5 and 10: (t-1)+1 up to 5, 5+(t-5) to 10, 10+(t-10) for teens", () => {
    expect(text(tenFrameSentence(tf(1)).tokens)).toBe("0 + 1 = ?");
    expect(text(tenFrameSentence(tf(4)).tokens)).toBe("3 + 1 = ?");
    expect(text(tenFrameSentence(tf(5)).tokens)).toBe("4 + 1 = ?");
    expect(text(tenFrameSentence(tf(6)).tokens)).toBe("5 + 1 = ?");
    expect(text(tenFrameSentence(tf(10)).tokens)).toBe("5 + 5 = ?");
    expect(text(tenFrameSentence(tf(13)).tokens)).toBe("10 + 3 = ?");
    expect(text(tenFrameSentence(tf(20)).tokens)).toBe("10 + 10 = ?");
  });

  it("every ten-frame sentence sums to the target (the answer is the target)", () => {
    for (let t = 1; t <= 20; t++) {
      const [x, , y] = tenFrameSentence(tf(t)).tokens;
      expect(x.kind === "number" && y.kind === "number" && x.value + y.value).toBe(t);
    }
  });
});
