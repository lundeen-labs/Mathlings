import type { ActivityOf, CpaLevel, Expr } from "../../core/types";
import { answerKey, slotValue } from "../../player/kernel";
import { tiersFor } from "../../core/kind";
import type { Story } from "../story";
import { abstractPraise, abstractStory } from "./shared";

type Balance = ActivityOf<"balance_equation">;

/** A side as written on the board, the unknown operand filled with `box`; minus as "−". */
function sideText(e: Expr, box?: { unknown: "left" | "right"; value: number }): string {
  if (typeof e === "number") return String(e);
  const left = box?.unknown === "left" ? box.value : e.left;
  const right = box?.unknown === "right" ? box.value : e.right;
  return `${left} ${e.op === "-" ? "−" : "+"} ${right}`;
}

/**
 * "? − 3 = 5" is played only as the sentence (`tiersFor`), so whatever level it is asked at, its
 * copy is the sentence's: the player never draws it any other way.
 */
const sentenceOnly = (activity: Balance) => tiersFor(activity).every((tier) => tier === "abstract");

/** The end of every Swap Sides and Mystery Stone ask: the seesaw weighs only on Done (`BalanceScale`). */
export const WEIGH_ON_DONE = "Then press Done to see if it balances!";

/**
 * Pixel's seesaw of river stones; dots on the empty side when drawn. Swap Sides and Mystery Stone
 * start with stones on the missing pan already: the known part of a sum (add more), or the first
 * number of a take-away (take some off). Their seesaw rests on blocks until Done, so their asks never
 * say to add stones "until it balances": the child puts on what they think, then presses Done to see
 * (fix-verify, 2026-11-05). Their copy says "balances", since "level" is one of the banned child words
 * (`story/terms.ts`); the legacy kind's copy is frozen as it was.
 */
export function balanceStory(activity: Balance, level: CpaLevel): Story {
  if (level === "abstract" || sentenceOnly(activity)) return abstractStory();
  const side = activity[activity.missing];
  const operand = activity.unknown !== undefined && typeof side !== "number";
  const take = operand && side.op === "-";
  if (level === "pictorial") {
    const ask = !operand
      ? "Make both sides even! Put dots on the empty side."
      : activity.variant === "turnaround"
        ? `Both sides use the same numbers. Add the dots you think are missing. ${WEIGH_ON_DONE}`
        : take
          ? `Take off the dots you think are too many. ${WEIGH_ON_DONE}`
          : `Add the dots you think go with the box. ${WEIGH_ON_DONE}`;
    return { ask, icon: "⚖️", prop: "dot", pieces: "dots" };
  }
  const ask = !operand
    ? "A puzzle for us! Put stones on the empty side until the seesaw is level."
    : activity.variant === "turnaround"
      ? `A puzzle for us! Both sides use the same numbers. Add the stones you think are missing. ${WEIGH_ON_DONE}`
      : take
        ? `A puzzle for us! Take off the stones you think are too many. ${WEIGH_ON_DONE}`
        : `A puzzle for us! Some stones are missing from a pan. Put on the ones you think are missing. ${WEIGH_ON_DONE}`;
  return { ask, icon: "⚖️", prop: "stone", pieces: "stones" };
}

export function balancePraise(activity: Balance, lead: string, level: CpaLevel): string {
  if (level === "abstract" || sentenceOnly(activity)) return abstractPraise(activity, lead);
  const shown = activity.missing === "right" ? "left" : "right"; // the side that was already there
  const side = activity[activity.missing];
  if (activity.unknown === undefined || typeof side === "number") return `${lead}Both sides are ${slotValue(activity, shown)}. The seesaw is level!`;
  // Name both sides with the box filled: the turnaround, or the finished number sentence.
  const filled = sideText(side, { unknown: activity.unknown, value: answerKey(activity) });
  const other = sideText(activity[shown]);
  if (activity.variant === "turnaround") return `${lead}${other} and ${filled} are both ${slotValue(activity, shown)}. The seesaw balances!`;
  const [first, second] = activity.missing === "left" ? [filled, other] : [other, filled];
  return `${lead}${first} = ${second}. The seesaw balances!`;
}
