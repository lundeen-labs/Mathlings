import type { ActivityOf, CpaLevel } from "../../core/types";
import type { Story } from "../story";
import { numberLineTheme } from "../guides";
import { abstractPraise, abstractStory, plural } from "./shared";

type NumberLine = ActivityOf<"number_line_jump">;

/** By board theme: monkeys on the bed, Beaker on the vines, Rhythm on the lily pads; a marker when drawn. */
export function numberLineStory(activity: NumberLine, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  if (level === "pictorial") {
    return {
      ask: `Hop to ${activity.target}! Move the marker along the number line.`,
      icon: "✏️",
      prop: "pin",
      pieces: "hops",
    };
  }
  const { start, target } = activity;
  const step = target - start;
  switch (numberLineTheme(activity)) {
    case "bed": {
      const fell = -step;
      return {
        ask: `${start} little monkeys jumping on the bed! ${fell} fell off and bumped ${fell === 1 ? "his head" : "their heads"}. Hop me back: how many are still jumping?`,
        icon: "🐒",
        prop: "monkey",
        pieces: "monkeys",
      };
    }
    case "vines":
      return {
        ask:
          start === 0
            ? `Wheee! Swing me to ${target}! Drag me along the vines.`
            : `Ooh! I'm on vine ${start}. Swing ${step} more! Where do I land?`,
        icon: "🐒",
        prop: "beaker",
        pieces: "swings",
      };
    default:
      return {
        ask:
          target === 10 && start > 0
            ? `Plip, plop! I'm on lily pad ${start}. Leap frog to lily pad 10!`
            : `Leap frog! I'm on lily pad ${start}. Leap ${step} more! Where do I land?`,
        icon: "🐸",
        prop: "frog",
        pieces: "leaps",
      };
  }
}

export function numberLinePraise(activity: NumberLine, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  if (level === "pictorial") return `${lead}You hopped the marker to ${activity.target}!`;
  switch (numberLineTheme(activity)) {
    case "bed":
      return `${lead}${activity.start} take away ${activity.start - activity.target} leaves ${activity.target} ${plural(activity.target, "monkey", "monkeys")} on the bed!`;
    case "vines":
      return `${lead}You swung me to ${activity.target}, one vine at a time!`;
    default:
      return `${lead}You leaped Rhythm to lily pad ${activity.target}!`;
  }
}
