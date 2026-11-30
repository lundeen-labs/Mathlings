/**
 * Story framing: every activity is a small favour the region's jungle guide asks for, not a
 * worksheet question ("Ooh, bananas! Put 7 bananas in my basket!" rather than "Put 7 dots on the
 * ten-frame"). Narrative framing is the cheapest engagement lever the research found (Moose Math,
 * Endless Numbers): the math is unchanged, the child is now *helping someone*.
 *
 * Each ask is written in its guide's voice profile from Tyler's BrainBuddies spec:
 *   Beaker the Monkey (Banana Grove)   "high-pitched, excited, rapid speech"   Ooh! ... Wow!
 *   Rhythm the Frog (Lily Pond)        "cheerful, rhythmic, musical quality"   Plip, plop! ... Hop, hop, hooray!
 *   Atlas the Gorilla (Tower Cliffs)   "deep, supportive, protective tone"     Let's ... together. ... Steady work!
 *   Pixel the Chameleon (Seesaw River) "clever, adaptable, helpful tone"       A puzzle for us! ... Nice thinking!
 * The copy is chosen by activity type (and, for the ten-frame, by size: teen numbers live in Tower
 * Cliffs), the same rule the content's skill tags follow, so the Godot build can mirror it.
 *
 * Also owns the PROCESS praise for the celebration beat. It describes what the child did ("You
 * put in 7 bananas, one at a time!"), never who they are ("you're so smart"); Mueller & Dweck:
 * ability praise lowers persistence after failure. The guide's opener on a first try names the
 * work ("Steady work!", "Nice thinking!"), never the child.
 *
 * Pure functions of the activity, so the copy is unit-tested and always agrees with the numbers
 * being graded.
 *
 * CPA tier: the ask and the praise follow what is on screen. The concrete tier keeps the story
 * pieces (bananas, coconuts, nuts, bamboo, Rhythm, river stones); the pictorial tier names the
 * plain marks ("Put 7 dots in the ten-frame"); the abstract tier asks for the number in the box and
 * praises with the finished sentence ("6 + 4 = 10").
 */

import type { Activity, CpaLevel } from "../core/types";
import type { SceneTier } from "../scenes/tier";
import {
  abstractSentence,
  correctEntry,
  filledSentence,
  isSpatialActivity,
  type SpatialActivity,
} from "../manipulatives/abstractSentence";
import { type JungleRegionId, boardThemeFor, numberLineTheme, regionByType, regionOf } from "./guides"; // boardThemeFor: which make-ten board; regionOf: whose voice
import { frameChange, framePrefill, missingPart, wholeOf } from "../core/answerKey"; // the ten-frame's opening count and change, a make-ten item's whole and missing part, defined once
import { balanceAnswer, balanceKnownTerm, balanceOtherSide } from "../core/answerKey"; // a seesaw item's stones to add, stones already there and the known side's total, defined once
import { composeParts } from "../core/answerKey"; // a base-ten item's tens and ones, defined once
import { factAnswer, factBlank, factNumbers } from "../core/answerKey"; // a fact's three numbers, which one is the box and the number that goes in it, defined once
import { compareAnswer } from "../core/answerKey"; // the side a compare item's answer names, defined once

/**
 * How a scene entity kind is skinned for a given activity. The first six are the concrete story
 * pieces from the spec's jungle props; `dot`, `stick`, `square` and `pin` are the pictorial marks
 * that stand for them (a banana, coconut or stone is a dot, a bamboo ten is a stick, a nut one is a
 * small square, Rhythm is a plain marker pin).
 */
export type PieceSkin =
  | "banana"
  | "coconut"
  | "nut"
  | "bamboo"
  | "frog"
  | "beaker"
  | "beakerhang" // Beaker hanging from the vine by his hands (Banana Grove's vine: he swings knot to knot)
  | "monkey"
  | "stone"
  | "firefly" // Firefly Count: a glowing firefly, flown into the jar
  | "pondfrog" // Hop On / Hop Off the Log: a little green frog (not Rhythm)
  | "cane" // Bamboo Bundler: one loose bamboo stick (a single thin cane, not a ten)
  | "bundle" // Bamboo Bundler: ten canes tied with a vine into one bundle
  | "mark" // Bamboo Bundler, pictorial: one short ink mark for a loose stick
  | "tiedmarks" // Bamboo Bundler, pictorial: ten ink marks with a loop drawn round them
  | "hand" // Five-Finger Facts: a counting hand with fingers raised
  | "dot"
  | "stick"
  | "square"
  | "pin"
  | "plain";

export interface Story {
  /** What the guide says: the instruction, in the guide's voice. */
  ask: string;
  /** A short emoji cue for screens that show a glyph beside the ask (decorative; the words carry the meaning). */
  icon: string;
  /** The drawn prop shown beside the ask (decorative, aria-hidden). */
  prop: PieceSkin;
  /** The noun for the pieces the child moves ("bananas"), for captions. */
  pieces: string;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** The guide's opener on a first-try success: it names the work, never the child. */
export const FIRST_TRY_CHEER: Record<JungleRegionId, string> = {
  number_meadow: "Wow!",
  fact_forest: "Hop, hop, hooray!",
  place_valley: "Steady work!",
  balance_bay: "Nice thinking!",
  hammock_hollow: "Mmm, slowly and surely!", // Zen's calm cheer (curriculum wave 1a)
};

/** What leads the praise: the guide's cheer on a first try, the persistence after misses. */
function praiseLead(activity: Activity, firstTry: boolean): string {
  return firstTry ? `${FIRST_TRY_CHEER[regionByType(activity)]} ` : "You kept trying! ";
}

/** The ten-frame kinds that tell their own story: Firefly Count, One More Banana, Hop On and Hop Off the Log. */
type FrameStoryKind = "scatter" | "fill_to" | "join" | "separate";

/**
 * Which of the story-telling ten-frame kinds an item is. Input: a ten-frame item. Returns its kind,
 * or null for the basket, the teen crates and Barrel of Monkeys (their copy is unchanged).
 */
function frameStoryKind(activity: Extract<Activity, { type: "ten_frame_build" }>): FrameStoryKind | null {
  if (activity.layout === "scatter") return "scatter"; // fireflies scattered over the meadow
  if (activity.variant === "join" || activity.variant === "separate" || activity.variant === "fill_to") return activity.variant; // pieces already on the frame
  return null; // an original kind
}

/**
 * The ask for a story-telling ten-frame kind at a scene tier. Inputs: the item and the tier.
 * Returns the guide's ask in the item's own numbers (pieces on the frame at the start, how many come
 * or go, the number wanted), or null for an original kind. Firefly Count never says how many there
 * are: counting them is the task. Hop On and Hop Off the Log are Zen the Sloth's, slow and calm.
 */
function frameStory(activity: Extract<Activity, { type: "ten_frame_build" }>, tier: SceneTier): Story | null {
  const kind = frameStoryKind(activity); // which story, if any
  if (kind === null) return null; // the original copy applies
  const start = framePrefill(activity); // pieces on the frame when the item opens
  const change = Math.abs(frameChange(activity)); // how many come on or go off
  const t = activity.target; // the count on the frame at the end
  if (tier === "pictorial") { // the pictorial tier tells the same story about plain dots
    // The same numbers, said about the plain dots in an ink ten-frame.
    switch (kind) {
      case "scatter": // kind: scattered pieces are counted onto the frame one by one
        // pictorial scatter: move each dot into the ten-frame and count
        return { ask: "Let's draw it! Move each dot into the ten-frame. Count them as they go in.", icon: "✏️", prop: "dot", pieces: "dots" };
      case "fill_to": // kind: the frame opens one away from the target: add one or take one out
        return { // the story card for this kind
          // ask names the dots on the frame and the target, one away
          ask: `${start} ${plural(start, "dot is", "dots are")} in the ten-frame. Make it ${t} ${plural(t, "dot", "dots")}! Add one, or take one out.`,
          icon: "✏️", // the cue glyph beside the ask: a pencil, for the ink drawing
          prop: "dot", // the drawn piece beside the ask: dot
          pieces: "dots", // what the child moves, in words: dots
        };
      case "join": // kind: pieces already on the frame, more come on
        return { // the story card for this kind
          // ask names the dots on the frame and how many to add
          ask: `${start} ${plural(start, "dot is", "dots are")} in the ten-frame. Add ${change} more ${plural(change, "dot", "dots")}. How many dots now?`,
          icon: "✏️", // the cue glyph beside the ask: a pencil, for the ink drawing
          prop: "dot", // the drawn piece beside the ask: dot
          pieces: "dots", // what the child moves, in words: dots
        };
      case "separate": // kind: pieces already on the frame, some go off
        return { // the story card for this kind
          // ask names the dots on the frame and how many to take out
          ask: `${start} ${plural(start, "dot is", "dots are")} in the ten-frame. Take ${change} ${plural(change, "dot", "dots")} out. How many dots are left?`,
          icon: "✏️", // the cue glyph beside the ask: a pencil, for the ink drawing
          prop: "dot", // the drawn piece beside the ask: dot
          pieces: "dots", // what the child moves, in words: dots
        };
    }
  }
  switch (kind) { // concrete tier: the story told with the guide's own pieces
    case "scatter": // kind: scattered pieces are counted onto the frame one by one
      // Beaker: excited. The set is counted, not given.
      return { ask: "Ooh, fireflies! Put each firefly in my jar. Count them as they go in!", icon: "✨", prop: "firefly", pieces: "fireflies" };
    case "fill_to": // kind: the frame opens one away from the target: add one or take one out
      // Beaker: the basket's count now and the number wanted, one apart.
      return {
        // Beaker's ask: the basket's count now and the number wanted
        ask: `Ooh! My basket has ${start} ${plural(start, "banana", "bananas")}. I want ${t} ${plural(t, "banana", "bananas")}. Add one, or take one out!`,
        icon: "🍌", // the cue glyph beside the ask: bananas
        prop: "banana", // the drawn piece beside the ask: banana
        pieces: "bananas", // what the child moves, in words: bananas
      };
    case "join": // kind: pieces already on the frame, more come on
      // Zen: slow and calm. The frogs on the log stay; more hop on.
      return {
        // Zen's ask: the frogs on the log and how many more hop on
        ask: `Mmm, slowly. ${start} ${plural(start, "frog sits", "frogs sit")} on my log. ${change} more ${plural(change, "frog wants", "frogs want")} to hop on. Help ${plural(change, "it", "them")} hop on. How many frogs are on the log now?`,
        icon: "🐸", // the cue glyph beside the ask: a frog
        prop: "pondfrog", // the drawn piece beside the ask: pondfrog
        pieces: "frogs", // what the child moves, in words: frogs
      };
    case "separate": // kind: pieces already on the frame, some go off
      // Zen: slow and calm. Some frogs hop off into the pond.
      return {
        // Zen's ask: the frogs on the log and how many hop off
        ask: `Mmm, slowly. ${start} ${plural(start, "frog sits", "frogs sit")} on my log. ${change} ${plural(change, "frog wants", "frogs want")} to hop off into the pond. Help ${plural(change, "it", "them")} hop off. How many frogs are left on the log?`,
        icon: "🐸", // the cue glyph beside the ask: a frog
        prop: "pondfrog", // the drawn piece beside the ask: pondfrog
        pieces: "frogs", // what the child moves, in words: frogs
      };
  }
}

/**
 * Process praise for a story-telling ten-frame kind: it names what the child did with the item's own
 * numbers ("You helped 3 more frogs hop on. 4 and 3 more make 7!"). Inputs: the item, the lead (the
 * guide's cheer or the persistence line) and the scene tier. Returns null for an original kind.
 */
function framePraise(activity: Extract<Activity, { type: "ten_frame_build" }>, lead: string, tier: SceneTier): string | null {
  const kind = frameStoryKind(activity); // which story, if any
  if (kind === null) return null; // the original praise applies
  const start = framePrefill(activity); // pieces on the frame at the start
  const change = Math.abs(frameChange(activity)); // how many came on or went off
  const t = activity.target; // the count at the end
  const dots = tier === "pictorial"; // the praise names what is on screen
  switch (kind) { // which praise to give for the kind
    case "scatter": // kind: scattered pieces are counted onto the frame one by one
      // praise for counting every piece into the frame, named by tier
      return dots ? `${lead}You moved each dot into the ten-frame and counted ${t}!` : `${lead}You put each firefly in the jar and counted ${t}!`;
    case "fill_to": { // kind: the frame opens one away from the target: add one or take one out
      const piece = dots ? "dot" : "banana"; // what the child moved
      return t > start // adding lifts the count (one more), removing lowers it (one less)
        ? `${lead}You added one ${piece}. ${start} and one more is ${t}!` // one more
        : `${lead}You took one ${piece} out. One less than ${start} is ${t}!`; // one less
    }
    case "join": // kind: pieces already on the frame, more come on
      return dots // join praise: dots on the ink frame, frogs on the log
        // dots wording: the dots added and the new total
        ? `${lead}You added ${change} more ${plural(change, "dot", "dots")}. ${start} and ${change} more make ${t}!`
        // frogs wording: the frogs that hopped on and the new total
        : `${lead}You helped ${change} more ${plural(change, "frog", "frogs")} hop on. ${start} and ${change} more make ${t}!`;
    case "separate": // kind: pieces already on the frame, some go off
      return dots // separate praise: dots on the ink frame, frogs on the log
        // dots wording: the dots taken out and what is left
        ? `${lead}You took ${change} ${plural(change, "dot", "dots")} out. ${start} take away ${change} leaves ${t}!`
        // frogs wording: the frogs that hopped off and what is left
        : `${lead}You helped ${change} ${plural(change, "frog", "frogs")} hop off. ${start} take away ${change} leaves ${t}!`;
  }
}

/** The make-ten kinds played on two parts instead of Rhythm's raft: Coconut Spill and Under the Leaf. */
type PartsBoard = "shells" | "leaf";

/**
 * Which two-part make-ten board an item is played on. Input: a make-ten item. Returns "shells"
 * (Coconut Spill), "leaf" (Under the Leaf), or null for Make Ten on the raft (its copy is unchanged).
 * The board comes from {@link boardThemeFor}, the same choice the stage draws.
 */
function partsBoard(activity: Extract<Activity, { type: "make_ten" }>): PartsBoard | null {
  const board = boardThemeFor(activity); // the board the stage draws
  return board === "shells" || board === "leaf" ? board : null; // the raft keeps the original copy
}

/**
 * The guide's opener for a two-part make-ten item, in the voice of the guide who hosts it
 * ({@link regionOf}, as `guideFor` picks): Zen the Sloth in Hammock Hollow is slow and calm; Rhythm
 * the Frog at Lily Pond (Under the Leaf with ten in all) is musical. Input: the item. Returns the opener.
 */
function partsOpener(activity: Activity): string {
  return regionOf(activity) === "hammock_hollow" ? "Mmm, slowly." : "Plip, plop!"; // Zen's calm, or Rhythm's beat
}

/**
 * The ask for Coconut Spill or Under the Leaf at a scene tier. Inputs: the item and the tier. Returns
 * the guide's ask in the item's own numbers (how many in all, how many are in the first shell or the
 * basket), or null for Make Ten on the raft. The missing part is never said: finding it is the task.
 */
function partsStory(activity: Extract<Activity, { type: "make_ten" }>, tier: SceneTier): Story | null {
  const board = partsBoard(activity); // shells, leaf, or the raft
  if (board === null) return null; // Make Ten keeps its copy
  const whole = wholeOf(activity); // how many in all
  const a = activity.addend; // the part already shown
  if (tier === "pictorial") { // the pictorial tier tells the same story about plain dots
    // The same numbers, said about the plain dots in the ink drawing.
    return board === "shells"
      ? { // shells board: two shells, the rest goes in the second
          // ask names the whole, the dots in the first shell and the question
          ask: `${whole} dots in all. ${a} ${plural(a, "dot is", "dots are")} in the first shell. Put the rest in the second shell. How many are in the second shell?`,
          icon: "✏️", // the cue glyph beside the ask: a pencil, for the ink drawing
          prop: "dot", // the drawn piece beside the ask: dot
          pieces: "dots", // what the child moves, in words: dots
        }
      : { // leaf board: the rest hide under a leaf
          // ask names the whole, the dots in the basket and the hidden rest
          ask: `${whole} dots in all. ${a} ${plural(a, "dot is", "dots are")} in the basket. The rest hide under the leaf. How many are hiding? Put that many dots on the leaf.`,
          icon: "✏️", // the cue glyph beside the ask: a pencil, for the ink drawing
          prop: "dot", // the drawn piece beside the ask: dot
          pieces: "dots", // what the child moves, in words: dots
        };
  }
  const opener = partsOpener(activity); // the guide's voice
  return board === "shells" // shells and leaf boards tell different stories
    ? { // shells board: coconuts spilled into the second shell
        // Zen: the coconuts in the first shell stay; the spilled ones go in the second shell.
        ask: `${opener} I have ${whole} coconuts. ${a} ${plural(a, "coconut is", "coconuts are")} in my first shell. Put the rest in the second shell. How many are in the second shell?`,
        icon: "🥥", // the cue glyph beside the ask: coconuts
        prop: "coconut", // the drawn piece beside the ask: coconut
        pieces: "coconuts", // what the child moves, in words: coconuts
      }
    : { // leaf board: bananas hidden under the leaf
        // The bananas in the basket are seen; the rest hide under the leaf, and the child shows how many.
        ask: `${opener} I have ${whole} bananas. ${a} ${plural(a, "banana is", "bananas are")} in my basket. The rest hide under my leaf. How many are hiding? Put that many bananas on the leaf.`,
        icon: "🍃", // the cue glyph beside the ask: a leaf
        prop: "banana", // the drawn piece beside the ask: banana
        pieces: "bananas", // what the child moves, in words: bananas
      };
}

/**
 * Process praise for Coconut Spill or Under the Leaf: it names what the child did with the item's own
 * numbers ("You put 4 coconuts in the second shell. 2 and 4 make 6!"). Inputs: the item, the lead (the
 * guide's cheer or the persistence line) and the scene tier. Returns null for Make Ten on the raft.
 */
function partsPraise(activity: Extract<Activity, { type: "make_ten" }>, lead: string, tier: SceneTier): string | null {
  const board = partsBoard(activity); // shells, leaf, or the raft
  if (board === null) return null; // Make Ten keeps its praise
  const whole = wholeOf(activity); // how many in all
  const a = activity.addend; // the part already shown
  const c = missingPart(activity); // the part the child found
  if (board === "leaf") return `${lead}You found the ${c} hiding under the leaf. ${a} and ${c} make ${whole}!`; // true at both tiers
  const piece = tier === "pictorial" ? plural(c, "dot", "dots") : plural(c, "coconut", "coconuts"); // what the child moved
  return `${lead}You put ${c} ${piece} in the second shell. ${a} and ${c} make ${whole}!`; // praise names the moved pieces and the two parts of the whole
}

/**
 * The ask for Bamboo Bundler (a loose base-ten item) at a scene tier, in Atlas the Gorilla's steady,
 * supportive voice. Inputs: the item and the tier. Returns the ask in the item's own number and the
 * board's own words (loose sticks, the tie ring, a bundle of ten; marks and a tie ring when drawn in
 * ink), or null for the build board, which keeps its copy. How many tens to tie is never said:
 * working it out is the task.
 */
function bundleStory(activity: Extract<Activity, { type: "base_ten_compose" }>, tier: SceneTier): Story | null {
  if (activity.loose !== true) return null; // the build board keeps its copy
  const v = activity.value; // the number to build
  if (tier === "pictorial") { // the pictorial tier draws marks instead of sticks
    return { // story card for the ink drawing of tying ten marks
      ask: `Let's draw ${v}! Put 10 marks in the tie ring. They tie into one ten.`, // the ink drawing's words
      icon: "✏️", // a drawing
      prop: "tiedmarks", // ten marks in a loop
      pieces: "marks", // what the child moves
    };
  }
  return { // story card for the concrete bamboo sticks
    ask: `Let's build ${v} together. These bamboo sticks are loose. Put 10 sticks in the tie ring. They tie into one bundle of ten.`, // Atlas: together, steady
    icon: "🎋", // bamboo
    prop: "bundle", // a tied bundle
    pieces: "bamboo sticks", // what the child moves
  };
}

/**
 * Process praise for Bamboo Bundler: it names what the child did with the item's own numbers ("You
 * tied 2 bundles of ten and added 3 more sticks. 2 tens and 3 ones make 23!"). Inputs: the item, the
 * lead (the guide's cheer or the persistence line) and the scene tier. Returns null for the build
 * board. A correct loose answer has exactly the tens and ones of {@link composeParts}, so the praise
 * says what is on the board.
 */
function bundlePraise(activity: Extract<Activity, { type: "base_ten_compose" }>, lead: string, tier: SceneTier): string | null {
  if (activity.loose !== true) return null; // the build board keeps its praise
  const { tens, ones } = composeParts(activity); // the bundles tied and the ones left loose
  const v = activity.value; // the number built
  const ink = tier === "pictorial"; // the praise names what is on screen
  const tied = ink ? `${tens} ${plural(tens, "ten", "tens")} of marks` : `${tens} ${plural(tens, "bundle", "bundles")} of ten`; // what was tied
  const sum = `${tens} ${plural(tens, "ten", "tens")}`; // the tens in the place-value sentence
  if (ones === 0) return `${lead}You tied ${tied}. ${sum} make ${v}!`; // nothing left loose
  const left = ink ? plural(ones, "mark", "marks") : plural(ones, "stick", "sticks"); // the ones added untied (in the ring or on the pile)
  // praise names the bundles tied, the sticks left loose and the place-value sentence
  return `${lead}You tied ${tied} and added ${ones} more ${left}. ${sum} and ${ones} ${plural(ones, "one", "ones")} make ${v}!`;
}

/**
 * The ask for Swap Sides or Mystery Stone (a seesaw item whose unknown is one number inside a sum,
 * `term`) at a scene tier, in Pixel's clever, helpful voice. Inputs: the item and the tier. Returns
 * the ask in the item's own numbers: the known side, the stones already on the other pan and the side
 * to add to; or null for Make It Balance (the whole side is unknown), which keeps its copy.
 * Swap Sides names both numbers of the known sum, so the turn-around is the thing to notice.
 */
function seesawTermStory(activity: Extract<Activity, { type: "balance_equation" }>, tier: SceneTier): Story | null {
  if (activity.term === undefined) return null; // Make It Balance keeps its copy
  const shown = activity.missing === "right" ? "left" : "right"; // the known side
  const known = activity[shown]; // the known side's numbers
  const k = balanceKnownTerm(activity); // stones already on the missing pan
  const total = balanceOtherSide(activity); // what the known side weighs
  const pictorial = tier === "pictorial"; // the ink drawing names dots, the seesaw names stones
  /**
   * Returns '<n> dot(s)' on the ink drawing or '<n> stone(s)' on the seesaw, singular for 1.
   * Inputs: n, a count. Changes nothing.
   */
  const has = (n: number) => (pictorial ? `${n} ${plural(n, "dot", "dots")}` : `${n} ${plural(n, "stone", "stones")}`); // "5 stones", "1 dot"
  const piece = pictorial ? "dots" : "stones"; // what the child adds
  const prop: PieceSkin = pictorial ? "dot" : "stone"; // the drawn prop beside the ask
  const icon = pictorial ? "✏️" : "⚖️"; // the cue glyph
  const level = pictorial ? "until both sides are level." : "until the seesaw is level!"; // the goal, as the board shows it
  if (activity.variant === "turnaround" && typeof known !== "number") { // Swap Sides: the known side is a sum or difference
    // Swap Sides: the known sum, and its second number already on the other pan.
    const sum = `${known.left} ${known.op === "+" ? "plus" : "minus"} ${known.right}`; // "3 plus 5", said in words
    const opener = pictorial ? "Let's draw the swap!" : "A swap puzzle for us!"; // Pixel's opener
    // Swap Sides story: the known sum, and the second number already on the other pan
    return { ask: `${opener} The ${shown} side is ${sum}. The ${activity.missing} side has ${has(k)}. Add ${piece} to the ${activity.missing} side ${level}`, icon, prop, pieces: piece };
  }
  // Mystery Stone: the known side's total, and the known part of the mystery side's sum.
  const opener = pictorial ? "Let's draw the mystery!" : "A mystery puzzle for us!"; // Pixel's opener
  // Mystery Stone story: the known total and the known part of the mystery side
  return { ask: `${opener} The ${shown} side has ${has(total)}. The ${activity.missing} side has ${has(k)} and a mystery number. Add ${piece} to the ${activity.missing} side ${level}`, icon, prop, pieces: piece };
}

/**
 * Process praise for Swap Sides or Mystery Stone: it names how many stones (or dots) the child added
 * and shows the finished sentence ("3 + 5 = 5 + 3", "5 + 3 = 8"), from the answer key. Swap Sides adds
 * that the same numbers were turned around. Inputs: the item, the guide's lead and the tier. Returns
 * the praise, or null for Make It Balance (its praise is unchanged).
 */
function seesawTermPraise(activity: Extract<Activity, { type: "balance_equation" }>, lead: string, tier: SceneTier): string | null {
  if (activity.term === undefined) return null; // Make It Balance keeps its praise
  const x = balanceAnswer(activity); // the stones the child added
  const piece = tier === "pictorial" ? plural(x, "dot", "dots") : plural(x, "stone", "stones"); // what the child moved
  const sentence = filledSentence(abstractSentence(activity), x); // the finished sentence, the box filled
  const end = tier === "pictorial" ? "Both sides are level!" : "The seesaw is level!"; // what the board shows now
  // Swap Sides praise adds that the same numbers were turned around
  if (activity.variant === "turnaround") return `${lead}You added ${x} ${piece}. ${sentence}: the same numbers, turned around. ${end}`;
  return `${lead}You added ${x} ${piece}. ${sentence}. ${end}`; // Mystery Stone praise: stones added, the finished sentence, and the level board
}

/** Banana Grove's counting kinds on the number line: Start Here, Vine Climb by Tens, Coconut Countdown. */
type LineCountKind = "count_on_from" | "decades" | "count_back";

/**
 * Which counting kind a number-line item is. Input: a number-line item. Returns its variant when it
 * is one of the three curriculum counting kinds, else null (Leap Frog, the vine and the bed keep
 * their original copy).
 */
function lineCountKind(activity: Extract<Activity, { type: "number_line_jump" }>): LineCountKind | null {
  const v = activity.variant; // the curriculum kind, if any
  return v === "count_on_from" || v === "decades" || v === "count_back" ? v : null; // only the three counting kinds
}

/**
 * The numbers said while counting from one stop to another, without the start ("8, 9, 10" from 7
 * to 10; "40, 50" from 30 to 50 by tens; "14, 13, 12" back from 15 to 12). Inputs: the start, the
 * end and the gap between stops. Returns the numbers joined with commas.
 */
function countedStops(from: number, to: number, by: number): string {
  const dir = to >= from ? by : -by; // forward or back, one stop at a time
  const said: number[] = []; // the numbers said, in order
  for (let n = from + dir; dir > 0 ? n <= to : n >= to; n += dir) said.push(n); // every stop after the start, up to the end
  return said.join(", "); // the numbers said, joined with commas
}

/**
 * The ask for one of Banana Grove's counting kinds at a scene tier. Inputs: the item and the tier.
 * Returns Beaker's ask in the item's own numbers (the start, how many hops, the knot to reach), or
 * null for any other number-line item. The concrete ask names the board on screen: stepping stones
 * for Start Here, knots every 10 for Vine Climb by Tens, the palm's coconuts for Coconut Countdown.
 * When the landing is the answer (counting on, counting back, a climb from part way up) the ask
 * never says it; a climb from the ground names its knot, because finding it is the task.
 */
function lineCountStory(activity: Extract<Activity, { type: "number_line_jump" }>, tier: SceneTier): Story | null {
  const kind = lineCountKind(activity); // which counting kind, if any
  if (kind === null) return null; // the original copy applies
  const { start, target } = activity; // where Beaker starts, and where he lands (the answer key `gradeAnswer` checks)
  const tick = activity.tick ?? 1; // the gap between stops
  const hops = Math.abs(target - start) / tick; // how many stops Beaker moves
  if (tier === "pictorial") { // the pictorial tier counts on an ink number line
    // The same numbers, said about the plain marker on an ink number line.
    switch (kind) {
      case "count_on_from": // kind: count on from a start number
        // pictorial count-on ask: start number, hops to count, where to land
        return { ask: `Start at ${start}. Count on ${hops} ${plural(hops, "hop", "hops")}. Where do you land?`, icon: "✏️", prop: "pin", pieces: "hops" };
      case "decades": // kind: count by tens (decades)
        return start === 0 // counting by tens from zero or from a later decade
          // from zero: hop the marker to the target ten by ten
          ? { ask: `Count by tens! Hop the marker to ${target}, one ten at a time.`, icon: "✏️", prop: "pin", pieces: "hops" }
          // from a later decade: hop on a number of tens
          : { ask: `Start at ${start}. Hop on ${hops} ${plural(hops, "ten", "tens")}. Where do you land?`, icon: "✏️", prop: "pin", pieces: "hops" };
      case "count_back": // kind: count back from a start number
        // pictorial count-back ask: start number, hops back, where to land
        return { ask: `Start at ${start}. Count back ${hops}, one hop at a time. Where do you land?`, icon: "✏️", prop: "pin", pieces: "hops" };
      default: { // no other kind is possible here
        const _exhaustive: never = kind; // compile-time check that every kind is handled
        return _exhaustive; // never reached; satisfies the return type
      }
    }
  }
  switch (kind) { // concrete tier: Beaker tells the story
    case "count_on_from": // kind: count on from a start number
      // Start Here: count on from the stone Beaker stands on, not from 1.
      return {
        // Beaker's ask: his stone, the hops and where he lands
        ask: `Ooh! I'm on stone ${start}. Hop me ${hops} ${plural(hops, "stone", "stones")} on. Count on from ${start}. Where do I land?`,
        icon: "🐒", // the cue glyph beside the ask: a monkey
        prop: "beaker", // the drawn piece beside the ask: beaker
        pieces: "hops", // what the child moves, in words: hops
      };
    case "decades": // kind: count by tens (decades)
      // Vine Climb by Tens: a knot every 10 on the vine.
      return start === 0
        // from zero: swing Beaker to the target ten by ten
        ? { ask: `Wow, a tall vine! It has a knot every 10. Swing me to ${target}, ten at a time!`, icon: "🐒", prop: "beaker", pieces: "swings" }
        // from a later knot: swing on a number of tens
        : { ask: `Ooh! I'm on knot ${start}. Swing me ${hops} ${plural(hops, "knot", "knots")} on, ten at a time. Where do I land?`, icon: "🐒", prop: "beaker", pieces: "swings" };
    case "count_back": // kind: count back from a start number
      // Coconut Countdown: one coconut drops for every stone Beaker hops back.
      return {
        // Beaker's ask: coconuts in the palm, how many drop and hops back
        ask: `Ooh! My palm has ${start} coconuts. ${hops} ${plural(hops, "drops", "drop")} down, one at a time. Hop me back one stone for each. Where do I land?`,
        icon: "🥥", // the cue glyph beside the ask: coconuts
        prop: "coconut", // the drawn piece beside the ask: coconut
        pieces: "hops", // what the child moves, in words: hops
      };
    default: { // no other kind is possible here
      const _exhaustive: never = kind; // compile-time check that every kind is handled
      return _exhaustive; // never reached; satisfies the return type
    }
  }
}

/**
 * The process praise for one of Banana Grove's counting kinds at a tier. Inputs: the item, the
 * praise's lead (the guide's cheer or "You kept trying!") and the tier. Returns the praise naming the
 * count the child made, in the item's numbers ("You counted on from 7: 8, 9, 10."), or null for any
 * other number-line item.
 */
function lineCountPraise(activity: Extract<Activity, { type: "number_line_jump" }>, lead: string, tier: SceneTier): string | null {
  const kind = lineCountKind(activity); // which counting kind, if any
  if (kind === null) return null; // the original praise applies
  const { start, target } = activity; // the start and the landing (the answer key)
  const tick = activity.tick ?? 1; // the gap between stops
  const said = countedStops(start, target, tick); // the numbers the child counted
  switch (kind) { // praise by counting kind
    case "count_on_from": // kind: count on from a start number
      return tier === "pictorial" // the ink tier leaves out the landing stone
        ? `${lead}You counted on from ${start}: ${said}!` // pictorial: the numbers counted
        : `${lead}You counted on from ${start}: ${said}. I landed on stone ${target}!`; // concrete: the numbers counted and the stone landed on
    case "decades": // kind: count by tens (decades)
      // from zero, or on from a later decade
      return start === 0 ? `${lead}You counted by tens: ${said}!` : `${lead}You counted on by tens from ${start}: ${said}!`;
    case "count_back": // kind: count back from a start number
      return tier === "pictorial" // the ink tier leaves out the coconuts
        ? `${lead}You counted back from ${start}: ${said}!` // pictorial: the numbers counted back
        // concrete: the numbers counted back and the coconuts still up
        : `${lead}You counted back from ${start}: ${said}. ${target} ${plural(target, "coconut is", "coconuts are")} still up!`;
    default: { // no other kind is possible here
      const _exhaustive: never = kind; // compile-time check that every kind is handled
      return _exhaustive; // never reached; satisfies the return type
    }
  }
}

/** A fact item (Quick Facts, Five-Finger Facts, Missing Number). */
type FactItem = Extract<Activity, { type: "fact_recall" }>;

/**
 * A fact item's number sentence as the pad shows it ("? + 3 = 5", "8 − 2 = 6"): the three numbers
 * from the answer key with the child's blank as "?", or filled with `fill` when one is given.
 * Inputs: the item and the number to put in the box (or null). Returns the sentence. Pure.
 */
function factSentence(activity: FactItem, fill: number | null): string {
  const nums = factNumbers(activity); // a, b and the result
  const blank = factBlank(activity); // which of them is the box
  const shown = nums.map((n, i) => (i === blank ? (fill === null ? "?" : String(fill)) : String(n))); // the box as "?" or filled
  const sign = activity.fact[1] === "+" ? "+" : "−"; // the sign as the pad draws it
  return `${shown[0]} ${sign} ${shown[1]} = ${shown[2]}`; // a op b = c
}

/**
 * The ask for Five-Finger Facts (Zen, Hammock Hollow) and Missing Number (Pixel, Seesaw River) at a
 * CPA level. Inputs: a fact item and the level it is shown at. Returns the guide's ask in the item's
 * own numbers (from `core/answerKey.ts`), or null for Quick Facts (its copy is unchanged).
 * Five-Finger Facts: two hands of raised fingers to count together, or one hand with fingers folding
 * down (concrete); the same hands with a dot on each counted fingertip (pictorial); the bare fact
 * (abstract). Zen speaks slowly and calmly. Missing Number: the known numbers as river stones or dots
 * with the unknown one hidden in a box; the ask never says the hidden number. Pixel sets a puzzle.
 */
function factStory(activity: FactItem, level: CpaLevel): Story | null {
  const [a, b, c] = factNumbers(activity); // the fact's two numbers and its result
  const adding = activity.fact[1] === "+"; // a sum or a take-away
  if (activity.variant === "within_5") { // Five-Finger Facts: facts within 5 on fingers or dots
    if (level === "abstract") { // abstract tier: the bare fact in words
      return { ask: `Mmm, slowly. What is ${a} ${adding ? "plus" : "minus"} ${b}?`, icon: "🔢", prop: "plain", pieces: "numbers" }; // the bare fact
    }
    if (level === "pictorial") { // pictorial tier: dots on the hand
      return adding // a sum shows two hands of dots, a take-away crosses dots out
        ? { ask: `Mmm, slowly. One hand has ${a} ${plural(a, "dot", "dots")}. The other has ${b}. How many dots in all?`, icon: "✋", prop: "dot", pieces: "dots" } // two hands of tip dots
        : { ask: `Mmm, slowly. The hand has ${a} dots. ${b} ${plural(b, "is", "are")} crossed out. How many dots are left?`, icon: "✋", prop: "dot", pieces: "dots" }; // one hand, some dots crossed out
    }
    return adding // concrete tier: fingers raised or folded down
      ? { ask: `Mmm, slowly. One hand holds up ${a} ${plural(a, "finger", "fingers")}. The other holds up ${b}. How many fingers in all?`, icon: "✋", prop: "hand", pieces: "fingers" } // two hands to count together
      : { ask: `Mmm, slowly. The hand holds up ${a} fingers. ${b} ${plural(b, "folds", "fold")} down. How many fingers are still up?`, icon: "✋", prop: "hand", pieces: "fingers" }; // one hand, fingers folding down
  }
  if (activity.variant === "missing") { // Missing Number: one of the two numbers is hidden
    const blank = factBlank(activity); // 0: the first number is hidden; 1: the second
    if (level === "abstract") { // abstract tier: a number sentence with a box
      // The number sentence with a box: say it with "what number" where the box is.
      const said = adding
        ? blank === 0 ? `What number plus ${b} makes ${c}?` : `${a} plus what number makes ${c}?` // sum: the hidden number is first or second
        // take-away: the hidden number is first or second
        : blank === 0 ? `What number take away ${b} leaves ${c}?` : `${a} take away what number leaves ${c}?`;
      // abstract story card: the sentence with the box to fill
      return { ask: `A puzzle for us! ${said} Put it in the box.`, icon: "🔢", prop: "plain", pieces: "numbers" };
    }
    const noun = level === "concrete" ? "stone" : "dot"; // river stones, or plain dots
    const many = `${noun}s`; // the plural
    /**
     * Returns '<k> <noun>(s)' for the board's piece, singular for 1.
     * Inputs: k, a count. Changes nothing.
     */
    const n = (k: number) => `${k} ${plural(k, noun, many)}`; // "1 stone", "3 stones"
    let said: string; // the puzzle in the board's words
    if (adding && blank === 0) said = `The box and ${n(b)} make ${n(c)}. How many ${many} hide in the box?`; // ? + b = c
    else if (adding) said = `${n(a)} and the box make ${n(c)}. How many ${many} hide in the box?`; // a + ? = c
    else if (blank === 0) said = `The box has some ${many}. We take ${b} away, and ${c} ${plural(c, "is", "are")} left. How many ${many} are in the box?`; // ? − b = c
    else said = `We have ${n(a)}. We take some away, and ${c} ${plural(c, "is", "are")} left. How many do we take away?`; // a − ? = c
    // board story card: stones on the seesaw or dots in ink
    return { ask: `A puzzle for us! ${said}`, icon: "⚖️", prop: level === "concrete" ? "stone" : "dot", pieces: many };
  }
  return null; // Quick Facts keeps its copy
}

/**
 * Process praise for Five-Finger Facts and Missing Number at a CPA level: it names what the child
 * counted or worked out and shows the finished fact, every number from `core/answerKey.ts`.
 * Inputs: the item, the lead (the guide's cheer or "You kept trying!") and the level. Returns the
 * praise, or null for Quick Facts (its praise is unchanged).
 */
function factPraise(activity: FactItem, lead: string, level: CpaLevel): string | null {
  const [a, b] = factNumbers(activity); // the fact's two numbers
  const adding = activity.fact[1] === "+"; // a sum or a take-away
  const done = factSentence(activity, factAnswer(activity)); // the finished fact, "2 + 3 = 5"
  if (activity.variant === "within_5") { // Five-Finger Facts praise
    if (level === "abstract") return adding ? `${lead}You put ${a} and ${b} together: ${done}!` : `${lead}You took ${b} away from ${a}: ${done}!`; // the step, then the fact
    if (level === "pictorial") return adding ? `${lead}You counted the dots on both hands: ${done}!` : `${lead}You counted the dots that are left: ${done}!`; // the marks counted
    return adding ? `${lead}You counted the fingers on both hands: ${done}!` : `${lead}You counted the fingers still up: ${done}!`; // the fingers counted
  }
  if (activity.variant === "missing") { // Missing Number praise
    const x = factAnswer(activity); // the number in the box
    if (level === "abstract") return `${lead}You found the missing number: ${done}!`; // as the pad's other sentences say it
    const noun = level === "concrete" ? plural(x, "stone", "stones") : plural(x, "dot", "dots"); // the board's pieces
    if (!adding && factBlank(activity) === 1) return `${lead}You worked out that we take ${x} away: ${done}!`; // a − ? = c
    if (!adding) return `${lead}You worked out that ${x} ${noun} ${plural(x, "is", "are")} in the box: ${done}!`; // ? − b = c
    return `${lead}You worked out that ${x} ${noun} ${plural(x, "hides", "hide")} in the box: ${done}!`; // ? + b = c, a + ? = c
  }
  return null; // Quick Facts keeps its praise
}

/** The ask for a spatial activity drawn as marks (pictorial) or written as a sentence (abstract). */
function tierStory(activity: SpatialActivity, level: Exclude<CpaLevel, "concrete">): Story {
  if (level === "abstract") {
    return { ask: "Can you help me? What number goes in the box?", icon: "🔢", prop: "plain", pieces: "numbers" };
  }
  switch (activity.type) {
    case "ten_frame_build":
      // Firefly Count, One More Banana and the frog log tell their own; the basket and crates ask for the target.
      return frameStory(activity, "pictorial") ?? {
        ask: `Let's draw it! Put ${activity.target} ${plural(activity.target, "dot", "dots")} in the ten-frame.`,
        icon: "✏️",
        prop: "dot",
        pieces: "dots",
      };
    case "make_ten":
      // Coconut Spill and Under the Leaf tell their own; Make Ten fills the ten-frame.
      return partsStory(activity, "pictorial") ?? {
        ask: `${activity.addend} ${plural(activity.addend, "dot is", "dots are")} in the ten-frame. Add dots to fill it up to 10!`,
        icon: "✏️",
        prop: "dot",
        pieces: "dots",
      };
    case "number_line_jump":
      // Start Here, Vine Climb by Tens and Coconut Countdown tell their own; the rest hop to the target.
      return lineCountStory(activity, "pictorial") ?? {
        ask: `Hop to ${activity.target}! Move the marker along the number line.`,
        icon: "✏️",
        prop: "pin",
        pieces: "hops",
      };
    case "base_ten_compose":
      // Bamboo Bundler tells its own (loose marks to tie); the build board uses sticks and squares.
      return bundleStory(activity, "pictorial") ?? {
        ask: `Let's build ${activity.value}! Use sticks of ten and single squares.`,
        icon: "✏️",
        prop: "stick",
        pieces: "sticks and squares",
      };
    case "balance_equation":
      // Swap Sides and Mystery Stone tell their own; Make It Balance fills the empty side.
      return seesawTermStory(activity, "pictorial") ?? {
        ask: "Make both sides even! Put dots on the empty side.",
        icon: "⚖️",
        prop: "dot",
        pieces: "dots",
      };
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * The guide's ask for an activity at the CPA level it is shown at (default concrete). Quick Facts
 * and compare have one presentation, so their copy ignores it; Five-Finger Facts and Missing Number
 * name what their picture shows at each tier (`factStory`).
 */
export function storyFor(activity: Activity, level: CpaLevel = "concrete"): Story {
  if (level !== "concrete" && isSpatialActivity(activity)) return tierStory(activity, level);
  switch (activity.type) {
    case "ten_frame_build": {
      const told = frameStory(activity, "concrete"); // Firefly Count, One More Banana, Hop On and Hop Off the Log
      if (told !== null) return told; // they tell their own story
      const n = activity.target;
      if (n > 10) {
        return {
          ask: `Let's fill my crates with ${n} nuts together. Ten nuts fill one crate.`,
          icon: "🥜",
          prop: "nut",
          pieces: "nuts",
        };
      }
      if (activity.layout === "chain") {
        return {
          ask: `Ooh! A barrel of monkeys! Hook ${n} ${plural(n, "monkey", "monkeys")} onto the branch!`,
          icon: "🐒",
          prop: "monkey",
          pieces: "monkeys",
        };
      }
      return {
        ask: `Ooh, bananas! Put ${n} ${plural(n, "banana", "bananas")} in my basket!`,
        icon: "🍌",
        prop: "banana",
        pieces: "bananas",
      };
    }
    case "make_ten":
      // Coconut Spill and Under the Leaf tell their own; Make Ten fills Rhythm's raft.
      return partsStory(activity, "concrete") ?? {
        ask: `Plip, plop! ${activity.addend} ${plural(activity.addend, "coconut is", "coconuts are")} on my raft. Add more to fill it up to 10!`,
        icon: "🥥",
        prop: "coconut",
        pieces: "coconuts",
      };
    case "number_line_jump": {
      const told = lineCountStory(activity, "concrete"); // Start Here, Vine Climb by Tens, Coconut Countdown
      if (told !== null) return told; // they tell their own story
      const { start, target } = activity;
      const step = target - start;
      switch (numberLineTheme(activity)) {
        case "bed": {
          const fell = -step;
          return {
            ask: `${start} little monkeys jumping on the bed! ${fell} fell off and bumped ${fell === 1 ? "his head" : "their heads"}. Hop me back: how many are still jumping?`,
            icon: "🐒",
            prop: "monkey",
            pieces: "monkeys",
          };
        }
        case "vines":
          return {
            ask:
              start === 0
                ? `Wheee! Swing me to ${target}! Drag me along the vines.`
                : `Ooh! I'm on vine ${start}. Swing ${step} more! Where do I land?`,
            icon: "🐒",
            prop: "beaker",
            pieces: "swings",
          };
        default:
          return {
            ask:
              target === 10 && start > 0
                ? `Plip, plop! I'm on lily pad ${start}. Leap frog to lily pad 10!`
                : `Leap frog! I'm on lily pad ${start}. Leap ${step} more! Where do I land?`,
            icon: "🐸",
            prop: "frog",
            pieces: "leaps",
          };
      }
    }
    case "base_ten_compose":
      // Bamboo Bundler tells its own (loose sticks to tie); the build board has bamboo tens and nut ones.
      return bundleStory(activity, "concrete") ?? {
        ask: `Let's build ${activity.value} together. Bamboo sticks are tens and nuts are ones.`,
        icon: "🎋",
        prop: "bamboo",
        pieces: "bamboo and nuts",
      };
    case "balance_equation":
      // Swap Sides and Mystery Stone tell their own; Make It Balance fills the empty side.
      return seesawTermStory(activity, "concrete") ?? {
        ask: "A puzzle for us! Put stones on the empty side until the seesaw is level.",
        icon: "⚖️",
        prop: "stone",
        pieces: "stones",
      };
    case "compare_quantity":
      // Number Showdown and Count and Compare tell their own; Bigger Bunch shows two bunches.
      return compareStory(activity) ?? {
        ask: "Ooh, two banana bunches! Which bunch has more? Or are they the same?",
        icon: "🍌",
        prop: "banana",
        pieces: "bunches",
      };
    case "fact_recall": {
      const told = factStory(activity, level); // Five-Finger Facts (Zen) and Missing Number (Pixel)
      if (told !== null) return told; // they tell their own story, by tier
      const [a, op, b] = activity.fact;
      return {
        ask: `Ribbit, ribbit! What is ${a} ${op === "+" ? "plus" : "minus"} ${b}?`,
        icon: "🐸",
        prop: "coconut",
        pieces: "numbers",
      };
    }
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** The concrete counter skin: bananas in Banana Grove, nuts in the teen crates, coconuts on the raft. */
function counterSkin(activity: Activity): PieceSkin {
  if (activity.type === "fact_recall" && activity.variant === "within_5") return "hand"; // Five-Finger Facts: Zen's facts are counted on fingers
  if (activity.type === "fact_recall" && activity.variant === "missing") return "stone"; // Missing Number: Seesaw River's stones
  if (activity.type === "make_ten") return boardThemeFor(activity) === "leaf" ? "banana" : "coconut"; // Under the Leaf hides bananas; the raft and the shells hold coconuts
  if (activity.type === "ten_frame_build" && activity.target > 10) return "nut";
  if (activity.type === "ten_frame_build" && activity.layout === "scatter") return "firefly"; // Firefly Count
  if (activity.type === "ten_frame_build" && (activity.variant === "join" || activity.variant === "separate")) return "pondfrog"; // Zen's log
  if (activity.type === "ten_frame_build" && activity.layout === "chain") return "monkey";
  return "banana";
}

/**
 * The skin a scene entity kind wears for this activity's story at a tier. The pictorial tier swaps
 * every story piece for its plain mark; the pieces' moves and the answer are unchanged.
 */
export function skinFor(activity: Activity, kind: string, tier: SceneTier = "concrete"): PieceSkin {
  // Bamboo Bundler's loose sticks and ten-bundles have their own pieces
  if (activity.type === "base_ten_compose" && activity.loose === true && (kind === "unit" || kind === "rod")) {
    // Bamboo Bundler: a one is a loose stick (or one ink mark), a ten is ten of them tied (or looped).
    if (kind === "unit") return tier === "pictorial" ? "mark" : "cane"; // one loose stick
    return tier === "pictorial" ? "tiedmarks" : "bundle"; // ten sticks tied into one
  }
  if (tier === "pictorial") {
    if (kind === "counter" || kind === "weight") return "dot";
    if (kind === "unit") return "square";
    if (kind === "rod") return "stick";
    if (kind === "marker") return "pin";
    return "plain";
  }
  if (kind === "counter") return counterSkin(activity);
  if (kind === "unit") return "nut";
  if (kind === "rod") return "bamboo";
  if (kind === "marker") { // the number line's traveller
    const theme = numberLineTheme(activity); // which game the line is played as
    return theme === "pond" ? "frog" : theme === "vines" ? "beakerhang" : "beaker"; // Rhythm; Beaker hanging on the vine; Beaker hopping
  }
  if (kind === "weight") return "stone";
  return "plain";
}

/** What each skin is called when a screen reader names a piece. */
const SKIN_NOUN: Record<PieceSkin, string> = {
  banana: "banana",
  coconut: "coconut",
  nut: "nut",
  bamboo: "bamboo stick of ten",
  frog: "Rhythm the frog",
  beaker: "Beaker the monkey",
  beakerhang: "Beaker the monkey",
  monkey: "little monkey",
  stone: "stone",
  firefly: "firefly", // "firefly 3"
  pondfrog: "frog", // "frog 3"
  cane: "bamboo stick", // "bamboo stick 3", a loose one
  bundle: "bamboo bundle of ten", // "bamboo bundle of ten 2 (ten sticks tied)"
  mark: "mark", // "mark 3", a loose one drawn in ink
  tiedmarks: "ten of marks", // "ten of marks 2 (ten marks tied)"
  hand: "hand", // Five-Finger Facts: "hand" (the picture names its raised fingers)
  dot: "dot",
  stick: "stick of ten",
  square: "square",
  pin: "marker",
  plain: "piece",
};

/** The generic words the scene builders name pieces with, by entity kind. */
const GENERIC_NOUN: Readonly<Record<string, RegExp>> = {
  counter: /^counter\b/,
  unit: /^one cube\b/,
  rod: /^ten rod\b/,
  marker: /^marker\b/,
  weight: /^weight\b/,
};

/**
 * A piece's accessible name in its story's words: the scene's label with the generic noun swapped
 * for the skin ("counter 3" is "banana 3", "ten rod 1" is "bamboo bundle of ten 1", "marker" is
 * "Rhythm the frog"). Whatever follows the noun (a number, "from a ten") is kept, so every name
 * stays unique. A label without a generic noun is returned unchanged.
 */
export function pieceLabel(label: string, kind: string, skin: PieceSkin): string {
  const generic = GENERIC_NOUN[kind];
  if (generic === undefined || !generic.test(label)) return label;
  let named = label.replace(generic, SKIN_NOUN[skin]);
  if (skin === "bamboo") named = named.replace("(ten ones joined)", "(ten nuts joined)");
  if (skin === "nut") named = named.replace(/from a ten$/, "from a bundle");
  if (skin === "bundle") named = named.replace("(ten ones joined)", "(ten sticks tied)"); // Bamboo Bundler: the ring tied them
  if (skin === "tiedmarks") named = named.replace("(ten ones joined)", "(ten marks tied)"); // the same, in ink
  if (skin === "cane") named = named.replace(/from a ten$/, "from a bundle"); // a stick from an untied bundle
  if (skin === "mark") named = named.replace(/from a ten$/, "from a tied ten"); // a mark from an untied ten
  return named;
}

function balanceValue(activity: Extract<Activity, { type: "balance_equation" }>): number {
  const side = activity.missing === "right" ? activity.left : activity.right;
  return typeof side === "number" ? side : side.op === "+" ? side.left + side.right : side.left - side.right;
}

/**
 * Process praise for a correct answer. A first try opens with the guide's cheer, which names the
 * work ("Steady work!"); `firstTry === false` leads with the persistence ("You kept trying!"),
 * because the effort is what gets named. At the abstract tier the praise names the step and shows
 * the finished sentence; at the pictorial tier it names the marks the child drew with.
 */
export function praiseFor(activity: Activity, firstTry: boolean, level: CpaLevel = "concrete"): string {
  const lead = praiseLead(activity, firstTry);
  if (level === "abstract" && isSpatialActivity(activity)) {
    const sentence = filledSentence(abstractSentence(activity), correctEntry(activity));
    return `${lead}You found the missing number: ${sentence}!`;
  }
  if (level !== "abstract" && activity.type === "ten_frame_build") { // concrete and ink ten-frames may tell their own number story
    const told = framePraise(activity, lead, level); // Firefly Count, One More Banana, Hop On and Hop Off the Log
    if (told !== null) return told; // they name their own numbers
  }
  if (level !== "abstract" && activity.type === "make_ten") { // concrete and ink make-ten boards may tell their own number story
    const told = partsPraise(activity, lead, level); // Coconut Spill and Under the Leaf
    if (told !== null) return told; // they name their own whole and parts
  }
  if (level === "pictorial" && activity.type === "ten_frame_build") {
    return `${lead}You put in ${activity.target} ${plural(activity.target, "dot", "dots")}, one at a time!`;
  }
  if (level !== "abstract" && activity.type === "number_line_jump") { // concrete and ink number lines may tell their own counting story
    const told = lineCountPraise(activity, lead, level); // Start Here, Vine Climb by Tens, Coconut Countdown
    if (told !== null) return told; // they name the count the child made
  }
  if (level !== "abstract" && activity.type === "balance_equation") { // concrete and ink seesaws may tell their own term story
    const told = seesawTermPraise(activity, lead, level); // Swap Sides and Mystery Stone
    if (told !== null) return told; // they name the stones added and the finished sentence
  }
  if (level === "pictorial" && activity.type === "number_line_jump") {
    return `${lead}You hopped the marker to ${activity.target}!`;
  }
  if (activity.type === "fact_recall") { // fact items may tell their own counting or missing-number story
    const told = factPraise(activity, lead, level); // Five-Finger Facts and Missing Number, at every tier
    if (told !== null) return told; // they name what the child counted and the finished fact
  }
  if (level !== "abstract" && activity.type === "base_ten_compose") { // concrete and ink base-ten items may tell the Bamboo Bundler story
    const told = bundlePraise(activity, lead, level); // Bamboo Bundler
    if (told !== null) return told; // it names the bundles tied and the sticks left loose
  }
  switch (activity.type) {
    case "ten_frame_build": {
      const n = activity.target;
      if (n > 10) return `${lead}You filled the crates with ${n} nuts, one at a time!`;
      if (activity.layout === "chain") return `${lead}You hooked ${n} ${plural(n, "monkey", "monkeys")}, one at a time!`;
      return `${lead}You put in ${n} ${plural(n, "banana", "bananas")}, one at a time!`;
    }
    case "make_ten":
      return `${lead}${activity.addend} and ${missingPart(activity)} make ${wholeOf(activity)}!`; // the parts and the whole from the answer key
    case "number_line_jump":
      switch (numberLineTheme(activity)) {
        case "bed":
          return `${lead}${activity.start} take away ${activity.start - activity.target} leaves ${activity.target} ${plural(activity.target, "monkey", "monkeys")} on the bed!`;
        case "vines":
          return `${lead}You swung me to ${activity.target}, one vine at a time!`;
        default:
          return `${lead}You leaped Rhythm to lily pad ${activity.target}!`;
      }
    case "base_ten_compose": {
      const tens = Math.floor(activity.value / 10);
      const ones = activity.value % 10;
      return `${lead}${tens} ${plural(tens, "ten", "tens")} and ${ones} ${plural(ones, "one", "ones")} make ${activity.value}!`;
    }
    case "balance_equation":
      return `${lead}Both sides are ${balanceValue(activity)}. The seesaw is level!`;
    case "compare_quantity":
      // Number Showdown and Count and Compare name the comparison the child made; Bigger Bunch keeps its line.
      return comparePraise(activity, lead) ?? `${lead}You looked carefully at ${activity.a} and ${activity.b}!`;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return `${lead}${a} ${op} ${b} = ${op === "+" ? a + b : a - b}!`;
    }
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * Beaker's ask for Number Showdown and Count and Compare. Input: a compare item. Returns the ask in
 * the item's own numbers, or null for Bigger Bunch (its copy is unchanged). Number Showdown names
 * both numerals, which are written on the board. Count and Compare names the numeral only: how many
 * bananas are in the bunch is what the child counts, so the ask never says it.
 */
function compareStory(activity: Extract<Activity, { type: "compare_quantity" }>): Story | null {
  if (activity.variant === "numerals") { // Number Signs: both quantities are written numerals
    return { // story card for two numerals
      ask: `Ooh, two number signs! ${activity.a} and ${activity.b}. Which number is more? Or are they the same?`, // both numerals, as written on the signs
      icon: "🔢", // numbers
      prop: "banana", // Banana Grove's prop beside the ask
      pieces: "numbers", // the child picks a number
    };
  }
  if (activity.variant === "numeral_vs_group") { // Number or Bunch: one numeral against a bunch of bananas
    return { // story card for a numeral against a bunch
      ask: `Ooh! My sign says ${activity.a}. Here is a bunch of bananas. Which is more? Or are they the same?`, // the numeral; the bunch is counted, not told
      icon: "🍌", // bananas
      prop: "banana", // Banana Grove's prop beside the ask
      pieces: "bananas", // the child counts bananas
    };
  }
  return null; // Bigger Bunch
}

/**
 * Process praise for Number Showdown and Count and Compare: it names the comparison the child made,
 * in the item's numbers, with the side from the answer key. Inputs: a compare item and the lead
 * (the guide's cheer or "You kept trying!"). Returns the praise, or null for Bigger Bunch.
 */
function comparePraise(activity: Extract<Activity, { type: "compare_quantity" }>, lead: string): string | null {
  const { a, b } = activity; // the two numbers
  const want = compareAnswer(activity); // which side is more, or "equal"
  const more = Math.max(a, b); // the bigger number
  const less = Math.min(a, b); // the smaller number
  if (activity.variant === "numerals") { // numerals: compare the two written numbers
    if (want === "equal") return `${lead}You saw they match. ${a} and ${b} are the same!`; // two equal numerals
    return `${lead}You found the bigger number. ${more} is more than ${less}!`; // the bigger numeral
  }
  if (activity.variant === "numeral_vs_group") { // numeral against bunch: compare the numeral with the counted bananas
    const counted = `You counted ${b} ${plural(b, "banana", "bananas")}.`; // what the child counted in the bunch
    if (want === "equal") return `${lead}${counted} ${b} is the same as ${a}!`; // the bunch matches the numeral
    return `${lead}${counted} ${more} is more than ${less}!`; // the bigger side
  }
  return null; // Bigger Bunch
}
