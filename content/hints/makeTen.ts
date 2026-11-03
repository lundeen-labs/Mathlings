import type { ActivityOf, HintStep } from "../../core/types";
import { answerKey } from "../../player/kernel";
import { isAre, range, rung, type ResolvedHint } from "./shared";

/** The make-ten family's four-rung ladder. */
export function makeTenHints(activity: ActivityOf<"make_ten">): Record<HintStep, ResolvedHint> {
  return makeTen(activity.addend, answerKey(activity));
}

function makeTen(addend: number, complement: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      `${addend} ${isAre(addend)} already there. How many more fill it to ten?`,
      `There ${isAre(addend)} ${addend} already. Fill it all the way to ten.`
    ),
    strategy: rung(
      "strategy",
      "Fill it up to ten, then count the empty spaces you filled.",
      "Fill the empty spaces up to ten, then count how many you added."
    ),
    narrowed: rung(
      "narrowed",
      "Look at the glowing empty spaces. Count them: each one needs one more.",
      "Count the glowing empty spaces. Each needs one more.",
      { highlight: { kind: "pulse-cells", cells: range(addend, 10) } }
    ),
    worked: rung(
      "worked",
      `Watch: ${addend} ${isAre(addend)} filled, so I count the empty spaces — that's ${complement} more to make ten. Now you try.`,
      `${addend} plus ${complement} makes ten. Now you try!`,
      {
        workedExample: {
          steps: [
            `There ${isAre(addend)} already ${addend}.`,
            "Ten spaces hold ten.",
            `Count the empty spaces: there ${isAre(complement)} ${complement}.`,
            `So ${complement} more make${complement === 1 ? "s" : ""} ten.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
