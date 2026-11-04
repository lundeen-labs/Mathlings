import type { Correction } from "../misconceptions";

/** Corrections for the tags the compare_quantity diagnoser can emit. */
export const COMPARE_CORRECTIONS: Record<string, Correction> = {
  "compare.chose-fewer": {
    tag: "compare.chose-fewer",
    speech: "Look again — which bunch has MORE? More means a bigger bunch.",
    caption: "Which bunch has MORE? Find the bigger bunch.",
    icon: "⚖️",
    cpaHint: "drop-to-concrete",
  },
  "compare.false-equal": {
    tag: "compare.false-equal",
    speech: "These bunches are different sizes. Line them up and see which is longer.",
    caption: "Different sizes — line them up to compare.",
    icon: "📏",
    cpaHint: "stay",
  },
  "compare.missed-equal": {
    tag: "compare.missed-equal",
    speech: "Count both again — they might be exactly the same.",
    caption: "Count both — they may be the same.",
    icon: "🟰",
    cpaHint: "stay",
  },
  // Number Showdown's own readings of the same two misses: its cards are numerals, not bunches, and the
  // hint that comes with a correction shows how many are under each number (bananas or dots), so the
  // words send the child there at every tier. The bunch copy above is frozen with its rendered narration.
  "compare.chose-smaller-number": {
    tag: "compare.chose-smaller-number",
    speech: "Look again. Which number is bigger? Look under each number to see how many.",
    caption: "Which number is bigger? Look under each one.",
    icon: "⚖️",
    cpaHint: "drop-to-concrete",
  },
  "compare.false-equal-numbers": {
    tag: "compare.false-equal-numbers",
    speech: "These numbers are not the same. Look under each one to see how many.",
    caption: "Not the same. Look under each number.",
    icon: "🔢",
    cpaHint: "stay",
  },
};
