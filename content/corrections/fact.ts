import type { Correction } from "../misconceptions";

/** Corrections for the tags the fact_recall diagnoser can emit. */
export const FACT_CORRECTIONS: Record<string, Correction> = {
  "fact.count-on-error": {
    tag: "fact.count-on-error",
    speech: "So close! Count on carefully from the bigger number.",
    caption: "So close — count on from the bigger number.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "fact.returned-addend": {
    tag: "fact.returned-addend",
    speech: "That's one of the numbers. We need to put BOTH groups together.",
    caption: "Put BOTH groups together to add.",
    icon: "➕",
    cpaHint: "stay",
  },
  "fact.added-not-subtracted": {
    tag: "fact.added-not-subtracted",
    speech: "This one takes away. Start with the big number and count back.",
    caption: "Take away — start big and count back.",
    icon: "➖",
    cpaHint: "stay",
  },
  "fact.off-by-one": {
    tag: "fact.off-by-one",
    speech: "Almost! Count back one more time to check.",
    caption: "Almost — count back once more.",
    icon: "🔢",
    cpaHint: "stay",
  },
};
