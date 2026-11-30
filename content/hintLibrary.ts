import type { Activity, Expr, Op, HintStep, HintHighlight } from "../core/types";
import { frameChange, framePrefill, missingPart, wholeOf } from "../core/answerKey"; // a ten-frame item's opening count and change, a make-ten item's whole and missing part, defined once
import { balanceAnswer, balanceKnownTerm, balanceOtherSide } from "../core/answerKey"; // a seesaw item's number to add, number already there and known side's total, defined once
import { composeParts } from "../core/answerKey"; // a base-ten item's tens and ones, defined once
import { factAnswer, factBlank, factNumbers } from "../core/answerKey"; // a fact's three numbers, which one is the box and the number that goes in it, defined once
import { compareAnswer } from "../core/answerKey"; // the side a compare item's answer names, defined once

// `HintHighlight` is canonical in core/types; re-exported here for the existing
// `ResolvedHint` consumers that import it from this module.
export type { HintHighlight };

/**
 * Graduated hint generation (design spec §8). Every activity yields a full
 * four-rung ladder computed *purely* from its type + numeric params — no random,
 * no state. The lifecycle (`player/lifecycle.ts` -> `ladderStep`) decides WHICH
 * rung a child is on (mapped from miss count, worked only at >= the threshold);
 * this module decides what each rung SAYS for a given item.
 *
 * Ladder contract (spec §8 — "never auto-solve the first miss"):
 *  - nudge:    re-voice the goal + encourage + point at the model. NO answer leak.
 *  - strategy: NAME the strategy, not the answer.
 *  - narrowed: a partial scaffold; may carry a `highlight`. Still not the literal
 *              final commit (unless trivially forced by the item).
 *  - worked:   a fully worked example (`workedExample.steps`) ending in "Now you
 *              try". The ONLY rung allowed to reveal the answer; the lifecycle
 *              gates it behind `WORKED_EXAMPLE_THRESHOLD` so a child always sees
 *              three lighter scaffolds first.
 *
 * Pre-reader requirement: every rung has non-empty `speech` (spoken) AND
 * `caption` (on-screen). `icon` is a glyph paired with text (color+icon, never
 * color alone — spec §11).
 */

export interface ResolvedHint {
  step: HintStep;
  /** Spoken aloud for pre-readers. */
  speech: string;
  /** On-screen text. */
  caption: string;
  /** Glyph paired with the caption (icon + color, never color alone). */
  icon: string;
  highlight?: HintHighlight;
  /** Present ONLY when step === "worked". */
  workedExample?: { steps: string[] };
}

/** Glyphs per rung — escalating from a gentle point to a fully worked example. */
const ICON: Record<HintStep, string> = {
  nudge: "👀",
  strategy: "💡",
  narrowed: "🎯",
  worked: "📝",
};

function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

function exprText(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left} ${e.op} ${e.right}`;
}

function opWord(op: Op): string {
  return op === "+" ? "plus" : "minus";
}

/** "1 space", "3 spaces": a count with its noun in the right number. */
function counted(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "is" for one, "are" for more. */
function isAre(n: number): string {
  return n === 1 ? "is" : "are";
}

/*
 * Board words. The same ladder is shown over the story board (bananas in a basket, nuts in crates,
 * coconuts on a raft, Rhythm on lily pads, bamboo sticks and nuts, river stones on a seesaw, banana
 * bunches) and over the pictorial board (dots, a marker, sticks and squares, a balance drawing), so
 * every rung uses words true of both: "spaces" for the ten-frame cells, "hop" for the number line,
 * "long sticks" and "singles" for tens and ones, "both sides" for the seesaw. Compare is only ever
 * played with the two banana bunches, so its rungs name "bunch A" and "bunch B" as the board does.
 */

/**
 * Build the four-rung ladder for an activity. Each `make*` helper returns the
 * full record; `hintsFor` dispatches on `activity.type` (total over the union —
 * a new variant forces a case here).
 */
export function hintsFor(activity: Activity): Record<HintStep, ResolvedHint> {
  switch (activity.type) {
    case "ten_frame_build":
      return tenFrameKindHints(activity) ?? tenFrameBuild(activity.target); // Firefly Count, One More Banana and the frog log have their own ladders
    case "make_ten":
      return makeTenPartsHints(activity) ?? makeTen(activity.addend); // Coconut Spill and Under the Leaf have their own ladders
    case "number_line_jump":
      return numberLineKindHints(activity) ?? numberLineJump(activity.start, activity.target, activity.step ?? 1); // Start Here, Vine Climb by Tens and Coconut Countdown have their own ladders
    case "base_ten_compose":
      return bundleHints(activity) ?? baseTenCompose(activity.value); // Bamboo Bundler has its own ladder (tie each ten)
    case "compare_quantity":
      return compareKindHints(activity) ?? compareQuantity(activity.a, activity.b); // Number Showdown and Count and Compare have their own ladders
    case "fact_recall":
      return factKindHints(activity) ?? factRecall(activity.fact[0], activity.fact[1], activity.fact[2]); // Five-Finger Facts and Missing Number have their own ladders
    case "balance_equation":
      return balanceTermHints(activity) ?? balanceEquation(activity.left, activity.right, activity.missing); // Swap Sides and Mystery Stone have their own ladders
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

function rung(
  step: HintStep,
  speech: string,
  caption: string,
  extra?: { highlight?: HintHighlight; workedExample?: { steps: string[] } }
): ResolvedHint {
  const hint: ResolvedHint = { step, speech, caption, icon: ICON[step] };
  if (extra?.highlight) hint.highlight = extra.highlight;
  if (extra?.workedExample) hint.workedExample = extra.workedExample;
  return hint;
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i < to; i++) out.push(i);
  return out;
}

function tenFrameBuild(target: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      "Let's fill the spaces. Look at how many you need.",
      "Look at the spaces and the number you need."
    ),
    strategy: rung(
      "strategy",
      "Put one in each space, filling from the top-left in order.",
      "One in each space, left to right, top row first."
    ),
    narrowed: rung(
      "narrowed",
      `You need ${target}. Fill ${counted(target, "space", "spaces")}.`,
      `Fill ${counted(target, "space", "spaces")} — the glowing ones show where.`,
      { highlight: { kind: "pulse-cells", cells: range(0, target) } }
    ),
    worked: rung(
      "worked",
      `Watch: I put one in each space and count one, two, all the way to ${target}. Now you try.`,
      `Filled ${counted(target, "space", "spaces")}, counting each one. Now you try!`,
      {
        workedExample: {
          steps: [
            "Start at the top-left space.",
            `Put one in and count: "one".`,
            `Keep putting them in and counting until you reach ${target}.`,
            `That makes ${target} in all.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/** "5, 6, 7": the numbers counted from `from` to `to` (either direction), both ends included. */
function countWords(from: number, to: number): string {
  const step = to >= from ? 1 : -1; // count on or count back
  const out: number[] = []; // the numbers said aloud
  for (let n = from; n !== to + step; n += step) out.push(n); // every number on the way
  return out.join(", "); // join the counted numbers into one comma-separated phrase
}

/**
 * The ladders of the curriculum's ten-frame kinds (Firefly Count, One More Banana, Hop On the Log,
 * Hop Off the Log). Input: a ten-frame item. Returns its four rungs, or null for the basket, the
 * crates and Barrel of Monkeys (they keep {@link tenFrameBuild}). Each rung's words are true of the
 * story board and of the dots ("spaces", "each one"), every number comes from the item and
 * `core/answerKey.ts`, and the answer (the count at the end) is said only on the worked rung.
 */
function tenFrameKindHints(activity: Extract<Activity, { type: "ten_frame_build" }>): Record<HintStep, ResolvedHint> | null {
  const start = framePrefill(activity); // pieces on the frame when the item opens
  const change = frameChange(activity); // + pieces added, − pieces taken off
  const t = activity.target; // the count at the end: the answer
  const n = Math.abs(change); // how many come on or go off
  if (activity.layout === "scatter") { // scattered pieces: this is Firefly Count
    // Firefly Count: count a scattered set by moving each one into a space.
    return {
      // rung 1 (nudge): point at the pieces; no count is said
      nudge: rung("nudge", "Look at all the pieces around the frame. Each one needs a space.", "Each one needs its own space."),
      // rung 2 (strategy): move one at a time and count each
      strategy: rung("strategy", "Move them one at a time. Count each one as it goes in.", "One at a time. Count each one."),
      narrowed: rung( // rung 3 (narrowed): glow the spaces to fill
        "narrowed", // the rung's name
        "Put one in each glowing space, and count as you go. Are any still outside?", // spoken: fill each glowing space and check none is left outside
        "Fill the glowing spaces. Count as you go.", // on screen: the same, short
        { highlight: { kind: "pulse-cells", cells: range(0, t) } }, // glow one space for every piece, the first t spaces
      ),
      // rung 4 (worked): the only rung that says the count t, counting one at a time
      worked: rung("worked", `Watch: I move them in one at a time and count ${countWords(1, t)}. There are ${t}. Now you try.`, `I counted ${t}, one at a time. Now you try!`, {
        workedExample: { // the step-by-step example shown on the worked rung
          // the worked steps: pick up one, count it, keep going, say the total, hand back
          steps: ["Pick up one and put it in the first space.", `Count it: "one".`, `Keep going, one at a time: ${countWords(1, t)}.`, `There are ${t} in all.`, "Now you try."],
        },
      }),
    };
  }
  if (activity.variant === "fill_to") { // the item asks for one more or one less than the count now: One More Banana
    // One More Banana: the number wanted is one more or one less than the count now.
    const more = change > 0; // one more, or one less
    return { // return the four rungs for One More Banana
      // rung 1 (nudge): count what is in the spaces, then think of the asked number
      nudge: rung("nudge", "Count how many are in the spaces now. Then think of the number I asked for.", "Count them. Then think of my number."),
      // rung 2 (strategy): one more is add one, one less is take one out
      strategy: rung("strategy", "One more means add one. One less means take one out.", "One more: add one. One less: take one out."),
      narrowed: more // rung 3 (narrowed): one more or one less picks the words and the glowing space
        // one more: say the count now and glow the next empty space
        ? rung("narrowed", `There ${isAre(start)} ${start}. My number is one more than ${start}. Add one to the glowing space.`, `One more than ${start}: add one.`, {
            highlight: { kind: "pulse-cells", cells: [start] }, // the next empty space
          })
        // one less: say the count now and glow the last full space
        : rung("narrowed", `There ${isAre(start)} ${start}. My number is one less than ${start}. Take one out of the glowing space.`, `One less than ${start}: take one out.`, {
            highlight: { kind: "pulse-cells", cells: [start - 1] }, // the last full space
          }),
      worked: more // rung 4 (worked): one more or one less picks the worked words
        // one more: show that start and one more is t, the answer
        ? rung("worked", `Watch: ${start} and one more is ${t}. I add one, and now there are ${t}. Now you try.`, `${start} and one more is ${t}. Now you try!`, {
            // the worked steps for one more: count, add one, say the total, hand back
            workedExample: { steps: [`Count them: ${start}.`, "One more means add one.", `Add one: now there are ${t}.`, `${start} and one more is ${t}.`, "Now you try."] },
          })
        // one less: show that one less than start is t, the answer
        : rung("worked", `Watch: one less than ${start} is ${t}. I take one out, and now there are ${t}. Now you try.`, `One less than ${start} is ${t}. Now you try!`, {
            // the worked steps for one less: count, take one out, say what is left, hand back
            workedExample: { steps: [`Count them: ${start}.`, "One less means take one out.", `Take one out: now there are ${t}.`, `One less than ${start} is ${t}.`, "Now you try."] },
          }),
    };
  }
  if (activity.variant === "join") { // pieces come on to a frame that already holds some: Hop On the Log
    // Hop On the Log: start with the ones already there and count on as more come.
    return {
      // rung 1 (nudge): say how many are there and how many more come, not the total
      nudge: rung("nudge", `${start} ${isAre(start)} already in the spaces. ${n} more come. How many is that?`, `${start} already there. ${n} more come.`),
      // rung 2 (strategy): start at the count there now and count on
      strategy: rung("strategy", `Start at ${start}. Count on as you add each one.`, `Start at ${start}. Count on as you add.`),
      // rung 3 (narrowed): add one to each glowing space, counting on from the start
      narrowed: rung("narrowed", `Add one to each glowing space. Count on from ${start} as you go.`, `Fill the glowing spaces. Count on from ${start}.`, {
        highlight: { kind: "pulse-cells", cells: range(start, t) }, // the spaces the new ones fill
      }),
      // rung 4 (worked): count on from the start to t and say the total
      worked: rung("worked", `Watch: I start at ${start} and count on ${n}: ${countWords(start + 1, t)}. That makes ${t}. Now you try.`, `${start} and ${n} more make ${t}. Now you try!`, {
        // the worked steps: start, add n one at a time, count on, say the total, hand back
        workedExample: { steps: [`Start at ${start}.`, `Add ${n}, one at a time.`, `Count on: ${countWords(start + 1, t)}.`, `${start} and ${n} more make ${t}.`, "Now you try."] },
      }),
    };
  }
  if (activity.variant === "separate") { // pieces come off a full frame: Hop Off the Log
    // Hop Off the Log: take some off, then count the ones that stay.
    return {
      // rung 1 (nudge): say how many are there and how many go, and ask how many stay
      nudge: rung("nudge", `${start} ${isAre(start)} in the spaces now. ${n} need to go. How many stay?`, `${start} there now. ${n} go. How many stay?`),
      // rung 2 (strategy): take n off one at a time, then count the ones that stay
      strategy: rung("strategy", `Take ${n} off, one at a time. Then count the ones that stay.`, `Take ${n} off. Count what stays.`),
      // rung 3 (narrowed): take off the glowing ones and count the rest
      narrowed: rung("narrowed", "Take off the ones in the glowing spaces. Then count the ones that stay.", "Take off the glowing ones. Count the rest.", {
        highlight: { kind: "pulse-cells", cells: range(t, start) }, // the last ones in, the ones to take off
      }),
      // rung 4 (worked): count back from the start to t and say how many stay
      worked: rung("worked", `Watch: I take off ${n}, counting back from ${start}: ${countWords(start - 1, t)}. ${t} stay. Now you try.`, `${start} take away ${n} leaves ${t}. Now you try!`, {
        // the worked steps: start, take off n, count back, say what is left, hand back
        workedExample: { steps: [`Start with ${start}.`, `Take off ${n}, one at a time.`, `Count back: ${countWords(start - 1, t)}.`, `${start} take away ${n} leaves ${t}.`, "Now you try."] },
      }),
    };
  }
  return null; // the basket, the crates and Barrel of Monkeys
}

/**
 * The ladders of the two-part make-ten kinds: Coconut Spill (the rest of the coconuts go in a second
 * shell) and Under the Leaf (the rest hide under a leaf, and the child shows how many). Input: a
 * make-ten item. Returns its four rungs, or null for Make Ten on the raft (it keeps {@link makeTen}).
 * The board is read from the item's fields the same way the scene picks it (`makeTenBoard` in
 * scenes/makeTenScene.ts: `cover` is the leaf, any whole but ten is the shells). The whole and the
 * missing part come from `core/answerKey.ts`; "ten" is never said unless the whole is ten, and the
 * missing part is said only on the worked rung. Every rung's words are true of the story pieces and
 * of the dots ("one", "spaces", "the leaf", "the shells").
 */
function makeTenPartsHints(activity: Extract<Activity, { type: "make_ten" }>): Record<HintStep, ResolvedHint> | null {
  const w = wholeOf(activity); // how many in all
  const a = activity.addend; // the part already shown
  const c = missingPart(activity); // the missing part: the answer
  const goes = c === 1 ? "goes" : "go"; // "1 goes", "3 go"
  if (activity.cover === true) { // the rest hides under a leaf: Under the Leaf
    // Under the Leaf: count on from the part you can see to the whole; that many hide.
    return {
      nudge: rung( // rung 1 (nudge): arguments: the rung name, the spoken words, the on-screen caption
        "nudge", // the rung's name
        // spoken: the whole, the part in the basket, and that the rest hide under the leaf
        `There are ${w} in all. ${a} ${isAre(a)} in the basket. The rest are hiding under the leaf.`,
        `${w} in all. ${a} in the basket. Some hide under the leaf.`, // on screen: the same facts, short
      ),
      strategy: rung( // rung 2 (strategy): arguments: the rung name, the spoken words, the on-screen caption
        "strategy", // the rung's name
        // spoken: count on from the part to the whole, one on the leaf for each number
        `Start at ${a}. Count on until you reach ${w}. Put one on the leaf for each number you count.`,
        `Count on from ${a} to ${w}. One on the leaf for each.`, // on screen: the same strategy, short
      ),
      narrowed: rung( // rung 3 (narrowed): arguments: the rung name, the spoken words, the on-screen caption
        "narrowed", // the rung's name
        // spoken: look at the glowing leaf, count on from the part, one on the leaf each count
        `Look at the glowing leaf. Say ${a}, then count on to ${w}. Put one on the leaf each time you count.`,
        `Count on from ${a} to ${w} onto the glowing leaf.`, // on screen: count on onto the glowing leaf, short
        { highlight: { kind: "pulse-snap", snapId: "leaf" } }, // ring the whole leaf, never the hidden spaces one by one
      ),
      worked: rung( // rung 4 (worked): arguments: the rung name, the spoken words, the on-screen caption
        "worked", // the rung's name
        // spoken: count on to the whole, then say how many hide (the answer) and the sum
        `Watch: ${a} ${isAre(a)} in the basket. I count on to ${w}: ${countWords(a + 1, w)}. That is ${c} more. ${c} ${isAre(c)} hiding. ${a} and ${c} make ${w}. Now you try.`,
        `${c} ${isAre(c)} hiding: ${a} and ${c} make ${w}. Now you try!`, // on screen: how many hide and the sum
        {
          workedExample: { // the step-by-step example shown on the worked rung
            steps: [ // the worked steps
              `There ${isAre(a)} ${a} in the basket.`, // step 1: the part in the basket
              `There are ${w} in all.`, // step 2: the whole
              `Count on from ${a}: ${countWords(a + 1, w)}.`, // step 3: count on from the part to the whole
              `That is ${c} more, so ${c} ${isAre(c)} hiding under the leaf.`, // step 4: the difference is how many hide under the leaf
              "Now you try.", // step 5: hand the task back
            ],
          },
        },
      ),
    };
  }
  if (w === 10) return null; // Make Ten on the raft keeps its own ladder
  // Coconut Spill: the second shell holds the rest; count on from the first shell to the whole.
  return {
    nudge: rung( // rung 1 (nudge): arguments: the rung name, the spoken words, the on-screen caption
      "nudge", // the rung's name
      // spoken: the whole, the part in the first shell, and that the rest go in the second shell
      `There are ${w} in all. ${a} ${isAre(a)} in the first shell. The rest go in the second shell.`,
      `${w} in all. ${a} in the first shell. Fill the second shell.`, // on screen: the same facts, short
    ),
    strategy: rung( // rung 2 (strategy): arguments: the rung name, the spoken words, the on-screen caption
      "strategy", // the rung's name
      `Put the rest in the second shell, one at a time. Count on from ${a} until you reach ${w}.`, // spoken: fill the second shell one at a time, counting on from the part to the whole
      `Count on from ${a} to ${w} as you add each one.`, // on screen: count on from the part to the whole as each one goes in
    ),
    narrowed: rung( // rung 3 (narrowed): arguments: the rung name, the spoken words, the on-screen caption
      "narrowed", // the rung's name
      // spoken: fill the glowing spaces of the second shell, counting on, and stop at the whole
      `Fill the glowing spaces in the second shell. Count on from ${a} as you go, and stop at ${w}.`,
      `Fill the glowing spaces. Count on from ${a} to ${w}.`, // on screen: fill the glowing spaces and count on to the whole
      { highlight: { kind: "pulse-cells", cells: range(a, w) } }, // the second shell's spaces
    ),
    worked: rung( // rung 4 (worked): arguments: the rung name, the spoken words, the on-screen caption
      "worked", // the rung's name
      // spoken: count on to the whole, then say how many more and the sum
      `Watch: ${a} ${isAre(a)} in the first shell. I count on to ${w}: ${countWords(a + 1, w)}. That is ${c} more. ${a} and ${c} make ${w}. Now you try.`,
      `${a} and ${c} make ${w}. Now you try!`, // on screen: the sum, short
      {
        workedExample: { // the step-by-step example shown on the worked rung
          steps: [ // the worked steps
            `There ${isAre(a)} ${a} in the first shell.`, // step 1: the part in the first shell
            `There are ${w} in all.`, // step 2: the whole
            `Count on from ${a}: ${countWords(a + 1, w)}.`, // step 3: count on from the part to the whole
            `That is ${c} more, so ${c} ${goes} in the second shell.`, // step 4: the difference is how many go in the second shell
            "Now you try.", // step 5: hand the task back
          ],
        },
      },
    ),
  };
}

function makeTen(addend: number): Record<HintStep, ResolvedHint> {
  const complement = 10 - addend;
  return {
    nudge: rung(
      "nudge",
      `${addend} ${isAre(addend)} already there. How many more fill it to ten?`,
      `There ${isAre(addend)} ${addend} already. Fill it all the way to ten.`
    ),
    strategy: rung(
      "strategy",
      "Fill it up to ten, then count the empty spaces you filled.",
      "Fill the empty spaces up to ten, then count how many you added."
    ),
    narrowed: rung(
      "narrowed",
      "Look at the glowing empty spaces. Count them: each one needs one more.",
      "Count the glowing empty spaces. Each needs one more.",
      { highlight: { kind: "pulse-cells", cells: range(addend, 10) } }
    ),
    worked: rung(
      "worked",
      `Watch: ${addend} ${isAre(addend)} filled, so I count the empty spaces — that's ${complement} more to make ten. Now you try.`,
      `${addend} plus ${complement} makes ten. Now you try!`,
      {
        workedExample: {
          steps: [
            `There ${isAre(addend)} already ${addend}.`,
            "Ten spaces hold ten.",
            `Count the empty spaces: there ${isAre(complement)} ${complement}.`,
            `So ${complement} more make${complement === 1 ? "s" : ""} ten.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * The numbers counted by tens from one stop to another, without the start ("40, 50" from 30 to 50).
 * Inputs: the start and the end, both on the line's stops. Returns the numbers joined with commas.
 */
function tensWords(from: number, to: number): string {
  const out: number[] = []; // the tens said aloud
  for (let n = from + 10; n <= to; n += 10) out.push(n); // every ten after the start, up to the end
  return out.join(", "); // join the tens into one comma-separated phrase
}

/**
 * The ladders of Banana Grove's counting kinds on the number line (Start Here, Vine Climb by Tens,
 * Coconut Countdown). Input: a number-line item. Returns its four rungs, or null for Leap Frog, the
 * vine and the bed (they keep {@link numberLineJump}). Each rung's words are true of the story board
 * and of the plain number line ("hop", "the glowing path"), the landing is said only on the worked
 * rung (except on a climb from the ground, where the knot to reach is the ask itself), and the
 * narrowed glow lies on real stops: the ones from the start to the landing (every ten on the vine
 * of tens, so `pulse-ticks` names only numbers that are stops).
 */
function numberLineKindHints(activity: Extract<Activity, { type: "number_line_jump" }>): Record<HintStep, ResolvedHint> | null {
  const v = activity.variant; // the curriculum kind, if any
  if (v !== "count_on_from" && v !== "decades" && v !== "count_back") return null; // the original ladder applies
  const s = activity.start; // where the marker starts
  const t = activity.target; // the landing: the answer `gradeAnswer` checks
  const tick = activity.tick ?? 1; // the gap between stops
  const hops = Math.abs(t - s) / tick; // how many stops the marker moves
  const glow: HintHighlight = { kind: "pulse-ticks", from: Math.min(s, t), to: Math.max(s, t) }; // the path, on real stops
  if (v === "count_on_from") { // Start Here: count on from the start, not from 1
    // Start Here: count on from the start, not from 1.
    return {
      // rung 1 (nudge): the start is not 1, hop forward to count on
      nudge: rung("nudge", `We start on ${s}, not on 1. Hop forward to count on.`, `Start on ${s}. Hop forward.`),
      // rung 2 (strategy): say the start, then the next number for each hop
      strategy: rung("strategy", `Say ${s} in your head. Then say the next number for each hop.`, `Say ${s}. Count on, one hop at a time.`),
      // rung 3 (narrowed): say how many hops from the start and glow the path
      narrowed: rung("narrowed", `Hop ${hops} times from ${s}, and say one number for each hop. The glowing path shows the way.`, `${hops} hops from ${s}. Follow the glow.`, { highlight: glow }),
      // rung 4 (worked): count on from the start and land on the target
      worked: rung("worked", `Watch: I start on ${s} and count on ${hops}: ${countWords(s + 1, t)}. I land on ${t}. Now you try.`, `${s} and ${hops} more is ${t}. Now you try!`, {
        // the worked steps: start, hop, count on, land, hand back
        workedExample: { steps: [`Start on ${s}.`, `Hop ${hops} times.`, `Count on: ${countWords(s + 1, t)}.`, `You land on ${t}.`, "Now you try."] },
      }),
    };
  }
  if (v === "decades") { // Vine Climb by Tens: every hop is ten more
    // Vine Climb by Tens: every hop is ten more.
    const said = tensWords(s, t); // the tens counted on the way
    if (s === 0) { // a climb from the ground (start 0)
      // A climb from the ground: the knot to reach is in the ask, so the rungs may name it.
      return {
        // rung 1 (nudge): each hop is 10 more, and the knot to find is in the ask
        nudge: rung("nudge", `Each hop on this line is 10 more. Find ${t}.`, `Each hop is 10 more. Find ${t}.`),
        // rung 2 (strategy): count by tens, one hop at a time
        strategy: rung("strategy", "Count by tens as you hop. Say the next ten for each hop.", "Count by tens, one hop at a time."),
        // rung 3 (narrowed): hop by tens up to the target and glow the path
        narrowed: rung("narrowed", `Hop by tens up to ${t}. Count each glowing stop as you go.`, `Count by tens to ${t}. Follow the glow.`, { highlight: glow }),
        // rung 4 (worked): count by tens and land on the target
        worked: rung("worked", `Watch: I count by tens: ${said}. I land on ${t}. Now you try.`, `By tens: ${said}. Now you try!`, {
          // the worked steps: start on 0, hop by tens, land, hand back
          workedExample: { steps: ["Start on 0.", "Each hop is 10 more.", `Count by tens: ${said}.`, `You land on ${t}.`, "Now you try."] },
        }),
      };
    }
    return { // a climb that starts above the ground: return its four rungs
      // rung 1 (nudge): start on s, each hop is 10 more
      nudge: rung("nudge", `We start on ${s}. Each hop on this line is 10 more.`, `Start on ${s}. Each hop is 10 more.`),
      // rung 2 (strategy): say the start, then the next ten for each hop
      strategy: rung("strategy", `Say ${s}. Then say the next ten for each hop.`, `Count on by tens from ${s}.`),
      // rung 3 (narrowed): say how many hops of ten and glow the path
      narrowed: rung("narrowed", `Hop ${hops} times from ${s}, ten each time. The glowing path shows the way.`, `${hops} hops of ten from ${s}. Follow the glow.`, { highlight: glow }),
      // rung 4 (worked): count on by tens from the start and land on the target
      worked: rung("worked", `Watch: I start on ${s} and count on by tens: ${said}. I land on ${t}. Now you try.`, `${s} and ${hops} more tens is ${t}. Now you try!`, {
        // the worked steps: start, hop by tens, count on, land, hand back
        workedExample: { steps: [`Start on ${s}.`, `Hop ${hops} times, ten each time.`, `Count on by tens: ${said}.`, `You land on ${t}.`, "Now you try."] },
      }),
    };
  }
  // Coconut Countdown: count back from the start, one number less for each hop.
  return {
    // rung 1 (nudge): start on s, counting back means hopping back
    nudge: rung("nudge", `We start on ${s}. Counting back means we hop back.`, `Start on ${s}. Hop back.`),
    // rung 2 (strategy): say the start, then one number less for each hop
    strategy: rung("strategy", `Say ${s}. Then say one number less for each hop.`, "Count back, one hop at a time."),
    // rung 3 (narrowed): say how many hops back and glow the path
    narrowed: rung("narrowed", `Hop back ${hops} times from ${s}, and say one number for each hop. The glowing path shows the way.`, `${hops} hops back from ${s}. Follow the glow.`, { highlight: glow }),
    // rung 4 (worked): count back from the start and land on the target
    worked: rung("worked", `Watch: I start on ${s} and count back ${hops}: ${countWords(s - 1, t)}. I land on ${t}. Now you try.`, `${s} take away ${hops} is ${t}. Now you try!`, {
      // the worked steps: start, hop back, count back, land, hand back
      workedExample: { steps: [`Start on ${s}.`, `Hop back ${hops} times.`, `Count back: ${countWords(s - 1, t)}.`, `You land on ${t}.`, "Now you try."] },
    }),
  };
}

function numberLineJump(start: number, target: number, step: number): Record<HintStep, ResolvedHint> {
  const forward = target >= start;
  const dir = forward ? "on" : "back";
  const distance = Math.abs(target - start);
  const jumps = step > 0 ? Math.round(distance / step) : distance;
  return {
    nudge: rung(
      "nudge",
      `We start at ${start}. Hop to the right spot on the number line.`,
      `Start at ${start}. Hop to the target.`
    ),
    strategy: rung(
      "strategy",
      `Start at ${start} and count ${dir}, one hop at a time.`,
      `Start at ${start} and count ${dir}, one hop at a time.`
    ),
    narrowed: rung(
      "narrowed",
      `Hop from ${start} toward ${target}. The glowing spots show the path.`,
      `Hop ${dir} from ${start} to ${target} — follow the glowing spots.`,
      {
        highlight: {
          kind: "pulse-ticks",
          from: Math.min(start, target),
          to: Math.max(start, target),
        },
      }
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${start} and count ${dir} until I land on ${target}. Now you try.`,
      `Counted ${dir} from ${start} and landed on ${target}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Put your finger on ${start}.`,
            `Count ${dir}: ${forward ? start + step : start - step}${step > 1 ? ` (a jump of ${step})` : ""}.`,
            `Keep going, ${jumps} hop${jumps === 1 ? "" : "s"} in all.`,
            `You land on ${target}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function baseTenCompose(value: number): Record<HintStep, ResolvedHint> {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return {
    nudge: rung(
      "nudge",
      `Build the number ${value} using tens and ones.`,
      `Make ${value} with tens and ones.`
    ),
    strategy: rung(
      "strategy",
      "Tens are the long sticks. Ones are the singles. Put in the long sticks first, then the singles.",
      "Long sticks are tens; singles are ones."
    ),
    narrowed: rung(
      "narrowed",
      `Look at ${value}. Its first digit tells how many long sticks. Its last digit tells how many singles.`,
      "First digit: long sticks. Last digit: singles.",
      { highlight: { kind: "pulse-snap", snapId: "place-value-mat" } }
    ),
    worked: rung(
      "worked",
      `Watch: ${value} is ${tens} ten${tens === 1 ? "" : "s"} and ${ones} one${ones === 1 ? "" : "s"}. I place ${counted(tens, "long stick", "long sticks")} and ${counted(ones, "single", "singles")}. Now you try.`,
      `${value} = ${tens} ten${tens === 1 ? "" : "s"} + ${ones} one${ones === 1 ? "" : "s"}. Now you try!`,
      {
        workedExample: {
          steps: [
            `The tens digit of ${value} is ${tens}, so place ${counted(tens, "long stick", "long sticks")}.`,
            `The ones digit is ${ones}, so place ${counted(ones, "single", "singles")}.`,
            `${tens} ten${tens === 1 ? "" : "s"} is ${tens * 10}, plus ${ones} more is ${value}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * Bamboo Bundler's ladder (a loose base-ten item): the board starts with loose singles only, so the
 * strategy is tying ten singles into one ten in the tie ring, not placing ready-made tens. Words true
 * of both tiers (loose sticks or ink marks): "singles", "the tie ring", "tens". The nudge and the
 * strategy never say how many tens or ones; the narrowed rung points at the digits and rings the
 * Bundles rack and the tie ring (`place-value-mat`); only the worked rung says "2 tens and 3 ones".
 * Input: a base-ten item. Returns the four rungs, or null for the build board (its own ladder).
 */
function bundleHints(activity: Extract<Activity, { type: "base_ten_compose" }>): Record<HintStep, ResolvedHint> | null {
  if (activity.loose !== true) return null; // the build board keeps its ladder
  const v = activity.value; // the number to build
  const { tens, ones } = composeParts(activity); // the answer, said only on the worked rung
  const tensWord = counted(tens, "ten", "tens"); // "2 tens"
  const onesWord = counted(ones, "one", "ones"); // "3 ones"
  const tied = `I fill the tie ring ${counted(tens, "time", "times")}, so ${tensWord} ${tens === 1 ? "is" : "are"} tied.`; // the tying, said once
  const leftover = ones === 0 ? "No singles are left loose." : `Then I leave ${counted(ones, "single", "singles")} loose.`; // the ones
  return { // return the four rungs for Bamboo Bundler
    nudge: rung( // rung 1 (nudge): re-read the board without saying the answer
      "nudge", // the rung's name
      `Let's build ${v}. Look at the loose singles and the tie ring.`, // re-read the board
      `Build ${v}. Use the tie ring.` // on screen: build the number with the tie ring
    ),
    strategy: rung( // rung 2 (strategy): tie ten singles into one ten
      "strategy", // the rung's name
      "Put ten singles in the tie ring. Ten singles tie into one ten. Then start the next ten.", // the unitising move
      "Ten singles tie into one ten." // on screen: the unitising move, short
    ),
    narrowed: rung( // rung 3 (narrowed): point at the digits and ring the tie ring
      "narrowed", // the rung's name
      `Look at ${v}. Its first digit tells how many tens to tie. Its last digit tells how many singles stay loose.`, // the digits, not their values
      "First digit: tens to tie. Last digit: loose singles.", // on screen: the first digit is the tens to tie, the last is the loose singles
      { highlight: { kind: "pulse-snap", snapId: "place-value-mat" } } // rings the Bundles rack and the tie ring
    ),
    worked: rung( // rung 4 (worked): the only rung that says the tens and ones
      "worked", // the rung's name
      `Watch: ${v} is ${ones === 0 ? tensWord : `${tensWord} and ${onesWord}`}. ${tied} ${leftover} Now you try.`, // the answer, shown
      `${v} = ${tensWord} + ${onesWord}. Now you try!`, // on screen: the number as tens plus ones
      {
        workedExample: { // the step-by-step example shown on the worked rung
          steps: [ // the worked steps
            "Put ten singles in the tie ring. They tie into one ten.", // one ten
            `Do that ${counted(tens, "time", "times")}: ${tensWord} ${tens === 1 ? "is" : "are"} ${tens * 10}.`, // the tens
            ones === 0 ? `No singles are left loose, so ${tens * 10} is ${v}.` : `Leave ${counted(ones, "single", "singles")} loose: ${tens * 10} and ${ones} more is ${v}.`, // the ones
            "Now you try.", // last step: hand the task back
          ],
        },
      }
    ),
  };
}

function compareQuantity(a: number, b: number): Record<HintStep, ResolvedHint> {
  const winner = a > b ? "bunch A" : a < b ? "bunch B" : "neither — they're the same";
  return {
    nudge: rung(
      "nudge",
      "Look at both bunches. Which one has more?",
      "Which bunch has more? Or are they the same?"
    ),
    strategy: rung(
      "strategy",
      "Count both bunches, then see which number is bigger.",
      "Count each bunch, then compare the two numbers."
    ),
    narrowed: rung(
      "narrowed",
      "Count bunch A, then bunch B, and tap the one with more.",
      "Count one bunch, then the other — tap the bigger bunch (or 'Same').",
      { highlight: { kind: "pulse-snap", snapId: "compare-sides" } }
    ),
    worked: rung(
      "worked",
      `Watch: bunch A has ${a}, bunch B has ${b}. ${a === b ? "They're the same." : `${Math.max(a, b)} is more than ${Math.min(a, b)}, so ${winner} has more.`} Now you try.`,
      `${a} vs ${b}: ${a === b ? "same" : `${winner} has more`}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count bunch A: ${a}.`,
            `Count bunch B: ${b}.`,
            a === b
              ? `${a} equals ${b}, so they are the same.`
              : `${Math.max(a, b)} is bigger than ${Math.min(a, b)}.`,
            a === b ? "Tap 'Same'." : `Tap '${a > b ? "A" : "B"} has more'.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * The hint highlight the compare board answers by showing the bananas under each written number
 * (Number Showdown, Count and Compare). The narrowed and worked rungs carry it; `Counters` reads it.
 */
export const COMPARE_REVEAL_SNAP = "compare-reveal";

/**
 * The ladders of Number Showdown (two numerals) and Count and Compare (a numeral beside a bunch).
 * Input: a compare item. Returns its four rungs, or null for Bigger Bunch (the two drawn bunches
 * keep the original ladder). Every number comes from the item and the answer key: the numerals
 * `a` and `b` are on the board already, so the lighter rungs may say them; only the worked rung
 * says which side is more. In Count and Compare the bunch's count (`b`) is the counting task, so
 * only the worked rung says it. The narrowed and worked rungs show the bananas under the numerals.
 */
function compareKindHints(activity: Extract<Activity, { type: "compare_quantity" }>): Record<HintStep, ResolvedHint> | null {
  const { a, b } = activity; // the first side's number, the second side's number
  const want = compareAnswer(activity); // "a", "b" or "equal": the answer, said only on the worked rung
  const more = Math.max(a, b); // the bigger number (said only on the worked rung)
  const less = Math.min(a, b); // the smaller number (said only on the worked rung)
  const reveal: HintHighlight = { kind: "pulse-snap", snapId: COMPARE_REVEAL_SNAP }; // show the bananas under each numeral
  if (activity.variant === "numerals") { // Number Showdown: two written numerals, tap the bigger one or Same
    // Number Showdown: two written numerals, tap the bigger one or Same.
    const tap = want === "equal" ? "Same" : String(more); // the button the worked rung taps
    return { // return the four rungs for Number Showdown
      nudge: rung( // rung 1 (nudge): arguments: the rung name, the spoken words, the on-screen caption
        "nudge", // the rung's name
        `Look at both numbers, ${a} and ${b}. Which one is more? Or are they the same?`, // re-voice the goal with the numbers on the board
        "Which number is more? Or are they the same?" // on screen
      ),
      strategy: rung( // rung 2 (strategy): arguments: the rung name, the spoken words, the on-screen caption
        "strategy", // the rung's name
        "Count up from 1. The number you say later is more. The same number is the same amount.", // name the strategy: counting order
        "Count up from 1. The later number is more." // on screen
      ),
      narrowed: rung( // rung 3 (narrowed): arguments: the rung name, the spoken words, the on-screen caption
        "narrowed", // the rung's name
        `Look under each number. Here are ${counted(a, "banana", "bananas")} and ${counted(b, "banana", "bananas")}. Which side has more?`, // the quantities under the numerals, not the choice
        "The bananas show each number. Which side has more?", // on screen
        { highlight: reveal } // the board shows the bananas under each numeral
      ),
      worked: rung( // rung 4 (worked): arguments: the rung name, the spoken words, the on-screen caption
        "worked", // the rung's name
        want === "equal" // spoken: the same amounts or the bigger one, picked by the answer
          ? `Watch: ${counted(a, "banana", "bananas")} here and ${counted(b, "banana", "bananas")} there. They are the same, so we tap Same. Now you try.` // equal amounts
          : `Watch: ${counted(a, "banana", "bananas")} here and ${counted(b, "banana", "bananas")} there. ${more} is more than ${less}, so we tap ${more}. Now you try.`, // the bigger one
        want === "equal" ? `${a} and ${b} are the same. Tap Same. Now you try!` : `${more} is more than ${less}. Tap ${more}. Now you try!`, // on screen
        {
          highlight: reveal, // the bananas stay on show while the guide works it
          workedExample: { // the step-by-step example shown on the worked rung
            steps: [ // the worked steps
              `Under ${a} are ${counted(a, "banana", "bananas")}.`, // the first quantity
              `Under ${b} are ${counted(b, "banana", "bananas")}.`, // the second quantity
              want === "equal" ? `${a} and ${b} are the same.` : `${more} is more than ${less}.`, // the comparison
              `Tap ${tap}.`, // the choice
              "Now you try.", // hand it back
            ],
          },
        }
      ),
    };
  }
  if (activity.variant === "numeral_vs_group") { // Count and Compare: a written numeral beside a bunch of bananas
    // Count and Compare: the written numeral a beside a bunch of b bananas.
    const winner = want === "a" ? `the number ${a}` : want === "b" ? "the bunch" : ""; // the side the worked rung taps
    return { // return the four rungs for Count and Compare
      nudge: rung( // rung 1 (nudge): arguments: the rung name, the spoken words, the on-screen caption
        "nudge", // the rung's name
        `Look at the number ${a} and the bunch of bananas. Which is more? Or are they the same?`, // re-voice the goal; the bunch's count is the task
        `The number ${a} or the bunch: which is more?` // on screen
      ),
      strategy: rung( // rung 2 (strategy): arguments: the rung name, the spoken words, the on-screen caption
        "strategy", // the rung's name
        `Count the bananas in the bunch, one at a time. Then compare that number with ${a}.`, // name the strategy: count, then compare numbers
        `Count the bunch, then compare it with ${a}.` // on screen
      ),
      narrowed: rung( // rung 3 (narrowed): arguments: the rung name, the spoken words, the on-screen caption
        "narrowed", // the rung's name
        `Look under the number. ${a} has ${counted(a, "banana", "bananas")} too. Count both bunches. Which has more?`, // the numeral's quantity, not the bunch's count or the choice
        "Now both sides have bananas. Which has more?", // on screen
        { highlight: reveal } // the board shows the bananas under the numeral
      ),
      worked: rung( // rung 4 (worked): arguments: the rung name, the spoken words, the on-screen caption
        "worked", // the rung's name
        want === "equal" // spoken: the same amounts or the bigger side, picked by the answer
          ? `Watch: the bunch has ${counted(b, "banana", "bananas")}. ${b} is the same as ${a}, so we tap Same. Now you try.` // equal amounts
          : `Watch: the bunch has ${counted(b, "banana", "bananas")}. ${more} is more than ${less}, so we tap ${winner}. Now you try.`, // the bigger side
        want === "equal" ? `The bunch has ${b}. ${b} is the same as ${a}. Now you try!` : `The bunch has ${b}. ${more} is more than ${less}. Now you try!`, // on screen
        {
          highlight: reveal, // the bananas stay on show while the guide works it
          workedExample: { // the step-by-step example shown on the worked rung
            steps: [ // the worked steps
              `Count the bunch: ${counted(b, "banana", "bananas")}.`, // the bunch's count
              `The number says ${a}.`, // the numeral
              want === "equal" ? `${b} is the same as ${a}.` : `${more} is more than ${less}.`, // the comparison
              want === "equal" ? "Tap Same." : `Tap ${winner}.`, // the choice
              "Now you try.", // hand it back
            ],
          },
        }
      ),
    };
  }
  return null; // Bigger Bunch keeps the original ladder
}

function factRecall(a: number, op: Op, b: number): Record<HintStep, ResolvedHint> {
  const result = op === "+" ? a + b : a - b;
  const bigger = Math.max(a, b);
  const smaller = Math.min(a, b);
  const word = opWord(op);
  // Two-digit endless facts split tens then ones instead of counting up 1-by-1 across 30+ steps;
  // all static CONTENT facts (<= 20) keep the exact original hint copy unchanged for audio parity.
  const tens = Math.floor(smaller / 10) * 10;
  const ones = smaller % 10;
  const takeTens = Math.floor(b / 10) * 10;
  const takeOnes = b % 10;
  const splitTens = op === "+" ? tens : takeTens;
  const splitOnes = op === "+" ? ones : takeOnes;
  if ((a > 20 || b > 20 || (op === "+" && a + b > 20)) && splitTens > 0) {
    const mid = op === "+" ? bigger + tens : a - takeTens;
    if (splitOnes === 0) {
      return {
        nudge: rung("nudge", `What is ${a} ${word} ${b}? Count by tens!`, "Count by tens."),
        strategy: rung(
          "strategy",
          op === "+" ? `Start at ${bigger} and jump forward by ${tens}.` : `Start at ${a} and jump back by ${takeTens}.`,
          op === "+" ? "Jump forward by tens." : "Jump back by tens.",
        ),
        narrowed: rung(
          "narrowed",
          op === "+" ? `Start at ${bigger} and add ${tens} ten-bars.` : `Start at ${a} and take away ${takeTens} ten-bars.`,
          op === "+" ? `${bigger} + ${tens} = ?` : `${a} − ${takeTens} = ?`,
        ),
        worked: rung(
          "worked",
          `Watch: ${a} ${word} ${b} starts at ${op === "+" ? bigger : a} and ${op === "+" ? `adds ${tens}` : `takes away ${takeTens}`} to reach ${result}. Now you try.`,
          `${a} ${op === "+" ? "+" : "−"} ${b} = ${result}. Now you try!`,
          {
            workedExample: {
              steps:
                op === "+"
                  ? [`Start at ${bigger}.`, `Add ${tens}: ${bigger} + ${tens} = ${result}.`, "Now you try."]
                  : [`Start at ${a}.`, `Take ${takeTens}: ${a} − ${takeTens} = ${result}.`, "Now you try."],
            },
          },
        ),
      };
    }
    return {
      nudge: rung("nudge", `What is ${a} ${word} ${b}? Break the smaller number into tens and ones.`, `Break ${op === "+" ? smaller : b} into tens and ones.`),
      strategy: rung(
        "strategy",
        op === "+"
          ? `Start at ${bigger}. Add the tens first, then add the ones.`
          : `Start at ${a}. Take away the tens first, then take away the ones.`,
        op === "+" ? "Add the tens first, then the ones." : "Subtract the tens first, then the ones.",
      ),
      narrowed: rung(
        "narrowed",
        op === "+"
          ? `Start at ${bigger}, add ${tens} to reach ${mid}, then add ${ones} more.`
          : `Start at ${a}, take away ${takeTens} to reach ${mid}, then take away ${takeOnes} more.`,
        op === "+" ? `${bigger} + ${tens} = ${mid}, then + ${ones}` : `${a} − ${takeTens} = ${mid}, then − ${takeOnes}`,
      ),
      worked: rung(
        "worked",
        `Watch: ${a} ${word} ${b} splits into ${op === "+" ? `${bigger} plus ${tens} is ${mid}, and ${ones} more is ${result}` : `${a} minus ${takeTens} is ${mid}, minus ${takeOnes} is ${result}`}. Now you try.`,
        `${a} ${op === "+" ? "+" : "−"} ${b} = ${result}. Now you try!`,
        {
          workedExample: {
            steps:
              op === "+"
                ? [`Start at ${bigger}.`, `Add ${tens}: ${bigger} + ${tens} = ${mid}.`, `Add ${ones}: ${mid} + ${ones} = ${result}.`, "Now you try."]
                : [`Start at ${a}.`, `Take ${takeTens}: ${a} − ${takeTens} = ${mid}.`, `Take ${takeOnes}: ${mid} − ${takeOnes} = ${result}.`, "Now you try."],
          },
        },
      ),
    };
  }
  // A zero operand has no counting to show ("count on 0 more: ."), so it gets its own example.
  const zero = op === "+" ? smaller === 0 : b === 0;
  const strategy =
    op === "+"
      ? "Start at the bigger number and count on."
      : "Start at the bigger number and count back.";
  const strategySpeech =
    op === "+"
      ? `Start at the bigger number, ${bigger}, and count on.`
      : `Start at ${a} and count back ${b}.`;
  return {
    nudge: rung(
      "nudge",
      `What is ${a} ${word} ${b}? Think it through — you've got this.`,
      `What is ${a} ${word} ${b}?`
    ),
    strategy: rung("strategy", strategySpeech, strategy),
    narrowed:
      op === "+"
        ? rung(
            "narrowed",
            `Start at ${bigger} and count on ${smaller} more.`,
            `Begin at ${bigger}, then count on ${smaller}.`
          )
        : rung(
            "narrowed",
            `Start at ${a} and take away ${b}, one at a time.`,
            `Begin at ${a}, count back ${b}.`
          ),
    worked: zero
      ? rung(
          "worked",
          `Watch: ${op === "+" ? "adding" : "taking away"} zero changes nothing, so ${a} ${word} ${b} is still ${result}. Now you try.`,
          `${a} ${op} ${b} = ${result}. Now you try!`,
          {
            workedExample: {
              steps: [
                `${op === "+" ? "Adding" : "Taking away"} zero changes nothing.`,
                `${op === "+" && a === 0 ? b : a} stays ${result}.`,
                `So ${a} ${word} ${b} is ${result}.`,
                "Now you try.",
              ],
            },
          }
        )
      : rung(
      "worked",
      `Watch: ${op === "+" ? `start at ${bigger} and count on ${smaller}` : `start at ${a} and count back ${b}`} — that gives ${result}. Now you try.`,
      `${a} ${op} ${b} = ${result}. Now you try!`,
      {
        workedExample:
          op === "+"
            ? {
                steps: [
                  `Find the bigger number: ${bigger}.`,
                  `Count on ${smaller} more: ${Array.from({ length: smaller }, (_, i) => bigger + i + 1).join(", ")}.`,
                  `You land on ${result}.`,
                  `So ${a} plus ${b} is ${result}.`,
                  "Now you try.",
                ],
              }
            : {
                steps: [
                  `Start at ${a}.`,
                  `Count back ${b}: ${Array.from({ length: b }, (_, i) => a - i - 1).join(", ")}.`,
                  `You land on ${result}.`,
                  `So ${a} minus ${b} is ${result}.`,
                  "Now you try.",
                ],
              },
      }
    ),
  };
}

/**
 * A fact item's sentence with its blank filled by `x` ("2 + 3 = 5"), in symbols, or in words for the
 * spoken line ("2 plus 3 equals 5"). The numbers come from the answer key; the blank is the one the
 * child supplies. Inputs: the item, the number for the blank and whether to say it in words. Pure.
 */
function factSentence(activity: Extract<Activity, { type: "fact_recall" }>, x: number, words: boolean): string {
  const nums = factNumbers(activity).map((n, i) => (i === factBlank(activity) ? x : n)); // the blank filled
  const op = activity.fact[1]; // the sign
  const sign = words ? opWord(op) : op === "+" ? "+" : "−"; // its word, or the pad's sign
  return `${nums[0]} ${sign} ${nums[1]} ${words ? "equals" : "="} ${nums[2]}`; // a op b = c
}

/**
 * The ladders of Five-Finger Facts (`within_5`) and Missing Number (`missing`). Input: a fact item.
 * Returns its four rungs, or null for Quick Facts (it keeps {@link factRecall}). Every number comes
 * from `core/answerKey.ts`. Before the worked rung a rung only names the numbers the child can see
 * (the fact's two numbers, or the two around the box), so the answer is never said early.
 * Five-Finger Facts counts on fingers: hold up the bigger number and put up the rest counting on, or
 * hold up the first number and fold the take-away down. Missing Number is blank-aware: "? + 3 = 5"
 * and "2 + ? = 5" count up from the known part to the whole; "8 − ? = 6" counts back from 8 to 6;
 * "? − 3 = 5" puts the 3 back by counting on from 5. Each count is kept on fingers, one per step.
 */
function factKindHints(activity: Extract<Activity, { type: "fact_recall" }>): Record<HintStep, ResolvedHint> | null {
  const [a, b, c] = factNumbers(activity); // the fact's two numbers and its result
  const x = factAnswer(activity); // the number the child supplies
  const adding = activity.fact[1] === "+"; // a sum or a take-away
  /** Say a count with its noun ("1 finger", "3 fingers"). Input: the count. Returns the phrase; changes nothing. */
  const fingers = (n: number) => counted(n, "finger", "fingers"); // "1 finger", "3 fingers"
  /** Say a count of steps ("1 step", "2 steps"). Input: the count. Returns the phrase; changes nothing. */
  const steps = (n: number) => counted(n, "step", "steps"); // "1 step", "2 steps"
  const filled = factSentence(activity, x, false); // the finished fact in symbols
  const said = factSentence(activity, x, true); // and in words
  if (activity.variant === "within_5") { // Five-Finger Facts: count on fingers
    const big = Math.max(a, b); // count on from the bigger number
    const small = Math.min(a, b); // by the smaller one
    const ask = `What is ${a} ${opWord(activity.fact[1])} ${b}?`; // the fact, read aloud
    if (adding) { // a sum: hold up the bigger number and count on
      return { // return the four rungs for a finger sum
        nudge: rung("nudge", `${ask} We can use our fingers.`, `${ask} Use your fingers.`), // rung 1 (nudge): read the fact aloud and point at the fingers
        // rung 2 (strategy): hold up the bigger number, then put up the smaller one counting on
        strategy: rung("strategy", `Hold up ${fingers(big)} on one hand. Then put up ${small} more on the other hand, counting on.`, `Hold up ${big}, then ${small} more.`),
        // rung 3 (narrowed): start at the bigger number and count on one finger at a time
        narrowed: rung("narrowed", `Start at ${big}. Put up one finger at a time, ${small} in all, and count on from ${big}.`, `Start at ${big}. Count on ${fingers(small)}.`),
        // rung 4 (worked): count on from the bigger number to the result and say the fact
        worked: rung("worked", `Watch: ${fingers(big)}, then ${small} more: ${countWords(big + 1, c)}. That is ${fingers(c)}. So ${said}. Now you try.`, `${filled}. Now you try!`, {
          // the worked steps: hold up, put up more, say the total, say the fact, hand back
          workedExample: { steps: [`Hold up ${fingers(big)}.`, `Put up ${small} more: ${countWords(big + 1, c)}.`, `That is ${fingers(c)} in all.`, `So ${said}.`, "Now you try."] },
        }),
      };
    }
    return { // a take-away: return the four rungs for folding fingers down
      nudge: rung("nudge", `${ask} We can use our fingers.`, `${ask} Use your fingers.`), // rung 1 (nudge): read the fact aloud and point at the fingers
      // rung 2 (strategy): hold up the first number, fold the second down, count what is up
      strategy: rung("strategy", `Hold up ${fingers(a)}. Fold ${b} down. Count the fingers that are still up.`, `Hold up ${a}. Fold ${b} down.`),
      // rung 3 (narrowed): start at the first number and fold down one finger at a time
      narrowed: rung("narrowed", `Start at ${a}. Fold down one finger at a time and count back ${b}.`, `From ${a}, count back ${b}.`),
      // rung 4 (worked): count back to the result, count the fingers up and say the fact
      worked: rung("worked", `Watch: ${fingers(a)} up. Fold ${b} down: ${countWords(a - 1, c)}. ${fingers(c)} ${isAre(c)} still up. So ${said}. Now you try.`, `${filled}. Now you try!`, {
        // the worked steps: hold up, fold down, count back, say what is up, say the fact, hand back
        workedExample: { steps: [`Hold up ${fingers(a)}.`, `Fold ${b} down, counting back: ${countWords(a - 1, c)}.`, `${fingers(c)} ${isAre(c)} still up.`, `So ${said}.`, "Now you try."] },
      }),
    };
  }
  if (activity.variant !== "missing") return null; // Quick Facts keeps its ladder
  const blank = factBlank(activity); // 0: the first number is the box; 1: the second
  if (adding || blank === 1) { // a sum, or a take-away whose second number is the box: count from the known number to the other
    // Count from the known number to the other one; the steps counted are the box's number.
    const from = adding ? (blank === 0 ? b : a) : a; // the known part (a sum) or the start (a take-away)
    const way = adding ? "up" : "back"; // count up to the whole, or back to what is left
    const nudge = adding // the nudge sentence names only the numbers around the box
      ? blank === 0 ? `A number plus ${b} makes ${c}.` : `${a} plus a number makes ${c}.` // "? + 3 = 5", "2 + ? = 5"
      : `${a} take away a number leaves ${c}.`; // "8 − ? = 6"
    const nudgeCaption = adding ? (blank === 0 ? `What plus ${b} makes ${c}?` : `${a} plus what makes ${c}?`) : `${a} take away what leaves ${c}?`; // the same, short
    const counting = adding ? countWords(from + 1, c) : countWords(from - 1, c); // the numbers said on the way
    return { // return the four rungs for Missing Number
      nudge: rung("nudge", `${nudge} What number goes in the box?`, nudgeCaption), // rung 1 (nudge): name the numbers around the box and ask what goes in it
      // rung 2 (strategy): count from the known number to the other; the steps are the answer
      strategy: rung("strategy", `Count ${way} from ${from} to ${c}. The number of steps is the missing number.`, `Count ${way} from ${from} to ${c}.`),
      // rung 3 (narrowed): hold up one finger for each step, then count the fingers
      narrowed: rung("narrowed", `Start at ${from}. Hold up one finger for each step ${way} to ${c}. Then count your fingers.`, `From ${from} ${way} to ${c}: one finger each step.`),
      // rung 4 (worked): count the steps, say how many and say the fact
      worked: rung("worked", `Watch: start at ${from} and count ${way} to ${c}: ${counting}. That is ${steps(x)}. So ${said}. Now you try.`, `${filled}. Now you try!`, {
        // the worked steps: start, count, say the steps, say the fact, hand back
        workedExample: { steps: [`Start at ${from}.`, `Count ${way} to ${c}: ${counting}.`, `That is ${steps(x)}.`, `So ${said}.`, "Now you try."] },
      }),
    };
  }
  // "? − 3 = 5": the box held what is left and what was taken, so put the 3 back by counting on from 5.
  return {
    // rung 1 (nudge): a number take away b leaves c; ask what goes in the box
    nudge: rung("nudge", `A number take away ${b} leaves ${c}. What number goes in the box?`, `What take away ${b} leaves ${c}?`),
    // rung 2 (strategy): put back what was taken, counting on from what is left
    strategy: rung("strategy", `Put back the ${b} taken away. Start at ${c} and count on ${b}.`, `Start at ${c}, count on ${b}.`),
    // rung 3 (narrowed): start at what is left and count on, one finger at a time
    narrowed: rung("narrowed", `Start at ${c}. Count on ${b} more, one finger at a time.`, `From ${c}, count on ${b} more.`),
    // rung 4 (worked): count on from what is left, say the total and the fact
    worked: rung("worked", `Watch: start at ${c}. Count on ${b}: ${countWords(c + 1, x)}. That makes ${x}. So ${said}. Now you try.`, `${filled}. Now you try!`, {
      // the worked steps: start, count on, say the total, say the fact, hand back
      workedExample: { steps: [`Start at ${c}.`, `Count on ${b}: ${countWords(c + 1, x)}.`, `That makes ${x}.`, `So ${said}.`, "Now you try."] },
    }),
  };
}

/**
 * A seesaw item's sentence with its unknown filled by `x`, in symbols ("3 + 5 = 5 + 3", "8 = 5 + 3")
 * or in words ("3 plus 5 equals 5 plus 3"). The unknown sits in the `term` place of the missing side,
 * as on the AbstractPad (`manipulatives/abstractSentence.ts`; a test holds the two equal). Inputs: the
 * item, the number and whether to say it in words. Returns the sentence.
 */
function seesawSentence(activity: Extract<Activity, { type: "balance_equation" }>, x: number, words: boolean): string {
  /** Give the sign for an operation, as the pad's symbol or as a word. Input: the operation. Returns the text; changes nothing. */
  const sign = (o: Op) => (words ? opWord(o) : o === "+" ? "+" : "−"); // the sign, or its word
  /** Write one side of the seesaw sentence. Inputs: the side's expression and whether it holds the unknown (then `x` is printed in its place). Returns the text; changes nothing. */
  const sideText = (e: Expr, hidden: boolean): string => {
    if (typeof e === "number") return String(hidden ? x : e); // a bare number (the whole side, when hidden)
    if (!hidden || activity.term === undefined) return hidden ? String(x) : `${e.left} ${sign(e.op)} ${e.right}`; // a full sum, or a whole hidden side
    return activity.term === "left" ? `${x} ${sign(e.op)} ${e.right}` : `${e.left} ${sign(e.op)} ${x}`; // the number in the term's place
  };
  const left = sideText(activity.left, activity.missing === "left"); // the left side
  const right = sideText(activity.right, activity.missing === "right"); // the right side
  return `${left} ${words ? "equals" : "="} ${right}`; // join the two sides with equals (as a word or as the sign)
}

/**
 * The four-rung ladder for Swap Sides (#42) and Mystery Stone (#44): the unknown is one number of
 * the missing side's sum, and that side's pan already holds the other number. The rungs say "weighs"
 * and "both sides", true of the seesaw and of the ink drawing. Swap Sides' strategy names the
 * turn-around; Mystery Stone's names the count-on from the number already there. The number to add
 * is said only on the worked rung. Input: a seesaw item. Returns the ladder, or null for Make It
 * Balance (the whole side is unknown), which keeps its own.
 */
function balanceTermHints(activity: Extract<Activity, { type: "balance_equation" }>): Record<HintStep, ResolvedHint> | null {
  if (activity.term === undefined) return null; // Make It Balance keeps its ladder
  const shown = activity.missing === "right" ? "left" : "right"; // the full side
  const side = activity.missing; // the side to add to
  const k = balanceKnownTerm(activity); // already on that side's pan
  const t = balanceOtherSide(activity); // what the full side weighs
  const x = balanceAnswer(activity); // how many to add: the answer
  const highlight: HintHighlight = { kind: "pulse-snap", snapId: `balance-${side}` }; // ring the pan to add to
  const said = countWords(k + 1, t); // the numbers said counting on from k to t
  const strategy = // rung 2 (strategy): Swap Sides names the turn-around, Mystery Stone the count-on
    activity.variant === "turnaround" // Swap Sides: both sides use the same two numbers, turned around
      ? rung( // Swap Sides: build the strategy rung
          "strategy", // the rung's name
          // spoken: the turned-around numbers, the number already on the pan, count on to the weight
          `Both sides use the same two numbers, turned around. The ${side} side has ${k} already. Count on from ${k} until it weighs ${t}.`,
          `Same numbers, turned around. Count on from ${k} to ${t}.`, // on screen: the same, short
        )
      : rung( // Mystery Stone: build the strategy rung
          "strategy", // the rung's name
          // spoken: the mystery number is how many more the pan needs, counting on to the weight
          `The mystery number is how many more the ${side} side needs. Count on from ${k} until you reach ${t}.`,
          `Count on from ${k} to ${t}.`, // on screen: count on to the weight, short
        );
  return { // return the four rungs for the seesaw kinds
    nudge: rung( // rung 1 (nudge): arguments: the rung name, the spoken words, the on-screen caption
      "nudge", // the rung's name
      // spoken: the full side's weight, the other side's weight so far, and make them equal
      `The ${shown} side weighs ${t}. The ${side} side weighs ${k} so far. Make both sides weigh the same.`,
      `Make the ${side} side weigh ${t} too.`, // on screen: make the missing side weigh the same
    ),
    strategy, // rung 2 (strategy): the strategy chosen above
    narrowed: rung( // rung 3 (narrowed): arguments: the rung name, the spoken words, the on-screen caption
      "narrowed", // the rung's name
      `Add to the glowing side, one at a time. Say ${k}, then count on. Stop when you say ${t}.`, // spoken: add to the glowing side one at a time, counting on until the weight
      `Count on from ${k} to ${t} on the glowing side.`, // on screen: count on to the weight on the glowing side
      { highlight }, // glow the pan to add to
    ),
    worked: rung( // rung 4 (worked): arguments: the rung name, the spoken words, the on-screen caption
      "worked", // the rung's name
      // spoken: count on to the weight, say how many more (the answer) and the sentence
      `Watch: the ${side} side has ${k}. I count on to ${t}: ${said}. That is ${x} more. ${seesawSentence(activity, x, true)}. Now you try.`,
      `${seesawSentence(activity, x, false)}. Now you try!`, // on screen: the finished sentence in symbols
      {
        workedExample: { // the step-by-step example shown on the worked rung
          steps: [ // the worked steps
            `The ${shown} side weighs ${t}.`, // step 1: the full side's weight
            `The ${side} side has ${k}.`, // step 2: the known number on the other pan
            `Count on from ${k}: ${said}.`, // step 3: count on from the known number
            `That is ${x} more, so ${seesawSentence(activity, x, false)}.`, // step 4: the difference is the answer, said as the finished sentence
            "Now you try.", // step 5: hand the task back
          ],
        },
      },
    ),
  };
}

function balanceEquation(
  left: Expr,
  right: Expr,
  missing: "left" | "right"
): Record<HintStep, ResolvedHint> {
  const known = missing === "left" ? right : left;
  const knownVal = evalExpr(known);
  const answer = evalExpr(missing === "left" ? left : right);
  const knownText = exprText(known);
  return {
    nudge: rung(
      "nudge",
      "Make both sides weigh the same.",
      "Make it level — both sides equal."
    ),
    strategy: rung(
      "strategy",
      "Find the side you can already count, then make the other side match it.",
      "Count the known side, then match the other side to it."
    ),
    narrowed: rung(
      "narrowed",
      `Count the side that shows ${knownText}. Then build the glowing empty side until it is the same.`,
      "Count the full side. Build the glowing side to match it.",
      { highlight: { kind: "pulse-snap", snapId: `balance-${missing}` } }
    ),
    worked: rung(
      "worked",
      `Watch: ${knownText} equals ${knownVal}, so the missing part must make the other side ${knownVal} too — that's ${answer}. Now you try.`,
      `Both sides equal ${knownVal}; the missing part is ${answer}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count the known side, ${knownText}: it equals ${knownVal}.`,
            "Level means both sides are equal.",
            `So the missing side must also equal ${knownVal}.`,
            `That makes the missing part ${answer}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
