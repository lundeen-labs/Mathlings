import { describe, it, expect } from "vitest";
import { getActivityPromptText } from "./narration";
import type { Activity } from "../core/types";

describe("Narration Prompt Parser", () => {
  it("translates ten_frame_build correctly", () => {
    const act: Activity = {
      id: "t1",
      type: "ten_frame_build",
      target: 8,
      frames: 1,
      skills: ["number_sense.count"],
      cpa: "concrete",
      promptAudio: "build.8",
    };
    expect(getActivityPromptText(act)).toBe("Put 8 dots on the ten-frame.");
  });

  it("translates make_ten correctly", () => {
    const act: Activity = {
      id: "m1",
      type: "make_ten",
      addend: 4,
      skills: ["fluency.make_ten"],
      cpa: "concrete",
      promptAudio: "make_ten.4",
    };
    expect(getActivityPromptText(act)).toBe("4 is on the frame. How many more dots make ten?");
  });

  it("translates compare_quantity correctly", () => {
    const act: Activity = {
      id: "c1",
      type: "compare_quantity",
      a: 5,
      b: 3,
      skills: ["number_sense.compare"],
      cpa: "concrete",
      promptAudio: "compare.5.3",
    };
    expect(getActivityPromptText(act)).toBe("Which side has more? Or are they the same?");
  });

  it("translates base_ten_compose correctly", () => {
    const act: Activity = {
      id: "b1",
      type: "base_ten_compose",
      value: 35,
      skills: ["place_value.two_digit"],
      cpa: "concrete",
      promptAudio: "compose.35",
    };
    expect(getActivityPromptText(act)).toBe("Make the number 35 using tens and ones.");
  });

  it("translates number_line_jump correctly", () => {
    const act: Activity = {
      id: "n1",
      type: "number_line_jump",
      start: 0,
      target: 6,
      skills: ["number_sense.count"],
      cpa: "pictorial",
      promptAudio: "jump.0.6",
    };
    expect(getActivityPromptText(act)).toBe("Help the mascot jump to 6 on the number line.");
  });

  it("translates fact_recall addition and subtraction correctly", () => {
    const actAdd: Activity = {
      id: "f1",
      type: "fact_recall",
      fact: [3, "+", 4],
      skills: ["fluency.add_within_20"],
      cpa: "abstract",
      promptAudio: "fact.3.add.4",
    };
    expect(getActivityPromptText(actAdd)).toBe("What is 3 plus 4?");

    const actSub: Activity = {
      id: "f2",
      type: "fact_recall",
      fact: [9, "-", 5],
      skills: ["fluency.add_within_20"],
      cpa: "abstract",
      promptAudio: "fact.9.sub.5",
    };
    expect(getActivityPromptText(actSub)).toBe("What is 9 minus 5?");
  });

  it("translates balance_equation correctly", () => {
    const act: Activity = {
      id: "bal1",
      type: "balance_equation",
      left: { left: 2, op: "+", right: 3 },
      right: 5,
      missing: "right",
      skills: ["equality.relation"],
      cpa: "pictorial",
      promptAudio: "balance.2.3",
    };
    expect(getActivityPromptText(act)).toBe("Make both sides of the scale equal.");
  });
});
