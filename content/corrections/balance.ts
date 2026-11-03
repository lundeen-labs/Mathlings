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
};
