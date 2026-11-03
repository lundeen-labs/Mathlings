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
};
