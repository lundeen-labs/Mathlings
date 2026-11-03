import type { ActivityOf, HintStep } from "../../core/types";
import { counted, rung, type ResolvedHint } from "./shared";

/** The base-ten family's four-rung ladder. */
export function baseTenHints(activity: ActivityOf<"base_ten_compose">): Record<HintStep, ResolvedHint> {
  return activity.variant === "bundle" ? bundle(activity.value) : baseTenCompose(activity.value);
}

/**
 * Bamboo Bundler: the tray has only singles, and ten singles in the Ones zone join into one long
 * stick. The board words are the family's ("long sticks" and "singles"), true of bamboo and of the
 * drawn squares and sticks alike.
 */
function bundle(value: number): Record<HintStep, ResolvedHint> {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const tensWords = counted(tens, "long stick", "long sticks");
  const onesWords = ones === 0 ? "no singles left over" : `${counted(ones, "single", "singles")} left over`;
  return {
    nudge: rung(
      "nudge",
      `Make ${value} with singles. Ten singles join into one long stick.`,
      `Make ${value}. Ten singles make one long stick.`
    ),
    strategy: rung(
      "strategy",
      "Put singles on the Ones side one at a time, and count them. Every ten join into a long stick.",
      "Count the singles in. Every ten make a long stick."
    ),
    narrowed: rung(
      "narrowed",
      `Look at ${value}. Its first digit tells how many long sticks to make. Its last digit tells the singles left over.`,
      "First digit: long sticks. Last digit: singles left over.",
      { highlight: { kind: "pulse-snap", snapId: "place-value-mat" } }
    ),
    worked: rung(
      "worked",
      `Watch: I count ten singles in, and they join into a long stick. I make ${tensWords}, with ${onesWords}. That is ${value}. Now you try.`,
      `${value} = ${tens} ten${tens === 1 ? "" : "s"} + ${ones} one${ones === 1 ? "" : "s"}. Now you try!`,
      {
        workedExample: {
          steps: [
            "Count ten singles onto the Ones side.",
            "The ten join into one long stick.",
            `Do it until you have ${tensWords}.`,
            ones === 0 ? "No singles are left over." : `Then put in ${counted(ones, "single", "singles")} more.`,
            `${tens} ten${tens === 1 ? "" : "s"} and ${ones} one${ones === 1 ? "" : "s"} make ${value}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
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
