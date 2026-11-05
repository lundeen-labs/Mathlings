import type { ActivityOf, CpaLevel } from "../../core/types";
import type { Story } from "../story";
import { numberLineTheme } from "../guides";
import { abstractPraise, abstractStory, plural } from "./shared";

type NumberLine = ActivityOf<"number_line_jump">;

/**
 * The three Wave 1a counting lines on Beaker's vines. Each ask gives the start and how far to count,
 * never the landing, because finding the landing is the counting: Start Here counts on from 6 or
 * more, Vine Climb by Tens counts tens on knots ten apart, Coconut Countdown counts back from past ten.
 */
function countingStory(activity: NumberLine, level: "concrete" | "pictorial"): Story | undefined {
  const { start, target } = activity;
  const pictorial = level === "pictorial";
  const prop = pictorial ? "pin" : "beaker";
  const icon = pictorial ? "✏️" : "🐒";
  switch (activity.variant) {
    case "count_on_from": {
      const hops = target - start;
      return {
        ask: pictorial
          ? `Start at ${start}. Hop forward ${hops} more. Where does the marker land?`
          : `Ooh! I start on knot ${start}. Count on ${hops} more! Where do I land?`,
        icon,
        prop,
        pieces: pictorial ? "hops" : "swings",
      };
    }
    case "decades": {
      const tens = (target - start) / (activity.interval ?? 10);
      // "Swing 3 tens" reads as nothing a child does, and "swing over 3 knots" can be heard as passing
      // them: the count is of swings, one knot each, as on the pictorial line it is of hops.
      const times = tens === 1 ? "once" : `${tens} times`;
      const knots = tens === 1 ? "Swing once, to the next knot!" : `Swing ${tens} times, one knot each time!`;
      return {
        ask: pictorial
          ? `Each hop is ten more. Start at ${start}. Hop ${times}. Where does the marker land?`
          : start === 0
            ? `Ooh! Each knot is ten more. ${knots} Where do I land?`
            : `Ooh! I'm on knot ${start}. Each knot is ten more. ${knots} Where do I land?`,
        icon,
        prop,
        pieces: pictorial ? "hops" : "swings",
      };
    }
    case "count_back": {
      const hops = start - target;
      return {
        ask: pictorial
          ? `Start at ${start}. Hop back ${hops}. Where does the marker land?`
          : `Ooh! I'm on knot ${start}. Count back ${hops}! Where do I land?`, // no coconut is drawn yet
        icon,
        prop,
        pieces: pictorial ? "hops" : "swings",
      };
    }
    default:
      return undefined;
  }
}

/** The praise for the three counting lines, naming the count the child made. */
function countingPraise(activity: NumberLine, lead: string, level: "concrete" | "pictorial"): string | undefined {
  const { start, target } = activity;
  const what = level === "pictorial" ? "You hopped the marker" : "You swung me";
  switch (activity.variant) {
    case "count_on_from":
      return `${lead}${what} from ${start} to ${target}. That is counting on!`;
    case "decades":
      return `${lead}${what} from ${start} to ${target}. That is counting by tens!`;
    case "count_back":
      return `${lead}${what} back from ${start} to ${target}. That is counting back!`;
    default:
      return undefined;
  }
}

/** By board theme: monkeys on the bed, Beaker on the vines, Rhythm on the lily pads; a marker when drawn. */
export function numberLineStory(activity: NumberLine, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  const counting = countingStory(activity, level);
  if (counting !== undefined) return counting;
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

/**
 * The number line's praise. `_strategy` is the celebrated answer's strategy (`player/strategy.ts`), the
 * hook Count On From the Bigger's copy reads (its package writes it, contract wave-1b.md E14); no kind
 * with items names a strategy yet, so the praise does not depend on it.
 */
export function numberLinePraise(activity: NumberLine, lead: string, level: CpaLevel, _strategy?: string): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  const counting = countingPraise(activity, lead, level);
  if (counting !== undefined) return counting;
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
