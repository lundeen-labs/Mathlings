import type { Correction } from "../misconceptions";

/** Corrections for the tags the number_line_jump diagnoser can emit. */
export const NUMBER_LINE_CORRECTIONS: Record<string, Correction> = {
  "numberline.didnt-move": {
    tag: "numberline.didnt-move",
    speech: "Let's take the jumps along the line. Hop one number at a time.",
    caption: "Take the jumps — hop one number at a time.",
    icon: "🦘",
    cpaHint: "stay",
  },
  "numberline.off-by-one": {
    tag: "numberline.off-by-one",
    speech: "Almost there! Count your hops again, one at a time.",
    caption: "Almost — recount your hops.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "numberline.added-not-subtracted": {
    tag: "numberline.added-not-subtracted",
    speech: "This one hops BACK. Taking away means jumping to the left.",
    caption: "Taking away — hop to the LEFT.",
    icon: "⬅️",
    cpaHint: "drop-to-concrete",
  },
  "numberline.wrong-direction": {
    tag: "numberline.wrong-direction",
    speech: "Check which way to hop — adding goes right, taking away goes left.",
    caption: "Which way? Adding goes right, taking away goes left.",
    icon: "↔️",
    cpaHint: "stay",
  },
  // Start Here: the hops were counted from 1, not on from the starting number.
  "count.restarted-at-one": {
    tag: "count.restarted-at-one",
    speech: "No need to start at 1. Say the number you are on. Count on from there.",
    caption: "Start on your number, then count on.",
    icon: "▶️",
    cpaHint: "stay",
  },
  // Vine Climb by Tens: the count of the tens went astray on the way.
  "skip.lost-place": {
    tag: "skip.lost-place",
    speech: "Count by tens, one ten for every hop. Say the knot you are on. Then say the next ten at each hop.",
    caption: "Count by tens, one ten for every hop.",
    icon: "🔟",
    cpaHint: "stay",
  },
  // Vine Climb by Tens left where it started: the legacy didnt-move copy says "hop one number at a time",
  // which is wrong on a line where every hop is ten. Words true on Beaker's knots and on the drawn line.
  "skip.didnt-move": {
    tag: "skip.didnt-move",
    speech: "Let's go! Hop to the next ten. Each hop is ten more.",
    caption: "Hop ten at a time.",
    icon: "🔟",
    cpaHint: "stay",
  },
};
