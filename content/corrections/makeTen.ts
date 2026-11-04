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
  // The number-bond tags (Under the Leaf, Coconut Spill). Their wholes run from 2 to 10, so the copy
  // talks about parts and "all of them", never about ten, and each line is true of both boards.
  "bond.part-as-whole": {
    tag: "bond.part-as-whole",
    speech: "That part has all of them. A part is only some of them.",
    caption: "A part is only some of them.",
    icon: "🧩",
    cpaHint: "drop-to-concrete",
  },
  "bond.repeated-part": {
    tag: "bond.repeated-part",
    speech: "That is the part you can see. Count on from it to all of them.",
    caption: "That's the part you see. Count on to all.",
    icon: "👀",
    cpaHint: "stay",
  },
  "bond.off-by-one": {
    tag: "bond.off-by-one",
    speech: "Almost! Count both parts again, one at a time.",
    caption: "Almost — count both parts again.",
    icon: "🔢",
    cpaHint: "stay",
  },
  // Coconut Spill: some coconuts (dots) were left on the sand, in neither group. Not a count slip, so
  // it points at the ones left out rather than asking for a recount.
  "bond.left-out": {
    tag: "bond.left-out",
    speech: "Some are not in a group. Put every one in a group.",
    caption: "Put every one in a group.",
    icon: "👐",
    cpaHint: "stay",
  },
  "bond.repeated-split": {
    tag: "bond.repeated-split",
    speech: "That is the way we saw at the start, even turned around. Try a new way!",
    caption: "Same split as the start. Try a new way!",
    icon: "🔀",
    cpaHint: "stay",
  },
  "bond.parts-exceed-whole": {
    tag: "bond.parts-exceed-whole",
    speech: "Too many! The two parts together make all of them, not more.",
    caption: "Both parts together make all of them, not more.",
    icon: "➖",
    cpaHint: "drop-to-concrete",
  },
};
