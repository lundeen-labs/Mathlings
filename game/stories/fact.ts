import type { ActivityOf, CpaLevel } from "../../core/types";
import { answerKey } from "../../player/kernel";
import type { Story } from "../story";

type Fact = ActivityOf<"fact_recall">;

/**
 * Rhythm asks Quick Facts, which have one presentation, so that copy ignores the tier. Five-Finger
 * Facts are Zen's, at Hammock Hollow (slow and calm): the ask follows the tier, the fingers on hands,
 * then dots, then the fact alone.
 */
export function factStory(activity: Fact, level: CpaLevel): Story {
  const [a, op, b] = activity.fact;
  const word = op === "+" ? "plus" : "minus";
  if (activity.variant === "within_5") {
    const look = level === "concrete" ? " Look at the fingers." : level === "pictorial" ? " Look at the dots." : "";
    return {
      ask: `Let's go slowly. What is ${a} ${word} ${b}?${look}`,
      icon: "🖐️",
      prop: "plain",
      pieces: "fingers",
    };
  }
  return {
    ask: `Ribbit, ribbit! What is ${a} ${word} ${b}?`,
    icon: "🐸",
    prop: "coconut",
    pieces: "numbers",
  };
}

export function factPraise(activity: Fact, lead: string, level: CpaLevel): string {
  const [a, op, b] = activity.fact;
  if (activity.variant === "within_5" && level === "concrete") {
    const result = answerKey(activity);
    const fingers = `${result} ${result === 1 ? "finger" : "fingers"}`;
    return op === "+"
      ? `${lead}${a} and ${b} more make ${fingers} up. ${a} + ${b} = ${result}!`
      : `${lead}${result === 0 ? "No fingers are" : `${fingers} ${result === 1 ? "is" : "are"}`} still up. ${a} - ${b} = ${result}!`;
  }
  return `${lead}${a} ${op} ${b} = ${answerKey(activity)}!`;
}
