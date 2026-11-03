import type { Correction } from "../misconceptions";

/** Corrections for the tags the balance_equation diagnoser can emit. */
export const BALANCE_CORRECTIONS: Record<string, Correction> = {
  "equality.operator-on-equals": {
    tag: "equality.operator-on-equals",
    speech: "The equals sign means BOTH sides match. Make both sides level, don't just add it up.",
    caption: "Equals means both sides match — make them level.",
    icon: "⚖️",
    cpaHint: "drop-to-concrete",
  },
  "equality.off-by-one": {
    tag: "equality.off-by-one",
    speech: "Almost balanced! Add or take one to make both sides the same.",
    caption: "Almost balanced — both sides must match.",
    icon: "🟰",
    cpaHint: "stay",
  },
  // Swap Sides: the number already beside the box was put in it again.
  "properties.turnaround-unknown": {
    tag: "properties.turnaround-unknown",
    speech: "That number is already on this side. Find the number that swapped over.",
    caption: "That one is already here. Find the one that swapped.",
    icon: "🔁",
    cpaHint: "drop-to-concrete",
  },
  // Mystery Stone: the two numbers shown were added when the box needed taking away, or the other way.
  // Putting the number back in the box shows it either way.
  "equality.wrong-operation": {
    tag: "equality.wrong-operation",
    speech: "Put your number in the box, then check. Do both sides make the same?",
    caption: "Try your number in the box. Do both sides match?",
    icon: "🔍",
    cpaHint: "drop-to-concrete",
  },
};
