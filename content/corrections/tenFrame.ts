import type { Correction } from "../misconceptions";

/**
 * Corrections for the tags the ten_frame_build diagnoser can emit. Each is shown over the story board
 * and over the pictorial board, so it names what is true of both ("each one", "the frame"); the pad
 * never shows a correction (`ActivityPlayer` holds board corrections back there).
 */
export const TEN_FRAME_CORRECTIONS: Record<string, Correction> = {
  "tenframe.off-by-one": {
    tag: "tenframe.off-by-one",
    speech: "So close! Let's count them one more time, together.",
    caption: "So close — let's count them again.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "tenframe.frame-confusion": {
    tag: "tenframe.frame-confusion",
    speech: "Check how many tens you filled. Ten full spaces make one ten.",
    caption: "Count the full tens — ten spaces make one ten.",
    icon: "🔟",
    cpaHint: "drop-to-concrete",
  },
  // Firefly Count: the numeral is over the count, or under it. The jar is an optional organiser and the child
  // may answer with fireflies still outside it, so the words name every one, never the jar's spaces.
  "count.double-counted": {
    tag: "count.double-counted",
    speech: "Some got counted twice. Count each one just once.",
    caption: "Count each one just once.",
    icon: "☝️",
    cpaHint: "stay",
  },
  "count.skipped": {
    tag: "count.skipped",
    speech: "Some got missed. Count every one, one at a time.",
    caption: "Count every one. Leave none out.",
    icon: "🔍",
    cpaHint: "stay",
  },
  // One More Banana: the basket left as it was, or changed the other way.
  "onemore.no-change": {
    tag: "onemore.no-change",
    speech: "It is still the same number. One more or one less changes it by one.",
    caption: "Still the same. Change it by one.",
    icon: "↕️",
    cpaHint: "stay",
  },
  "onemore.wrong-direction": {
    tag: "onemore.wrong-direction",
    speech: "That went the other way. One more means add one. One less means take one away.",
    caption: "One more: add one. One less: take one away.",
    icon: "🔄",
    cpaHint: "drop-to-concrete",
  },
  // Hop On the Log: the number already there was put on again.
  "join.repeated-start": {
    tag: "join.repeated-start",
    speech: "That added the starting number again. Add only the ones that join, then count them all.",
    caption: "Add only the ones that join, then count them all.",
    icon: "➕",
    cpaHint: "stay",
  },
};
