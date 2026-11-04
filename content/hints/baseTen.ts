import type { ActivityOf, HintStep } from "../../core/types";
import { counted, rung, type ResolvedHint } from "./shared";

/** The base-ten family's four-rung ladder. */
export function baseTenHints(activity: ActivityOf<"base_ten_compose">): Record<HintStep, ResolvedHint> {
  return activity.variant === "bundle" ? bundle(activity.value) : baseTenCompose(activity.value);
}

/**
 * Bamboo Bundler: the tray has only loose ones, and ten ones on the Ones side make one ten. The hint
 * says "ones" and "tens", the place-value words the kind teaches ("10 ones = 1 ten"), in place of the
 * tier's own pieces: the ask names those (loose bamboo sticks tied into a bundle when concrete, squares
 * joined into a stick of ten when drawn), and one ladder serves both tiers, so it names neither.
 */
function bundle(value: number): Record<HintStep, ResolvedHint> {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const tensWords = counted(tens, "ten", "tens");
  const onesWords = ones === 0 ? "no ones left over" : `${counted(ones, "one", "ones")} left over`;
  return {
    nudge: rung("nudge", `Make ${value} with loose ones. Ten ones make one ten.`, `Make ${value}. Ten ones make one ten.`),
    strategy: rung(
      "strategy",
      "Put the ones on the Ones side one at a time, and count them. Every ten ones make one ten.",
      "Count the ones in. Every ten ones make a ten."
    ),
    narrowed: rung(
      "narrowed",
      `Look at ${value}. Its first digit tells how many tens to make. Its last digit tells the ones left over.`,
      "First digit: tens. Last digit: ones left over.",
      { highlight: { kind: "pulse-snap", snapId: "place-value-mat" } }
    ),
    worked: rung(
      "worked",
      `Watch: I count ten ones in, and they make one ten. I make ${tensWords}, with ${onesWords}. That is ${value}. Now you try.`,
      `${value} = ${tens} ten${tens === 1 ? "" : "s"} + ${ones} one${ones === 1 ? "" : "s"}. Now you try!`,
      {
        workedExample: {
          steps: [
            "Count ten ones onto the Ones side.",
            "The ten ones make one ten.",
            `Do it until you have ${tensWords}.`,
            ones === 0 ? "No ones are left over." : `Then put in ${counted(ones, "one", "ones")} more.`,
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
