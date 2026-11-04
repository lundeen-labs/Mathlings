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
  // Bamboo Bundler's own readings of the same three misses, in the words its hints use ("tens" and "ones
  // left over", naming neither tier's pieces): the copy above is frozen with its rendered narration.
  "baseten.bundle-tens-ones-swapped": {
    tag: "baseten.bundle-tens-ones-swapped",
    speech: "The tens and ones got swapped. The first digit tells how many tens to make.",
    caption: "Tens and ones swapped — the first digit is the tens.",
    icon: "🔀",
    cpaHint: "drop-to-concrete",
  },
  "baseten.bundle-miscounted-ones": {
    tag: "baseten.bundle-miscounted-ones",
    speech: "The tens are right! Count the ones left over one more time.",
    caption: "Tens are right — recount the ones.",
    icon: "🟦",
    cpaHint: "stay",
  },
  "baseten.bundle-miscounted-tens": {
    tag: "baseten.bundle-miscounted-tens",
    speech: "Count the tens again. Every ten ones make one ten.",
    caption: "Recount the tens — ten ones make one ten.",
    icon: "🟩",
    cpaHint: "stay",
  },
};
