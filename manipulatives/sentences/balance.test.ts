import { describe, it, expect } from "vitest";
import type { ActivityOf, Expr } from "../../core/types";
import { balanceSentence } from "./balance";
import { base, text } from "./testHelpers";

const operand = (left: Expr, right: Expr, missing: "left" | "right", unknown: "left" | "right", variant: "turnaround" | "any_slot" = "any_slot"): ActivityOf<"balance_equation"> => ({
  ...base,
  id: "o",
  type: "balance_equation",
  variant,
  left,
  right,
  missing,
  unknown,
});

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
    expect(balanceSentence(right).strategy).toBeUndefined();
  });

  it("boxes the unknown operand, not the whole side (Swap Sides and Mystery Stone)", () => {
    const sum = { left: 3, op: "+", right: 5 } as const;
    const swapped = { left: 5, op: "+", right: 3 } as const;
    expect(text(balanceSentence(operand(sum, swapped, "right", "right", "turnaround")).tokens)).toBe("3 + 5 = 5 + ?");
    expect(text(balanceSentence(operand(sum, swapped, "left", "left", "turnaround")).tokens)).toBe("? + 5 = 5 + 3");
    expect(text(balanceSentence(operand(sum, 8, "left", "right")).tokens)).toBe("3 + ? = 8");
    expect(text(balanceSentence(operand(8, sum, "right", "left")).tokens)).toBe("8 = ? + 5");
    expect(text(balanceSentence(operand({ left: 8, op: "-", right: 3 }, 5, "left", "right")).tokens)).toBe("8 - ? = 5");
    expect(text(balanceSentence(operand({ left: 8, op: "-", right: 3 }, 5, "left", "left")).tokens)).toBe("? - 3 = 5");
  });

  it("sets its own counting strategy only where the generic rule does not fit, each one counting to the box", () => {
    const sum = { left: 3, op: "+", right: 5 } as const;
    expect(balanceSentence(operand(sum, { left: 5, op: "+", right: 3 }, "right", "right", "turnaround")).strategy).toBe(
      "Both sides have the same two numbers, swapped round.",
    );
    expect(balanceSentence(operand(sum, 8, "left", "left")).strategy).toBe("Start at 5 and count on until you reach 8."); // ? + 5 = 8: 3
    expect(balanceSentence(operand({ left: 8, op: "-", right: 3 }, 5, "left", "left")).strategy).toBe("Start at 5 and count on 3."); // ? − 3 = 5: 8
    // the generic rule fits "3 + ? = 8" and "8 − ? = 5"
    expect(balanceSentence(operand(sum, 8, "left", "right")).strategy).toBeUndefined();
    expect(balanceSentence(operand({ left: 8, op: "-", right: 3 }, 5, "left", "right")).strategy).toBeUndefined();
  });
});
