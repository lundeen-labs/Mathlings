import type { ActivityOf, HintStep, Op } from "../../core/types";
import { answerKey } from "../../player/kernel";
import { rung, type ResolvedHint } from "./shared";

/** The fact-recall family's four-rung ladder. */
export function factHints(activity: ActivityOf<"fact_recall">): Record<HintStep, ResolvedHint> {
  return factRecall(activity.fact[0], activity.fact[1], activity.fact[2], answerKey(activity));
}

function opWord(op: Op): string {
  return op === "+" ? "plus" : "minus";
}

function factRecall(a: number, op: Op, b: number, result: number): Record<HintStep, ResolvedHint> {
  const bigger = Math.max(a, b);
  const smaller = Math.min(a, b);
  const word = opWord(op);
  // A zero operand has no counting to show ("count on 0 more: ."), so it gets its own example.
  const zero = op === "+" ? smaller === 0 : b === 0;
  const strategy =
    op === "+"
      ? "Start at the bigger number and count on."
      : "Start at the bigger number and count back.";
  const strategySpeech =
    op === "+"
      ? `Start at the bigger number, ${bigger}, and count on.`
      : `Start at ${a} and count back ${b}.`;
  return {
    nudge: rung(
      "nudge",
      `What is ${a} ${word} ${b}? Think it through — you've got this.`,
      `What is ${a} ${word} ${b}?`
    ),
    strategy: rung("strategy", strategySpeech, strategy),
    narrowed:
      op === "+"
        ? rung(
            "narrowed",
            `Start at ${bigger} and count on ${smaller} more.`,
            `Begin at ${bigger}, then count on ${smaller}.`
          )
        : rung(
            "narrowed",
            `Start at ${a} and take away ${b}, one at a time.`,
            `Begin at ${a}, count back ${b}.`
          ),
    worked: zero
      ? rung(
          "worked",
          `Watch: ${op === "+" ? "adding" : "taking away"} zero changes nothing, so ${a} ${word} ${b} is still ${result}. Now you try.`,
          `${a} ${op} ${b} = ${result}. Now you try!`,
          {
            workedExample: {
              steps: [
                `${op === "+" ? "Adding" : "Taking away"} zero changes nothing.`,
                `${op === "+" && a === 0 ? b : a} stays ${result}.`,
                `So ${a} ${word} ${b} is ${result}.`,
                "Now you try.",
              ],
            },
          }
        )
      : rung(
      "worked",
      `Watch: ${op === "+" ? `start at ${bigger} and count on ${smaller}` : `start at ${a} and count back ${b}`} — that gives ${result}. Now you try.`,
      `${a} ${op} ${b} = ${result}. Now you try!`,
      {
        workedExample:
          op === "+"
            ? {
                steps: [
                  `Find the bigger number: ${bigger}.`,
                  `Count on ${smaller} more: ${Array.from({ length: smaller }, (_, i) => bigger + i + 1).join(", ")}.`,
                  `You land on ${result}.`,
                  `So ${a} plus ${b} is ${result}.`,
                  "Now you try.",
                ],
              }
            : {
                steps: [
                  `Start at ${a}.`,
                  `Count back ${b}: ${Array.from({ length: b }, (_, i) => a - i - 1).join(", ")}.`,
                  `You land on ${result}.`,
                  `So ${a} minus ${b} is ${result}.`,
                  "Now you try.",
                ],
              },
      }
    ),
  };
}
