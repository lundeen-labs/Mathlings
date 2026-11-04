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
    speech: "That number is already on this side. Find the number that moved to this side.",
    caption: "That one is already here. Find the one that moved.",
    icon: "🔁",
    cpaHint: "drop-to-concrete",
  },
  // Mystery Stone: the two numbers shown were added when the box needed taking away, or the other way.
  // A correction is shown only on the boards (never on the pad), so it talks about the stones' sides,
  // never about a box (the boards draw none) or a typed number; counting both sides shows the miss
  // either way.
  "equality.wrong-operation": {
    tag: "equality.wrong-operation",
    speech: "Count each side again. Do both sides make the same?",
    caption: "Count each side. Do they match?",
    icon: "🔍",
    cpaHint: "drop-to-concrete",
  },
  // Swap Sides and Mystery Stone: what a whole side makes was given for the missing number, which is
  // one number of its side ("3 + 5 = 5 + ?" answered 8; "3 + ? = 8" answered 8; "8 − ? = 5" with 5
  // taken off). The "= means the answer goes here" reading of an operand, so it drops to the stones like
  // `equality.operator-on-equals` does; that tag's copy ("make them level", "don't just add it up")
  // fits neither board, and its rendered narration stays as it is for the default kind. The boards
  // draw the missing number as "?" and draw no box (the one box-like thing on a take-away board is the
  // basket the stones go into), so the copy says "the missing number", never "the box".
  "equality.total-in-box": {
    tag: "equality.total-in-box",
    speech: "That is what the other side makes. The missing number is only one part.",
    caption: "The missing number is one part, not a side.",
    icon: "☝️",
    cpaHint: "drop-to-concrete",
  },
};
