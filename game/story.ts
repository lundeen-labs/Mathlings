/**
 * Story framing — every activity is a small favour the companion asks for, not a
 * worksheet question ("I'm hungry! Put 7 berries in my basket" rather than "Put 7
 * dots on the ten-frame"). Narrative framing is the cheapest engagement lever the
 * research found (Moose Math, Endless Numbers): the math is unchanged, the child
 * is now *helping someone*.
 *
 * Also owns the PROCESS praise for the celebration beat. It describes what the
 * child did ("You put in 7 berries, one at a time!"), never who they are ("you're
 * so smart") — Mueller & Dweck: ability praise lowers persistence after failure.
 *
 * Pure functions of the activity, so the copy is unit-tested and always agrees
 * with the numbers being graded.
 */

import type { Activity } from "../core/types";

/** How a scene entity kind is skinned for a given activity. */
export type PieceSkin = "berry" | "block" | "tower" | "frog" | "stone" | "plain";

export interface Story {
  /** What the companion says — the instruction, in the story's voice. */
  ask: string;
  /** A short emoji cue beside the ask (decorative; the words carry the meaning). */
  icon: string;
  /** The noun for the pieces the child moves ("berries"), for captions. */
  pieces: string;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

export function storyFor(activity: Activity): Story {
  switch (activity.type) {
    case "ten_frame_build":
      return {
        ask: `I'm hungry! Put ${activity.target} ${plural(activity.target, "berry", "berries")} in my basket.`,
        icon: "🫐",
        pieces: "berries",
      };
    case "make_ten":
      return {
        ask: `${activity.addend} ${plural(activity.addend, "berry is", "berries are")} in the basket. Add more to fill it up to 10!`,
        icon: "🧺",
        pieces: "berries",
      };
    case "number_line_jump":
      return {
        ask: `Help me hop to ${activity.target}! Drag me along the log.`,
        icon: "🐸",
        pieces: "hops",
      };
    case "base_ten_compose":
      return {
        ask: `Let's build ${activity.value}! Use towers of ten and single blocks.`,
        icon: "🧱",
        pieces: "blocks",
      };
    case "balance_equation":
      return {
        ask: "Make the seesaw even! Put stones on the empty side.",
        icon: "⚖️",
        pieces: "stones",
      };
    case "compare_quantity":
      return { ask: "Which pile has more? Or are they the same?", icon: "👀", pieces: "piles" };
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return {
        ask: `Can you help me? What is ${a} ${op === "+" ? "plus" : "minus"} ${b}?`,
        icon: "🤔",
        pieces: "numbers",
      };
    }
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** The skin a scene entity kind wears for this activity's story. */
export function skinFor(activity: Activity, kind: string): PieceSkin {
  if (kind === "counter") return "berry";
  if (kind === "unit") return "block";
  if (kind === "rod") return "tower";
  if (kind === "marker") return "frog";
  if (kind === "weight") return "stone";
  void activity;
  return "plain";
}

function balanceValue(activity: Extract<Activity, { type: "balance_equation" }>): number {
  const side = activity.missing === "right" ? activity.left : activity.right;
  return typeof side === "number" ? side : side.op === "+" ? side.left + side.right : side.left - side.right;
}

/**
 * Process praise for a correct answer. `firstTry === false` leads with the
 * persistence ("You kept trying…") — the effort is what gets named.
 */
export function praiseFor(activity: Activity, firstTry: boolean): string {
  const lead = firstTry ? "" : "You kept trying! ";
  switch (activity.type) {
    case "ten_frame_build":
      return `${lead}You put in ${activity.target} ${plural(activity.target, "berry", "berries")}, one at a time!`;
    case "make_ten":
      return `${lead}${activity.addend} and ${10 - activity.addend} make 10!`;
    case "number_line_jump":
      return `${lead}You hopped me to ${activity.target}!`;
    case "base_ten_compose": {
      const tens = Math.floor(activity.value / 10);
      const ones = activity.value % 10;
      return `${lead}${tens} ${plural(tens, "ten", "tens")} and ${ones} ${plural(ones, "one", "ones")} make ${activity.value}!`;
    }
    case "balance_equation": {
      const v = balanceValue(activity);
      return `${lead}Both sides are ${v}. It's even!`;
    }
    case "compare_quantity":
      return `${lead}You looked carefully at ${activity.a} and ${activity.b}!`;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return `${lead}${a} ${op} ${b} = ${op === "+" ? a + b : a - b}!`;
    }
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
