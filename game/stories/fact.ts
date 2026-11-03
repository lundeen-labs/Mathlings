import type { ActivityOf, CpaLevel } from "../../core/types";
import { answerKey } from "../../player/kernel";
import type { Story } from "../story";

type Fact = ActivityOf<"fact_recall">;

/** Rhythm asks the fact. Fact recall has one presentation, so the copy ignores the tier. */
export function factStory(activity: Fact, _level: CpaLevel): Story {
  const [a, op, b] = activity.fact;
  return {
    ask: `Ribbit, ribbit! What is ${a} ${op === "+" ? "plus" : "minus"} ${b}?`,
    icon: "🐸",
    prop: "coconut",
    pieces: "numbers",
  };
}

export function factPraise(activity: Fact, lead: string, _level: CpaLevel): string {
  const [a, op, b] = activity.fact;
  return `${lead}${a} ${op} ${b} = ${answerKey(activity)}!`;
}
