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
};
