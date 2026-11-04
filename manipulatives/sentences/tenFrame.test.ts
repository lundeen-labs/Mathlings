import { describe, it, expect } from "vitest";
import type { ActivityOf } from "../../core/types";
import { tenFrameAnswer, tenFrameSentence } from "./tenFrame";
import { base, text } from "./testHelpers";
import { abstractHint, filledSentence, sentenceText } from "../abstractSentence";
import { gradeAnswer } from "../../player/kernel";
import { selectHint } from "../../player/hints";

type TenFrame = ActivityOf<"ten_frame_build">;

const tf = (target: number): ActivityOf<"ten_frame_build"> => ({
  ...base,
  id: `tf${target}`,
  type: "ten_frame_build",
  target,
  frames: target > 10 ? 2 : 1,
});

/** A Wave 1a item of the family: the same board, with its kind's own fields. */
const kind = (target: number, extra: Partial<TenFrame>): TenFrame => ({ ...tf(target), ...extra }) as TenFrame;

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

  it("writes One More Banana as the start and one more or one less", () => {
    expect(sentenceText(tenFrameSentence(kind(5, { variant: "fill_to", prefill: 4 })))).toBe("4 + 1 = ?");
    expect(sentenceText(tenFrameSentence(kind(3, { variant: "fill_to", prefill: 4 })))).toBe("4 − 1 = ?");
    expect(sentenceText(tenFrameSentence(kind(15, { variant: "fill_to", prefill: 14 })))).toBe("14 + 1 = ?");
  });

  it("writes Hop On the Log as the frogs already there plus the ones that hop on", () => {
    expect(sentenceText(tenFrameSentence(kind(7, { variant: "join", prefill: 4 })))).toBe("4 + 3 = ?");
    expect(sentenceText(tenFrameSentence(kind(10, { variant: "join", prefill: 1 })))).toBe("1 + 9 = ?");
  });

  it("fits the box to the answer, and the key fills it into a true sentence", () => {
    for (const a of [kind(20, { variant: "fill_to", prefill: 19 }), kind(10, { variant: "join", prefill: 6 }), kind(9, { variant: "fill_to", prefill: 10 })]) {
      const s = tenFrameSentence(a);
      expect(String(a.target).length).toBeLessThanOrEqual(s.maxDigits);
      expect(filledSentence(s, a.target)).toMatch(new RegExp(`= ${a.target}$`));
    }
  });

  it("commits the typed number as the count the board would give, so only the key grades right", () => {
    const a = kind(5, { variant: "fill_to", prefill: 4 });
    expect(tenFrameAnswer(a, 5)).toEqual({ kind: "count", value: 5 });
    expect(gradeAnswer(a, tenFrameAnswer(a, 5)).correct).toBe(true);
    expect(gradeAnswer(a, tenFrameAnswer(a, 3))).toEqual({ correct: false, misconceptionTag: "onemore.wrong-direction" });
    const j = kind(6, { variant: "join", prefill: 4 });
    expect(gradeAnswer(j, tenFrameAnswer(j, 8))).toEqual({ correct: false, misconceptionTag: "join.repeated-start" });
  });

  it("gets the counting strategy on the pad from the generic rule, counting on or back from the start", () => {
    const strategy = (a: TenFrame) => abstractHint(a, selectHint(a, "strategy")).caption;
    expect(strategy(kind(5, { variant: "fill_to", prefill: 4 }))).toBe("Start at 4 and count on 1.");
    expect(strategy(kind(3, { variant: "fill_to", prefill: 4 }))).toBe("Start at 4 and count back 1.");
    expect(strategy(kind(7, { variant: "join", prefill: 4 }))).toBe("Start at 4 and count on 3.");
  });
});
