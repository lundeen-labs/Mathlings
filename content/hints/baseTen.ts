import type { ActivityOf, HintStep } from "../../core/types";
import { counted, rung, type ResolvedHint } from "./shared";

/** The base-ten family's four-rung ladder. */
export function baseTenHints(activity: ActivityOf<"base_ten_compose">): Record<HintStep, ResolvedHint> {
  return baseTenCompose(activity.value);
}

function baseTenCompose(value: number): Record<HintStep, ResolvedHint> {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return {
    nudge: rung(
      "nudge",
      `Build the number ${value} using tens and ones.`,
      `Make ${value} with tens and ones.`
    ),
    strategy: rung(
      "strategy",
      "Tens are the long sticks. Ones are the singles. Put in the long sticks first, then the singles.",
      "Long sticks are tens; singles are ones."
    ),
    narrowed: rung(
      "narrowed",
      `Look at ${value}. Its first digit tells how many long sticks. Its last digit tells how many singles.`,
      "First digit: long sticks. Last digit: singles.",
      { highlight: { kind: "pulse-snap", snapId: "place-value-mat" } }
    ),
    worked: rung(
      "worked",
      `Watch: ${value} is ${tens} ten${tens === 1 ? "" : "s"} and ${ones} one${ones === 1 ? "" : "s"}. I place ${counted(tens, "long stick", "long sticks")} and ${counted(ones, "single", "singles")}. Now you try.`,
      `${value} = ${tens} ten${tens === 1 ? "" : "s"} + ${ones} one${ones === 1 ? "" : "s"}. Now you try!`,
      {
        workedExample: {
          steps: [
            `The tens digit of ${value} is ${tens}, so place ${counted(tens, "long stick", "long sticks")}.`,
            `The ones digit is ${ones}, so place ${counted(ones, "single", "singles")}.`,
            `${tens} ten${tens === 1 ? "" : "s"} is ${tens * 10}, plus ${ones} more is ${value}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
