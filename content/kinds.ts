/**
 * The item generators of curriculum wave 1a (docs/curriculum/architecture.md §4, ★ kinds): new kinds
 * played on the existing boards, each told apart by its `variant`. Every generator is pure and
 * deterministic: the same call always returns the same items in the same order.
 *
 * | variant         | name              | type              | skills                                   | catalogue # |
 * |-----------------|-------------------|-------------------|------------------------------------------|-------------|
 * | scatter         | Firefly Count     | ten_frame_build   | cardinality                              | 3           |
 * | fill_to         | One More Banana   | ten_frame_build   | one_more_less                            | 4           |
 * | join            | Hop On the Log    | ten_frame_build   | join_separate_10, story_problems_10      | 30          |
 * | separate        | Hop Off the Log   | ten_frame_build   | join_separate_10, story_problems_10      | 31          |
 * | count_on_from   | Start Here        | number_line_jump  | count_sequence                           | 7           |
 * | decades         | Vine Climb by Tens| number_line_jump  | count_sequence                           | 8           |
 * | count_back      | Coconut Countdown | number_line_jump  | count_sequence, one_more_less            | 9           |
 * | numerals        | Number Showdown   | compare_quantity  | compare_numerals, compare                | 15          |
 * | numeral_vs_group| Count and Compare | compare_quantity  | compare_numerals, compare                | (bridge)    |
 * | spill           | Coconut Spill     | make_ten          | number_bonds_10                          | 32          |
 * | hidden          | Under the Leaf    | make_ten          | number_bonds_10 (+ make_ten for 10)      | 33          |
 * | within_5        | Five-Finger Facts | fact_recall       | within_5                                 | 28          |
 * | missing         | Missing Number    | fact_recall       | unknown_position                         | (bridge)    |
 * | bundle          | Bamboo Bundler    | base_ten_compose  | teen or two_digit                        | 52          |
 * | turnaround      | Swap Sides        | balance_equation  | equality.relation                        | 42          |
 * | any_slot        | Mystery Stone     | balance_equation  | unknown_position                         | 44          |
 *
 * Each item declares exactly the misconception tags its kind can produce (`producibleTags`), so the
 * content closure in `content/index.ts` holds by construction.
 */

import type { Activity, SkillId } from "../core/types"; // the activity union and the skill-id type
import { producibleTags } from "../player/diagnose"; // every misconception tag the diagnoser can emit for an item

/** Attach the item's own misconception tags (every tag the diagnoser can emit for it) and return it. */
function tagged(item: Activity): Activity {
  return { ...item, misconceptionTags: producibleTags(item) }; // the closure holds by construction
}

/** Within-5 practice also counts for any small item whose numbers all stay at 5 or under. */
function withFive(skills: SkillId[], biggest: number): SkillId[] {
  return biggest <= 5 ? [...skills, "fluency.within_5"] : skills; // K.OA.5 fluency on the smallest stories
}

/** Firefly Count (#3): fireflies start scattered; tap or drag each into the frame, then the frame says how many. */
export function scatterItems(): Activity[] {
  const items: Activity[] = []; // the kind's items, smallest first
  for (let target = 1; target <= 10; target++) { // scattered sets from 1 to 10 (K.CC.5 asks up to 10, so the kind stops there)
    items.push(tagged({ // build one scatter item, with its misconception tags attached
      id: `ten_frame_build:scatter-${target}`, // stable id
      type: "ten_frame_build", // played on the ten-frame
      variant: "scatter", // the pieces start scattered
      layout: "scatter", // the board draws them scattered over the scene
      target, // how many fireflies there are
      frames: 1, // one frame holds up to 10
      skills: ["number_sense.cardinality"], // counting a scattered set (K.CC.5)
      cpa: target <= 6 ? "concrete" : "pictorial", // fireflies first, dots for the bigger sets
      promptAudio: `scatter.${target}`, // narration key
    }));
  }
  return items; // hand back the finished list of items
}

/** One More Banana (#4): a basket holds n; add one or take one away to reach the spoken number. */
export function fillToItems(): Activity[] {
  const items: Activity[] = []; // one-more items first, then one-less
  for (let start = 1; start <= 9; start++) { // one more: 1 becomes 2 ... 9 becomes 10
    items.push(tagged({ // build one one-more fill-to item, with its misconception tags attached
      id: `ten_frame_build:fill_to-${start}-${start + 1}`, // stable id: from, to
      type: "ten_frame_build", // played on the banana basket
      variant: "fill_to", // starts with bananas already in the basket
      target: start + 1, // one more
      start, // bananas already there
      frames: 1, // one basket
      skills: ["number_sense.one_more_less"], // one more (K.CC.4c)
      cpa: "concrete", // the bananas themselves
      promptAudio: `fill_to.${start}.${start + 1}`, // narration key
    }));
  }
  for (let start = 2; start <= 10; start++) { // one less: 2 becomes 1 ... 10 becomes 9
    items.push(tagged({ // build one one-less fill-to item, with its misconception tags attached
      id: `ten_frame_build:fill_to-${start}-${start - 1}`, // stable id: from, to
      type: "ten_frame_build", // played on the banana basket
      variant: "fill_to", // starts with bananas already in the basket
      target: start - 1, // one less
      start, // bananas already there (the child takes one out)
      frames: 1, // one basket
      skills: ["number_sense.one_more_less"], // one less (K.CC.4c)
      cpa: "concrete", // the bananas themselves
      promptAudio: `fill_to.${start}.${start - 1}`, // narration key
    }));
  }
  // Past ten, on two baskets: one more from 10 to 19, then one less from 11 to 20 (K.CC.4c with K.CC.5's numbers to 20).
  for (const [from, to] of [...Array.from({ length: 10 }, (_, i) => [10 + i, 11 + i]), ...Array.from({ length: 10 }, (_, i) => [11 + i, 10 + i])]) {
    items.push(tagged({ // build one two-basket fill-to item, with its misconception tags attached
      id: `ten_frame_build:fill_to-${from}-${to}`, // stable id: from, to
      type: "ten_frame_build", // played on two banana baskets
      variant: "fill_to", // starts with bananas already in the baskets
      target: to, // one more or one less
      start: from, // bananas already there
      frames: 2, // two baskets hold up to 20
      skills: ["number_sense.one_more_less"], // one more and one less past ten (K.CC.4c)
      cpa: "pictorial", // dots in two frames, as the bigger sets are drawn elsewhere
      promptAudio: `fill_to.${from}.${to}`, // narration key
    }));
  }
  return items; // hand back the finished list of items
}

/** Hop On the Log (#30): frogs sit on Zen's log (they stay); drag more on, then the log says how many now. */
export function joinItems(): Activity[] {
  const items: Activity[] = []; // smallest stories first
  for (let start = 1; start <= 8; start++) { // frogs already on the log
    for (let more = 1; more <= Math.min(4, 10 - start); more++) { // frogs that hop on, never past 10
      const target = start + more; // how many are on the log now
      items.push(tagged({ // build one join item, with its misconception tags attached
        id: `ten_frame_build:join-${start}+${more}`, // stable id: start + more
        type: "ten_frame_build", // played on the log (a ten-frame)
        variant: "join", // add to
        target, // how many now
        start, // frogs already there
        startLocked: true, // the frogs already on the log stay put
        frames: 1, // one log of ten
        skills: withFive(["operations.join_separate_10", "operations.story_problems_10"], target), // K.OA.1, K.OA.2 (+ K.OA.5 to 5)
        cpa: target <= 6 ? "concrete" : "pictorial", // frogs first, dots for the bigger stories
        promptAudio: `join.${start}.${more}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** Hop Off the Log (#31): frogs sit on the log; drag some off into the pond, then the log says how many are left. */
export function separateItems(): Activity[] {
  const items: Activity[] = []; // smallest stories first
  for (let start = 3; start <= 10; start++) { // frogs on the log at the start
    for (let off = 1; off <= Math.min(4, start - 1); off++) { // frogs that hop off, always leaving at least one
      items.push(tagged({ // build one separate item, with its misconception tags attached
        id: `ten_frame_build:separate-${start}-${off}`, // stable id: start - off
        type: "ten_frame_build", // played on the log (a ten-frame)
        variant: "separate", // take from
        target: start - off, // how many are left
        start, // frogs on the log (the child may move them off)
        frames: 1, // one log of ten
        skills: withFive(["operations.join_separate_10", "operations.story_problems_10"], start), // K.OA.1, K.OA.2 (+ K.OA.5 to 5)
        cpa: start <= 6 ? "concrete" : "pictorial", // frogs first, dots for the bigger stories
        promptAudio: `separate.${start}.${off}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** Start Here (#7): Beaker starts on stone n, not 1, and hops forward counting on to the target. */
export function countOnFromItems(): Activity[] {
  const items: Activity[] = []; // starts in order, then jump sizes
  for (const start of [4, 6, 7, 9, 11, 12, 14, 15]) { // starting stones, within and past ten (K.CC.2 to 20)
    for (const jump of [2, 3, 4]) { // hops of two to four
      items.push(tagged({ // build one count-on-from item, with its misconception tags attached
        id: `number_line_jump:count_on_from-${start}-${start + jump}`, // stable id: from, to
        type: "number_line_jump", // played on the vine stones
        variant: "count_on_from", // count on from a number other than 1
        start, // the starting stone
        target: start + jump, // where Beaker lands
        step: jump, // how many hops
        max: 20, // stones 0 to 20
        skills: ["number_sense.count_sequence"], // count forward from a given number (K.CC.2)
        cpa: start < 10 ? "concrete" : "pictorial", // stones first, ticks past ten
        promptAudio: `count_on_from.${start}.${start + jump}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** Vine Climb by Tens (#8): a vine with a knot every 10; climb to a decade, counting by tens. */
export function decadesItems(): Activity[] {
  const items: Activity[] = []; // from the ground first, then from a knot part way up
  for (let target = 20; target <= 100; target += 10) { // climbs from the ground to 20 ... 100
    items.push(tagged({ // build one ground-up decades item, with its misconception tags attached
      id: `number_line_jump:decades-0-${target}`, // stable id: from, to
      type: "number_line_jump", // played on the vine
      variant: "decades", // counting by tens
      start: 0, // the ground
      target, // the knot to reach
      step: target, // the climb, in ones
      tick: 10, // a knot every ten
      max: 100, // the vine reaches 100 (K.CC.1)
      skills: ["number_sense.count_sequence"], // count to 100 by tens (K.CC.1)
      cpa: target <= 50 ? "concrete" : "pictorial", // knots first, ticks for the long climbs
      promptAudio: `decades.0.${target}`, // narration key
    }));
  }
  for (const start of [10, 20, 30, 40, 50, 60, 70]) { // climbs that start on a knot part way up
    for (const tens of [1, 2, 3]) { // one, two or three knots more
      const target = start + tens * 10; // the knot to reach
      if (target > 100) continue; // the vine ends at 100
      items.push(tagged({ // build one knot-to-knot decades item, with its misconception tags attached
        id: `number_line_jump:decades-${start}-${target}`, // stable id: from, to
        type: "number_line_jump", // played on the vine
        variant: "decades", // counting on by tens
        start, // the knot to start on
        target, // the knot to reach
        step: target - start, // the climb, in ones
        tick: 10, // a knot every ten
        max: 100, // the vine reaches 100
        skills: ["number_sense.count_sequence"], // counting on by tens (K.CC.1, K.CC.2)
        cpa: "pictorial", // ticks on the vine
        promptAudio: `decades.${start}.${target}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** Coconut Countdown (#9): count back from 10 or more to a target as coconuts drop. */
export function countBackItems(): Activity[] {
  const items: Activity[] = []; // starts in order, then drop sizes
  for (const start of [10, 11, 12, 14, 15, 16, 17, 18, 20]) { // counting back from ten and from past ten
    for (const drop of [1, 2, 3, 4]) { // one to four coconuts drop
      items.push(tagged({ // build one count-back item, with its misconception tags attached
        id: `number_line_jump:count_back-${start}-${start - drop}`, // stable id: from, to
        type: "number_line_jump", // played on the vine stones
        variant: "count_back", // count back
        start, // where the count starts
        target: start - drop, // where it ends
        step: -drop, // hops back
        max: 20, // stones 0 to 20
        skills: ["number_sense.count_sequence", "number_sense.one_more_less"], // count back (K.CC.2), one less each hop (K.CC.4c)
        cpa: start <= 10 ? "concrete" : "pictorial", // coconuts first, ticks past ten
        promptAudio: `count_back.${start}.${start - drop}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** The compare pairs both compare kinds use: clear, close and equal pairs in 1 to 10. */
function comparePairs(): [number, number][] {
  const pairs: [number, number][] = []; // a, b
  for (let a = 1; a <= 10; a++) { // the first number
    for (const delta of [-3, -1, 0, 2]) { // clearly less, one less, the same, two more
      const b = a + delta; // the second number
      if (b >= 1 && b <= 10) pairs.push([a, b]); // both stay in 1 to 10 (K.CC.7)
    }
  }
  return pairs; // hand back every (a, b) pair
}

/** Number Showdown (#15): two written numerals 1 to 10; choose the bigger, or say they are the same. */
export function numeralsItems(): Activity[] {
  return comparePairs().map(([a, b]) => tagged({ // one tagged numerals item per (a, b) pair
    id: `compare_quantity:numerals-${a}v${b}`, // stable id
    type: "compare_quantity", // a choice between two sides
    variant: "numerals", // both sides written as numerals
    a, // the first numeral
    b, // the second numeral
    skills: ["number_sense.compare_numerals", "number_sense.compare"], // compare written numbers (K.CC.7), which is more (K.CC.6)
    cpa: "abstract", // numerals only; the hint shows the bananas underneath
    promptAudio: `numerals.${a}.${b}`, // narration key
  }));
}

/** Count and Compare (bridge to #15): a written numeral against a bunch; which is more? */
export function numeralVsGroupItems(): Activity[] {
  return comparePairs().map(([a, b]) => tagged({ // one tagged numeral-versus-group item per (a, b) pair
    id: `compare_quantity:numeral_vs_group-${a}v${b}`, // stable id
    type: "compare_quantity", // a choice between two sides
    variant: "numeral_vs_group", // side a is a numeral, side b a bunch of bananas
    a, // the numeral
    b, // the bananas in the bunch
    skills: ["number_sense.compare_numerals", "number_sense.compare"], // links the numeral to the amount (K.CC.6, K.CC.7)
    cpa: "pictorial", // one side drawn, one side written
    promptAudio: `numeral_vs_group.${a}.${b}`, // narration key
  }));
}

/** Coconut Spill (#32): n coconuts spill into two shells; drag the rest in to find another way to make n. */
export function spillItems(): Activity[] {
  const items: Activity[] = []; // smallest wholes first
  for (let whole = 3; whole <= 9; whole++) { // the coconuts in all
    for (let addend = 1; addend < whole; addend++) { // the coconuts already in the first shell
      items.push(tagged({ // build one spill item, with its misconception tags attached
        id: `make_ten:spill-${whole}-${addend}`, // stable id: whole, known part
        type: "make_ten", // a two-part board
        variant: "spill", // two shells
        addend, // the part already shown
        whole, // the number the two parts make
        skills: ["operations.number_bonds_10"], // decompose a number into two parts (K.OA.3)
        cpa: whole <= 6 ? "concrete" : "pictorial", // coconuts first, dots for the bigger wholes
        promptAudio: `spill.${whole}.${addend}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** Under the Leaf (#33): n in all, some hidden under a leaf; how many are hiding? */
export function hiddenItems(): Activity[] {
  const items: Activity[] = []; // smallest wholes first
  for (let whole = 5; whole <= 10; whole++) { // the bananas in all
    for (let addend = 1; addend < whole; addend++) { // the bananas you can see
      items.push(tagged({ // build one hidden item, with its misconception tags attached
        id: `make_ten:hidden-${whole}-${addend}`, // stable id: whole, visible part
        type: "make_ten", // a two-part board
        variant: "hidden", // the missing part is under a leaf
        addend, // the part you can see
        whole, // how many in all
        cover: true, // the leaf covers the empty part of the frame
        // A whole of 10 is the partner to ten (K.OA.4) as well as a number bond (K.OA.3).
        skills: whole === 10 ? ["fluency.make_ten", "operations.number_bonds_10"] : ["operations.number_bonds_10"],
        cpa: "pictorial", // what is hidden is pictured under the leaf
        promptAudio: `hidden.${whole}.${addend}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** Five-Finger Facts (#28): sums and differences within 5, pictured as a hand before the bare fact. */
export function withinFiveItems(): Activity[] {
  const items: Activity[] = []; // additions first, then subtractions
  for (let a = 1; a <= 4; a++) { // the first number
    for (let b = 1; a + b <= 5; b++) { // the second, keeping the sum at 5 or less
      items.push(tagged({ // build one addition within-5 item, with its misconception tags attached
        id: `fact_recall:within_5-${a}+${b}`, // stable id
        type: "fact_recall", // number pad answer
        variant: "within_5", // facts within 5
        fact: [a, "+", b], // a + b
        skills: ["fluency.within_5"], // fluently add within 5 (K.OA.5)
        cpa: "pictorial", // the fingers of a hand first
        promptAudio: `within_5.${a}.add.${b}`, // narration key
      }));
    }
  }
  for (let a = 2; a <= 5; a++) { // the starting number
    for (let b = 1; b < a; b++) { // what is taken away, leaving at least one
      items.push(tagged({ // build one subtraction within-5 item, with its misconception tags attached
        id: `fact_recall:within_5-${a}-${b}`, // stable id
        type: "fact_recall", // number pad answer
        variant: "within_5", // facts within 5
        fact: [a, "-", b], // a - b
        skills: ["fluency.within_5"], // fluently subtract within 5 (K.OA.5)
        cpa: "pictorial", // the fingers of a hand first
        promptAudio: `within_5.${a}.sub.${b}`, // narration key
      }));
    }
  }
  // The zero facts K.OA.5 includes: adding nothing, and taking nothing or everything away. Written facts only,
  // as the original Quick Facts draws its zero facts: a hand of zero fingers shows nothing to count.
  for (let n = 1; n <= 5; n++) { // each number to 5
    const zeroFacts: [number, "+" | "-", number, string][] = [ // the four zero facts for n, with their id and narration parts
      [n, "+", 0, `${n}+0`], // n + 0
      [0, "+", n, `0+${n}`], // 0 + n
      [n, "-", 0, `${n}-0`], // n − 0
      [n, "-", n, `${n}-${n}`], // n − n
    ];
    for (const [a, op, b, key] of zeroFacts) { // one item per zero fact
      items.push(tagged({ // build one zero-fact within-5 item, with its misconception tags attached
        id: `fact_recall:within_5-${key}`, // stable id
        type: "fact_recall", // number pad answer
        variant: "within_5", // facts within 5
        fact: [a, op, b], // the zero fact
        skills: ["fluency.within_5"], // fluently add and subtract within 5 (K.OA.5)
        cpa: "abstract", // the written fact
        promptAudio: `within_5.${a}.${op === "+" ? "add" : "sub"}.${b}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** Missing Number (bridge for 1.OA.8): the unknown in the first or second place of a fact within 10. */
export function missingItems(): Activity[] {
  const items: Activity[] = []; // additions first, then subtractions
  for (let a = 1; a <= 6; a++) { // the first number
    for (let b = 1; b <= 4 && a + b <= 10; b++) { // the second, keeping the sum at 10 or less
      for (const blank of [0, 1] as const) { // the missing number is first ("? + 3 = 5") or second ("2 + ? = 5")
        items.push(tagged({ // build one addition missing-number item, with its misconception tags attached
          id: `fact_recall:missing-${blank === 0 ? "?" : a}+${blank === 1 ? "?" : b}=${a + b}`, // stable id, e.g. "?+3=5"
          type: "fact_recall", // number pad answer
          variant: "missing", // the unknown is not the result
          fact: [a, "+", b], // a + b = c, with one of a or b hidden
          blank, // which number is hidden
          skills: ["equality.unknown_position"], // the unknown in any place (1.OA.8)
          cpa: "abstract", // the number sentence with a box
          promptAudio: `missing.${blank}.${a}.add.${b}`, // narration key
        }));
      }
    }
  }
  for (let a = 4; a <= 10; a++) { // the starting number
    for (const b of [1, 2, 3]) { // what is taken away
      for (const blank of [0, 1] as const) { // "? - 3 = 5" or "8 - ? = 5"
        items.push(tagged({ // build one subtraction missing-number item, with its misconception tags attached
          id: `fact_recall:missing-${blank === 0 ? "?" : a}-${blank === 1 ? "?" : b}=${a - b}`, // stable id, e.g. "?-3=5"
          type: "fact_recall", // number pad answer
          variant: "missing", // the unknown is not the result
          fact: [a, "-", b], // a - b = c, with one of a or b hidden
          blank, // which number is hidden
          skills: ["equality.unknown_position"], // the unknown in any place (1.OA.8)
          cpa: "abstract", // the number sentence with a box
          promptAudio: `missing.${blank}.${a}.sub.${b}`, // narration key
        }));
      }
    }
  }
  return items; // hand back the finished list of items
}

/** Bamboo Bundler (#52): only loose sticks; tie every ten into a bundle to build the number. */
export function bundleItems(): Activity[] {
  const items: Activity[] = []; // teens first, then two-digit numbers
  for (let value = 11; value <= 40; value++) { // numbers built from loose sticks
    items.push(tagged({ // build one bundle item, with its misconception tags attached
      id: `base_ten_compose:bundle-${value}`, // stable id
      type: "base_ten_compose", // tens and ones
      variant: "bundle", // starts from loose pieces only
      value, // the number to build
      loose: true, // every ten has to be bundled
      skills: value < 20 ? ["place_value.teen"] : ["place_value.two_digit"], // ten ones make a ten (K.NBT.1, 1.NBT.2a)
      cpa: "concrete", // real sticks to tie
      promptAudio: `bundle.${value}`, // narration key
    }));
  }
  return items; // hand back the finished list of items
}

/** Swap Sides (#42): is 3 + 5 the same as 5 + 3? Fill the turned-around side and watch the seesaw balance. */
export function turnaroundItems(): Activity[] {
  const items: Activity[] = []; // pairs in order
  for (let a = 1; a <= 7; a++) { // the first number
    for (let b = 1; b <= 7 && a + b <= 10; b++) { // the second, keeping the sum at 10 or less
      if (a === b) continue; // a turn-around needs two different numbers
      items.push(tagged({ // build one turnaround item, with its misconception tags attached
        id: `balance_equation:turnaround-${a}+${b}`, // stable id
        type: "balance_equation", // the log seesaw
        variant: "turnaround", // the same two numbers on both sides, turned around
        left: { left: a, op: "+", right: b }, // a + b on the left pan
        right: { left: b, op: "+", right: a }, // b + a on the right pan
        missing: "right", // the right pan is the one to fill
        term: "right", // its second number (a) is the unknown: a + b = b + ?
        skills: ["equality.relation"], // = means "the same amount" (1.OA.7), with the turn-around (1.OA.3)
        cpa: a + b <= 6 ? "concrete" : "pictorial", // stones first, marks for the bigger sums
        promptAudio: `turnaround.${a}.${b}`, // narration key
      }));
    }
  }
  return items; // hand back the finished list of items
}

/** Mystery Stone (#44): the unknown in any of three places of a sum within 10. */
export function anySlotItems(): Activity[] {
  const items: Activity[] = []; // pairs in order, three places each
  for (let a = 1; a <= 6; a++) { // the first number
    for (let b = 1; b <= 4 && a + b <= 10; b++) { // the second
      const sum = { left: a, op: "+" as const, right: b }; // a + b
      const c = a + b; // the total
      // ? + b = c: the left pan holds b stones and a mystery amount.
      items.push(tagged({ id: `balance_equation:any_slot-?+${b}=${c}`, type: "balance_equation", variant: "any_slot", left: sum, right: c, missing: "left", term: "left", skills: ["equality.unknown_position"], cpa: c <= 6 ? "concrete" : "pictorial", promptAudio: `any_slot.l.${a}.${b}` }));
      // a + ? = c: the left pan holds a stones and a mystery amount.
      items.push(tagged({ id: `balance_equation:any_slot-${a}+?=${c}`, type: "balance_equation", variant: "any_slot", left: sum, right: c, missing: "left", term: "right", skills: ["equality.unknown_position"], cpa: c <= 6 ? "concrete" : "pictorial", promptAudio: `any_slot.r.${a}.${b}` }));
      // c = ? + b: the total is on the left, the mystery on the right pan.
      items.push(tagged({ id: `balance_equation:any_slot-${c}=?+${b}`, type: "balance_equation", variant: "any_slot", left: c, right: sum, missing: "right", term: "left", skills: ["equality.unknown_position"], cpa: c <= 6 ? "concrete" : "pictorial", promptAudio: `any_slot.flip.${a}.${b}` }));
    }
  }
  return items; // hand back the finished list of items
}

/** Every wave 1a item, in catalogue order. */
export function waveOneAItems(): Activity[] {
  return [ // all sixteen kinds, in catalogue order
    ...scatterItems(), // #3
    ...fillToItems(), // #4
    ...countOnFromItems(), // #7
    ...decadesItems(), // #8
    ...countBackItems(), // #9
    ...numeralsItems(), // #15
    ...numeralVsGroupItems(), // bridge to #15
    ...withinFiveItems(), // #28
    ...joinItems(), // #30
    ...separateItems(), // #31
    ...spillItems(), // #32
    ...hiddenItems(), // #33
    ...turnaroundItems(), // #42
    ...anySlotItems(), // #44
    ...missingItems(), // bridge for 1.OA.8
    ...bundleItems(), // #52
  ];
}
