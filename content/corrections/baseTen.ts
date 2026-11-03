import type { Correction } from "../misconceptions";

/** Corrections for the tags the base_ten_compose diagnoser can emit. */
export const BASE_TEN_CORRECTIONS: Record<string, Correction> = {
  "baseten.tens-ones-swapped": {
    tag: "baseten.tens-ones-swapped",
    speech: "The tens and ones got swapped. The tens go first — they're the long sticks.",
    caption: "Tens and ones swapped — tens (the long sticks) go first.",
    icon: "🔀",
    cpaHint: "drop-to-concrete",
  },
  "baseten.miscounted-ones": {
    tag: "baseten.miscounted-ones",
    speech: "The tens are right! Count the singles one more time.",
    caption: "Tens are right — recount the singles.",
    icon: "🟦",
    cpaHint: "stay",
  },
  "baseten.miscounted-tens": {
    tag: "baseten.miscounted-tens",
    speech: "Count the long sticks again — each one is a group of ten.",
    caption: "Recount the long sticks — each one is ten.",
    icon: "🟩",
    cpaHint: "stay",
  },
};
