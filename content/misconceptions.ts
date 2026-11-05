/**
 * Tag → child-friendly correction. On a wrong answer the engine diagnoses a
 * misconception id (`player/diagnose`), looks it up here, and speaks/shows the
 * correction — naming the misconception ("you compared the wrong digit"), never
 * just "wrong" (spec §4.3, §8). Copy is **process praise** (Dweck): it talks
 * about the strategy/what to look at, never the child's ability.
 *
 * `cpaHint` tells the player whether to drop the child back to a more concrete
 * CPA level: the conceptual reversals (a swapped place value, "= means answer
 * goes here", choosing the smaller set, filling to ten instead of finding the
 * gap, adding when the jump goes back) need the concrete model again; ordinary
 * count slips (off-by-one) only need a nudge, so they `stay`.
 */
export interface Correction {
  tag: string;
  /** Spoken line for pre-readers (Howler narration layer). */
  speech: string;
  /** On-screen line — color is never the only signal; pairs with `icon`. */
  caption: string;
  /** A single glyph reinforcing the message (color + icon, never color alone). */
  icon: string;
  cpaHint: "drop-to-concrete" | "stay";
}

export const CORRECTIONS: Record<string, Correction> = {
  // ---- ten_frame_build ----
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

  // ---- make_ten ----
  "maketen.filled-to-ten-total": {
    tag: "maketen.filled-to-ten-total",
    // Only a whole of ten emits this tag; "the missing part" is true of the raft's empty spaces and of the leaf.
    speech: "We want how many MORE to reach ten, not ten itself. Let's look at the missing part.", // spoken line
    caption: "How many MORE to reach ten? Look at the missing part.", // on-screen line
    icon: "➕",
    cpaHint: "drop-to-concrete",
  },
  "maketen.repeated-addend": {
    tag: "maketen.repeated-addend",
    // Said for every whole (ten on the raft, any whole in the shells or under the leaf), so it never names ten.
    speech: "That's the number we started with. How many more do we need?", // spoken line
    caption: "That's the start number. How many more?", // on-screen line
    icon: "🪟",
    cpaHint: "stay",
  },
  "maketen.off-by-one": {
    tag: "maketen.off-by-one",
    // True of every make-ten board: empty spaces on the raft and in the shells, bananas on the leaf.
    speech: "Almost! Let's count them one more time, slowly.", // spoken line
    caption: "Almost. Count them again.", // on-screen line
    icon: "🔢",
    cpaHint: "stay",
  },

  // ---- compare_quantity ----
  // The words are true of every compare board: two banana bunches (Bigger Bunch), two numerals
  // (Number Showdown) and a numeral beside a bunch (Count and Compare). So they say "side" and
  // "number", never "bunch" alone, and never "line them up" (two numerals cannot be lined up).
  "compare.chose-fewer": {
    tag: "compare.chose-fewer", // the child picked the side with fewer
    speech: "Look again. Which side has more? More means the bigger number.", // spoken line
    caption: "Which side has more? Find the bigger number.", // on-screen line
    icon: "⚖️", // a balance: which side is heavier
    cpaHint: "drop-to-concrete", // a reversal: the bananas help again
  },
  "compare.false-equal": {
    tag: "compare.false-equal", // the child said "same" for two different amounts
    speech: "These two are not the same. Count each side, then compare.", // spoken line
    caption: "Not the same. Count each side, then compare.", // on-screen line
    icon: "📏", // a ruler: measure, then compare
    cpaHint: "stay", // a slip: a nudge is enough
  },
  "compare.missed-equal": {
    tag: "compare.missed-equal", // the child picked a side when both are the same
    speech: "Look at both sides again. They might be exactly the same.", // spoken line
    caption: "Look again. They may be the same.", // on-screen line
    icon: "🟰", // the equals sign
    cpaHint: "stay", // a slip: a nudge is enough
  },

  // ---- number_line_jump ----
  "numberline.didnt-move": {
    tag: "numberline.didnt-move",
    speech: "Let's take the jumps along the line. Hop one number at a time.",
    caption: "Take the jumps — hop one number at a time.",
    icon: "🦘",
    cpaHint: "stay",
  },
  "numberline.off-by-one": {
    tag: "numberline.off-by-one",
    speech: "Almost there! Count your hops again, one at a time.",
    caption: "Almost — recount your hops.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "numberline.added-not-subtracted": {
    tag: "numberline.added-not-subtracted",
    speech: "This one hops BACK. Taking away means jumping to the left.",
    caption: "Taking away — hop to the LEFT.",
    icon: "⬅️",
    cpaHint: "drop-to-concrete",
  },
  "numberline.wrong-direction": {
    tag: "numberline.wrong-direction",
    speech: "Check which way to hop — adding goes right, taking away goes left.",
    caption: "Which way? Adding goes right, taking away goes left.",
    icon: "↔️",
    cpaHint: "stay",
  },

  // ---- base_ten_compose ----
  "baseten.tens-ones-swapped": {
    tag: "baseten.tens-ones-swapped",
    speech: "The tens and ones got swapped. The tens go first: each long stick or tied bundle is a ten.", // true on the rods board and on the loose bundler board
    caption: "Tens and ones swapped — the tens go first.", // on-screen line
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
    speech: "Count the tens again: each long stick or tied bundle is a group of ten.", // true on the rods board and on the loose bundler board
    caption: "Recount the tens — each stick of ten or bundle is ten.", // on-screen line
    icon: "🟩",
    cpaHint: "stay",
  },

  // ---- fact_recall ----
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

  // ---- balance_equation ----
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

  // ---- kinds added by curriculum wave 1a (docs/curriculum/architecture.md §4) ----
  "bond.part-as-whole": {
    tag: "bond.part-as-whole", // gave the whole when one part was asked for
    speech: "That is all of them together. How many are in the missing part?", // names the part and the whole
    caption: "That's the whole. Find the missing part.", // on-screen line
    icon: "🧩", // a puzzle piece: one part is missing
    cpaHint: "drop-to-concrete", // a part-whole mix-up needs the pieces back
  },
  "skip.lost-place": { // correction for landing a stop of ten too far or too short
    tag: "skip.lost-place", // landed one stop of ten too far or too short
    speech: "Count the knots again, ten each time: ten, twenty, thirty.", // re-voices counting by tens
    caption: "Count by tens again: 10, 20, 30.", // on-screen line
    icon: "🔟", // tens
    cpaHint: "stay", // a counting slip only needs a nudge
  },
  "pv.ten-not-unit": { // correction for the right amount left as ten loose singles
    tag: "pv.ten-not-unit", // the right amount, but ten singles left loose
    speech: "You have the right amount! Now tie each ten into a bundle.", // praises the count, asks for the bundle
    caption: "Right amount! Tie ten singles into one bundle.", // on-screen line
    icon: "🎋", // a bamboo bundle
    cpaHint: "stay", // the count is right; only the grouping is missing
  },
  "properties.turnaround-unknown": { // correction for copying the number in the same place instead of the same amount
    tag: "properties.turnaround-unknown", // copied the number in the same place instead of the same amount
    speech: "Both sides have the same numbers, just turned around. Which number is still missing?", // names the turn-around
    caption: "Same numbers, turned around. Which one is missing?", // on-screen line
    icon: "🔄", // turned around
    cpaHint: "drop-to-concrete", // seeing both pans balance shows it best
  },
  "fact.missing-off-by-one": { // correction for a missing number one away from the answer
    tag: "fact.missing-off-by-one", // one away from the missing number in "? + 3 = 5" or "8 - ? = 6"
    speech: "So close! Count from the number you can see to the other one again.", // no direction: right for adding and taking away
    caption: "So close — count again from the number you see.", // on-screen line
    icon: "🔢", // counting
    cpaHint: "stay", // a counting slip only needs a nudge
  },
  "fact.added-the-visible": { // correction for adding the two shown numbers instead of finding the missing one
    tag: "fact.added-the-visible", // added the two numbers that are shown instead of finding the missing one
    speech: "The box is a missing part. What number makes the two sides match?", // re-frames the blank as a part
    caption: "Find the missing part that makes it true.", // on-screen line
    icon: "🔍", // look for the missing number
    cpaHint: "drop-to-concrete", // the pieces show the missing part
  },
};

/** Look up a correction; tolerant of an undefined tag (generic-feedback path). */
export function correctionFor(tag: string | undefined): Correction | undefined {
  if (tag === undefined) return undefined;
  return CORRECTIONS[tag];
}
