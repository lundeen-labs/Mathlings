import type { ActivityOf, HintStep, Op } from "../../core/types";
import { answerKey } from "../../player/kernel";
import { counted, rung, type ResolvedHint } from "./shared";

/** The fact-recall family's four-rung ladder. */
export function factHints(activity: ActivityOf<"fact_recall">): Record<HintStep, ResolvedHint> {
  const [a, op, b] = activity.fact;
  if (activity.variant === "within_5") return fiveFingerFact(a, op, b, answerKey(activity));
  return factRecall(a, op, b, answerKey(activity));
}

/** "1 finger", "4 fingers". */
function fingers(n: number): string {
  return counted(n, "finger", "fingers");
}

/**
 * Five-Finger Facts: every number is 5 or less, so it fits on one hand. The rungs say to show the fact
 * on the child's own fingers (true at every tier: the hands on screen, the dots and the bare fact),
 * and say the answer only on the worked rung.
 */
function fiveFingerFact(a: number, op: Op, b: number, result: number): Record<HintStep, ResolvedHint> {
  const word = opWord(op);
  const adding = op === "+";
  // A zero adds or takes away no fingers, so there is no counting on or back to point at.
  const zero = adding ? Math.min(a, b) === 0 : b === 0;
  return {
    nudge: rung(
      "nudge",
      `What is ${a} ${word} ${b}? You can show it on your fingers.`,
      `What is ${a} ${word} ${b}? Use your fingers.`
    ),
    strategy: adding
      ? rung(
          "strategy",
          `Hold up ${fingers(a)} on one hand and ${fingers(b)} on the other. Count all the fingers up.`,
          `${fingers(a)} up, then ${fingers(b)} up. Count them all.`
        )
      : rung(
          "strategy",
          `Hold up ${fingers(a)}. Fold down ${b}. Count the fingers still up.`,
          `${fingers(a)} up, fold ${b} down. Count what is still up.`
        ),
    narrowed: zero
      ? rung(
          "narrowed",
          adding ? "Adding zero puts up no more fingers, so nothing changes." : "Taking away zero folds no fingers down, so nothing changes.",
          adding ? "Adding zero changes nothing." : "Taking away zero changes nothing."
        )
      : adding
        ? rung(
            "narrowed",
            `Start at ${Math.max(a, b)} and count on ${Math.min(a, b)} more, one finger at a time.`,
            `Begin at ${Math.max(a, b)}, then count on ${Math.min(a, b)}.`
          )
        : rung(
            "narrowed",
            `Start at ${a} and count back ${b}, folding one finger each time.`,
            `Begin at ${a}, then count back ${b}.`
          ),
    worked: rung(
      "worked",
      adding
        ? `Watch: ${fingers(a)} and ${fingers(b)} make ${fingers(result)}. So ${a} ${word} ${b} is ${result}. Now you try.`
        : `Watch: I hold up ${fingers(a)} and fold ${b} down. ${fingers(result)} ${result === 1 ? "is" : "are"} still up. So ${a} ${word} ${b} is ${result}. Now you try.`,
      `${a} ${op} ${b} = ${result}. Now you try!`,
      {
        workedExample: {
          steps: adding
            ? [`Hold up ${fingers(a)}.`, `Hold up ${fingers(b)} more.`, `Count them all: ${result}.`, `So ${a} plus ${b} is ${result}.`, "Now you try."]
            : [`Hold up ${fingers(a)}.`, `Fold down ${b}.`, `Count the fingers still up: ${result}.`, `So ${a} minus ${b} is ${result}.`, "Now you try."],
        },
      }
    ),
  };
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
