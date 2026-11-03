import { describe, it, expect } from "vitest";
import type { ActivityOf } from "../../core/types";
import { makeTenAnswer, makeTenSentence } from "./makeTen";
import { base, text } from "./testHelpers";
import { gradeAnswer } from "../../player/kernel";
import { makeTenVariants } from "../../content/generators/makeTen";

describe("abstractSentence", () => {
  it("make_ten: addend + ? = 10", () => {
    const a: ActivityOf<"make_ten"> = { ...base, id: "mt", type: "make_ten", addend: 6 };
    expect(text(makeTenSentence(a).tokens)).toBe("6 + ? = 10");
  });

  it("Under the Leaf: whole = part in sight + ?, never = 10 for another whole", () => {
    const a: ActivityOf<"make_ten"> = { ...base, id: "h", type: "make_ten", variant: "hidden", whole: 8, addend: 5 };
    expect(text(makeTenSentence(a).tokens)).toBe("8 = 5 + ?");
    expect(makeTenSentence(a).strategy).toBeUndefined(); // the generic rule counts on from 5 to 8
    for (const item of makeTenVariants()) {
      if (item.type !== "make_ten" || item.variant !== "hidden") continue;
      const sentence = text(makeTenSentence(item).tokens);
      expect(sentence, item.id).toBe(`${item.whole} = ${item.addend} + ?`);
      if (item.whole !== 10) expect(sentence, item.id).not.toMatch(/\b10\b/);
    }
  });

  it("Coconut Spill (never on the pad): its box is the key's left shell, and a typed number commits that split", () => {
    const a: ActivityOf<"make_ten"> = { ...base, id: "s", type: "make_ten", variant: "spill", whole: 7, addend: 3 };
    expect(text(makeTenSentence(a).tokens)).toBe("7 = ? + 5"); // the worked way is 2 and 5
    expect(makeTenAnswer(a, 2)).toEqual({ kind: "partition", parts: [2, 5] });
    expect(gradeAnswer(a, makeTenAnswer(a, 2)).correct).toBe(true);
    expect(gradeAnswer(a, makeTenAnswer(a, 3)).correct).toBe(false); // the shown split
  });
});
