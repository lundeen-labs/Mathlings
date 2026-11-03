import type { Correction } from "../misconceptions";

/** Corrections for the tags the make_ten diagnoser can emit. */
export const MAKE_TEN_CORRECTIONS: Record<string, Correction> = {
  "maketen.filled-to-ten-total": {
    tag: "maketen.filled-to-ten-total",
    speech: "We want how many MORE to reach ten, not ten itself. Let's see the empty spaces.",
    caption: "How many MORE to reach ten? Look at the empty spaces.",
    icon: "➕",
    cpaHint: "drop-to-concrete",
  },
  "maketen.repeated-addend": {
    tag: "maketen.repeated-addend",
    speech: "That's the number we started with. How many spaces are left to fill the ten?",
    caption: "That's the start number — count the spaces still empty.",
    icon: "🪟",
    cpaHint: "stay",
  },
  "maketen.off-by-one": {
    tag: "maketen.off-by-one",
    speech: "Almost! Count the empty spaces one more time.",
    caption: "Almost — recount the empty spaces.",
    icon: "🔢",
    cpaHint: "stay",
  },
};
