import type { ActivityOf, CpaLevel } from "../../core/types";
import { slotValue } from "../../player/kernel";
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

export function balancePraise(activity: Balance, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  const shown = activity.missing === "right" ? "left" : "right"; // the side that was already there
  return `${lead}Both sides are ${slotValue(activity, shown)}. The seesaw is level!`;
}
