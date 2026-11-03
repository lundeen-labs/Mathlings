import type { ActivityOf, CpaLevel } from "../../core/types";
import type { Story } from "../story";
import { abstractPraise, abstractStory } from "./shared";

type Balance = ActivityOf<"balance_equation">;

/** Pixel's seesaw of river stones; dots on the empty side when drawn. */
export function balanceStory(_activity: Balance, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  if (level === "pictorial") {
    return {
      ask: "Make both sides even! Put dots on the empty side.",
      icon: "⚖️",
      prop: "dot",
      pieces: "dots",
    };
  }
  return {
    ask: "A puzzle for us! Put stones on the empty side until the seesaw is level.",
    icon: "⚖️",
    prop: "stone",
    pieces: "stones",
  };
}

function balanceValue(activity: Balance): number {
  const side = activity.missing === "right" ? activity.left : activity.right;
  return typeof side === "number" ? side : side.op === "+" ? side.left + side.right : side.left - side.right;
}

export function balancePraise(activity: Balance, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  return `${lead}Both sides are ${balanceValue(activity)}. The seesaw is level!`;
}
