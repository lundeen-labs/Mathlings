import type { Activity, Expr } from "../core/types";
import type { Answer } from "../player/kernel";
import type { ResolvedHint } from "../content/hintLibrary";
import { frameChange, framePrefill, missingPart, wholeOf } from "../core/answerKey"; // a ten-frame item's opening count and change, a make-ten item's whole and missing part, defined once
import { balanceAnswer } from "../core/answerKey"; // a seesaw item's number in the box (the whole side, or one number of its sum), defined once
import { composeParts } from "../core/answerKey"; // a base-ten item's tens and ones, defined once

/**
 * The ABSTRACT CPA tier for the five spatial activities, as pure data: the number
 * sentence the child reads, and the {@link Answer} a typed number commits.
 *
 * The sentence always has exactly one unknown (drawn as a box) and the child
 * types the number that belongs in it. `answerFromEntry` turns that number into
 * EXACTLY the Answer shape the activity's concrete scene derives, so `gradeAnswer`,
 * `diagnose` and the hint ladder treat an abstract answer like any other:
 *
 *   ten_frame_build  "(t-1) + 1 = ?" (t ≤ 5), "5 + (t-5) = ?" (6–10),
 *                    "10 + (t-10) = ?" (teens)          → { count: n }
 *                    with pieces already on the frame (Hop On, Hop Off, One More Banana):
 *                    "start + more = ?", "start - off = ?" → { count: n }
 *   make_ten         "addend + ? = 10"                  → { count: n }
 *                    with a whole other than ten, or hidden under a leaf (Coconut Spill,
 *                    Under the Leaf): "whole = addend + ?" ("8 = 5 + ?")  → { count: n }
 *   number_line_jump "start + d = ?" / "start - d = ?"  → { position: n }
 *                    counting by tens (Vine Climb by Tens): "30, 40, ?"  → { position: n }
 *   base_ten_compose "tens×10 + ones = ?" ("30 + 4")    → { compose: ⌊n/10⌋ tens, n mod 10 ones }
 *                    from loose sticks (Bamboo Bundler): one 10 per bundle, "10 + 10 + 3 = ?"
 *   balance_equation both sides, the missing side "?"   → { count: n }
 *                    with the unknown one number of a sum (Swap Sides, Mystery Stone):
 *                    the box in that number's place ("3 + 5 = 5 + ?", "? + 3 = 8", "8 = ? + 3") → { count: n }
 *
 * The ten-frame sentence anchors the target to 5 and 10 (the ten-frame's own two
 * landmarks), so the abstract item is still the ten-frame idea, written down.
 *
 * `abstractHint` re-says each hint rung about the sentence, because the generated
 * ladder talks about the board (cells, hops, rods), which the pad does not show.
 */

export type SpatialActivity = Extract<
  Activity,
  { type: "ten_frame_build" | "make_ten" | "number_line_jump" | "base_ten_compose" | "balance_equation" }
>;

export type SentenceToken =
  | { kind: "number"; value: number }
  | { kind: "operator"; symbol: "+" | "-" | "=" | "," } // ",": between the numbers of a counting sequence ("30, 40, ?")
  | { kind: "unknown" };

export interface AbstractSentence {
  tokens: SentenceToken[];
  /** The most digits the answer can have (the pad stops accepting digits after this). */
  maxDigits: number;
}

const SPATIAL_TYPES: ReadonlySet<Activity["type"]> = new Set([
  "ten_frame_build",
  "make_ten",
  "number_line_jump",
  "base_ten_compose",
  "balance_equation",
]);

export function isSpatialActivity(activity: Activity): activity is SpatialActivity {
  return SPATIAL_TYPES.has(activity.type);
}

/** Narrow to the five spatial activities (the only ones with an abstract sentence here). */
export function asSpatial(activity: Activity): SpatialActivity {
  if (!isSpatialActivity(activity)) {
    throw new Error(`AbstractPad received a ${activity.type} activity`);
  }
  return activity;
}

const num = (value: number): SentenceToken => ({ kind: "number", value });
/**
 * Builds an operator token for a sentence.
 * Input: the symbol (plus, minus, equals or comma). Returns: the token. Changes nothing.
 */
const op = (symbol: "+" | "-" | "=" | ","): SentenceToken => ({ kind: "operator", symbol });
const UNKNOWN: SentenceToken = { kind: "unknown" };

function exprTokens(e: Expr): SentenceToken[] {
  return typeof e === "number" ? [num(e)] : [num(e.left), op(e.op), num(e.right)];
}

/**
 * The tokens of a seesaw item's missing side. Inputs: the side and the item's `term`. Without a term
 * (or for a bare number) the whole side is the box; with one, the side's sum is written out with the
 * box in the term's place ("5 + ?" for term right, "? + 3" for term left). Returns the tokens.
 */
function missingTokens(e: Expr, term: "left" | "right" | undefined): SentenceToken[] {
  if (term === undefined || typeof e === "number") return [UNKNOWN]; // the whole side is unknown
  return term === "left" ? [UNKNOWN, op(e.op), num(e.right)] : [num(e.left), op(e.op), UNKNOWN]; // the box inside the sum
}

/** The number sentence for an activity's abstract tier. */
export function abstractSentence(activity: Activity): AbstractSentence {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build": {
      const t = a.target;
      if (a.start !== undefined && a.layout !== "scatter") { // a frame item that starts with pieces on it (not the scattered jar)
        // Hop On ("4 + 3 = ?"), Hop Off ("7 − 2 = ?") and One More Banana ("4 + 1 = ?", "4 − 1 = ?"):
        // the pieces already there, the change, and the count at the end.
        const change = frameChange(a); // + added, − taken off
        return { // the sentence and its digit limit
          // tokens: pieces already there, plus or minus the change, the size of the change, equals, and the box
          tokens: [num(framePrefill(a)), op(change >= 0 ? "+" : "-"), num(Math.abs(change)), op("="), UNKNOWN],
          maxDigits: 2, // the answer is at most 10
        };
      }
      const [x, y] = t <= 5 ? [t - 1, 1] : t <= 10 ? [5, t - 5] : [10, t - 10];
      return { tokens: [num(x), op("+"), num(y), op("="), UNKNOWN], maxDigits: 2 };
    }
    case "make_ten":
      if (a.cover === true || wholeOf(a) !== 10) { // cover items and wholes other than ten write the whole first
        // Coconut Spill and Under the Leaf write the whole first, as the catalogue does ("5 = 2 + ?"):
        // a number split into two parts (K.OA.3), with the equals sign meaning "is the same as".
        return { tokens: [num(wholeOf(a)), op("="), num(a.addend), op("+"), UNKNOWN], maxDigits: 2 }; // the missing part is at most 9
      }
      return { tokens: [num(a.addend), op("+"), UNKNOWN, op("="), num(10)], maxDigits: 2 };
    case "number_line_jump": {
      const digits = Math.max(2, String(Math.max(a.max ?? 0, a.target, a.start)).length); // room for the line's biggest number (3 for 100)
      const tick = a.tick ?? 1; // the gap between stops
      if (tick > 1 && a.target > a.start) { // skip-count lines read as a count by tens
        // Vine Climb by Tens, written as the count by tens it is (K.CC.1): the last few stops before
        // the landing, then the box ("30, 40, ?"; at most three numbers, never before the start). A one-knot
        // climb would show a single number, which is no pattern, so it reaches back below the start for two
        // (10 to 20 reads "0, 10, ?"), never below 0.
        let lowest = Math.max(a.start, a.target - 3 * tick); // the first stop shown: within the climb
        if ((a.target - lowest) / tick < 2) lowest = Math.max(0, a.target - 2 * tick); // a one-knot climb: two stops, from below the start
        const said: SentenceToken[] = []; // the numbers shown, with commas between
        for (let n = lowest; n < a.target; n += tick) said.push(num(n), op(",")); // each stop before the landing
        if (said.length >= 4) return { tokens: [...said, UNKNOWN], maxDigits: digits }; // two numbers or more: a pattern to continue
      }
      const forward = a.target >= a.start;
      const distance = Math.abs(a.target - a.start);
      return {
        tokens: [num(a.start), op(forward ? "+" : "-"), num(distance), op("="), UNKNOWN],
        maxDigits: digits, // the landing fits the pad, 100 included
      };
    }
    case "base_ten_compose": {
      if (a.loose === true) { // loose singles are written as a sum of tens and ones
        // Bamboo Bundler: every tied bundle is its own 10 ("10 + 10 + 3 = ?"), the catalogue's
        // "10 ones = 1 ten" written as a sum; no "+ 0" when nothing is left loose.
        const parts = composeParts(a); // the tens tied and the ones left loose
        const terms = [...Array.from({ length: parts.tens }, () => 10), ...(parts.ones > 0 ? [parts.ones] : [])]; // one 10 per bundle, then the loose ones
        const tokens = terms.flatMap((t, i) => (i === 0 ? [num(t)] : [op("+"), num(t)])); // "10 + 10 + 3"
        return { tokens: [...tokens, op("="), UNKNOWN], maxDigits: 2 }; // the number is at most 49
      }
      const tens = Math.floor(a.value / 10);
      const ones = a.value % 10;
      return { tokens: [num(tens * 10), op("+"), num(ones), op("="), UNKNOWN], maxDigits: 2 };
    }
    case "balance_equation": {
      const left = a.missing === "left" ? missingTokens(a.left, a.term) : exprTokens(a.left); // the box (or the box inside the sum) on the left
      const right = a.missing === "right" ? missingTokens(a.right, a.term) : exprTokens(a.right); // or on the right
      return { tokens: [...left, op("="), ...right], maxDigits: 2 };
    }
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

/** The Answer a typed number commits — the same shape the activity's scene derives. */
export function answerFromEntry(activity: Activity, value: number): Answer {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build":
    case "make_ten":
    case "balance_equation":
      return { kind: "count", value };
    case "number_line_jump":
      return { kind: "position", value };
    case "base_ten_compose":
      return { kind: "compose", tens: Math.floor(value / 10), ones: value % 10 };
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

/** The number that belongs in the box — the answer key `gradeAnswer` checks, as an entry. */
export function correctEntry(activity: Activity): number {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build":
      return a.target;
    case "make_ten":
      return missingPart(a); // whole minus the part shown (10 - addend for Make Ten)
    case "number_line_jump":
      return a.target;
    case "base_ten_compose":
      return a.value;
    case "balance_equation":
      return balanceAnswer(a); // the whole missing side, or the one number of its sum in the box
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

function sentenceWith(sentence: AbstractSentence, box: string): string {
  return sentence.tokens
    .map((t) => (t.kind === "number" ? String(t.value) : t.kind === "operator" ? (t.symbol === "-" ? "−" : t.symbol) : box))
    .join(" ") // join the tokens with spaces
    .replace(/ ,/g, ","); // a comma sits against the number before it ("30, 40, ?")
}

/** The sentence as text with the box filled by `value` ("6 + 4 = 10"); minus is "−". */
export function filledSentence(sentence: AbstractSentence, value: number): string {
  return sentenceWith(sentence, String(value));
}

/** The sentence as text with the box shown as "?" ("6 + ? = 10"); minus is "−". */
export function sentenceText(sentence: AbstractSentence): string {
  return sentenceWith(sentence, "?");
}

const SPOKEN_OP: Record<"+" | "-" | "=" | ",", string> = { "+": "plus", "-": "minus", "=": "equals", ",": "," }; // a comma is read as a pause

/**
 * The sentence in words for a screen reader ("6 plus what number equals 10?").
 * With an `entry`, the unknown is read as the typed number instead.
 */
export function spokenSentence(sentence: AbstractSentence, entry?: string): string {
  const words = sentence.tokens.map((t) =>
    t.kind === "number"
      ? String(t.value)
      : t.kind === "operator"
        ? SPOKEN_OP[t.symbol]
        : entry !== undefined && entry !== ""
          ? entry
          : "what number",
  );
  const text = words.join(" ").replace(/ ,/g, ","); // a comma sits against the number before it
  return entry !== undefined && entry !== "" ? text : `${text}?`;
}

/**
 * The strategy for a sentence with a sum on each side and the box inside one of them ("3 + 5 = 5 + ?",
 * Swap Sides). Input: the two sides' tokens. Returns "Both sides add the same two numbers. 3 plus 5 is 8.
 * Start at 5 and count on until you reach 8." when the box's side is a sum (plus) whose shown number is
 * one of the full side's numbers, else null (every other sentence keeps its strategy). Says the box's
 * number only where the sentence already prints it.
 */
function turnAroundStrategy(sides: SentenceToken[][]): string | null {
  if (sides.some((s) => s.length !== 3)) return null; // needs a sum on each side
  const full = sides.find((s) => s.every((t) => t.kind !== "unknown")); // the side with no box
  const boxed = sides.find((s) => s.some((t) => t.kind === "unknown")); // the side with the box
  if (full === undefined || boxed === undefined) return null; // not one full sum and one with a box
  const [x, o, y] = full; // the full side: x o y
  const shown = boxed.find((t) => t.kind === "number"); // the boxed side's shown number
  const plus = boxed.some((t) => t.kind === "operator" && t.symbol === "+"); // the boxed side adds
  if (x.kind !== "number" || o.kind !== "operator" || o.symbol !== "+" || y.kind !== "number" || shown?.kind !== "number" || !plus) return null; // only two sums
  if (shown.value !== x.value && shown.value !== y.value) return null; // not the same two numbers: no turn-around to name
  const total = x.value + y.value; // what the full side is
  // say both sides add the same two numbers, then count on from the shown number to the total
  return `Both sides add the same two numbers. ${x.value} plus ${y.value} is ${total}. Start at ${shown.value} and count on until you reach ${total}.`;
}

/**
 * The strategy for a side that adds two or more tens and then at most one other number ("10 + 10 +
 * 3 = ?", Bamboo Bundler's sentence, one 10 per tied bundle). Input: the two sides' tokens. Returns
 * "Count the tens: 10, 20. Then count on 3." (the tens counted, never the total), "Count by tens. Say
 * one ten for each 10." when every number is a ten, or null for any other sentence.
 */
function tensSumStrategy(sides: SentenceToken[][]): string | null {
  const sum = sides.find((s) => s.length >= 5 && s.every((t) => t.kind !== "unknown")); // a full side of three numbers or more
  if (sum === undefined) return null; // not a long sum
  if (!sum.every((t) => t.kind !== "operator" || t.symbol === "+")) return null; // only adding
  const numbers = sum.flatMap((t) => (t.kind === "number" ? [t.value] : [])); // the numbers added, in order
  const tens = numbers.findIndex((n) => n !== 10); // how many 10s lead the sum (-1: all of them)
  const lead = tens === -1 ? numbers.length : tens; // the count of leading tens
  if (lead < 2 || numbers.length - lead > 1) return null; // needs two tens or more, then one number at most
  if (lead === numbers.length) return "Count by tens. Say one ten for each 10."; // all tens: the count is the task
  const counts = Array.from({ length: lead }, (_, i) => String((i + 1) * 10)).join(", "); // "10, 20": the tens, not the total
  return `Count the tens: ${counts}. Then count on ${numbers[lead]}.`; // then the loose ones
}

/**
 * How to work a sentence out, in counting words, without saying the answer:
 *   "a + b = ?" / "a − b = ?" (either side) → start at a and count on / back b;
 *   "a + ? = c"                            → start at a and count on to c;
 *   "? = n" / "n = ?"                      → the equals sign means the same amount.
 */
function sentenceStrategy(sentence: AbstractSentence): string {
  const shown = sentence.tokens.flatMap((t) => (t.kind === "number" ? [t.value] : [])); // the numbers printed
  if (sentence.tokens.some((t) => t.kind === "operator" && t.symbol === ",") && shown.length >= 2) { // a counting sequence with at least two numbers shown
    // A counting sequence ("30, 40, ?"): keep counting by the same amount.
    const by = shown[shown.length - 1] - shown[shown.length - 2]; // how much each number goes up
    const last = shown[shown.length - 1]; // the number just before the box
    // count by tens, or by the step between the last two numbers shown
    return by === 10 ? `Count by tens. Say the next ten after ${last}.` : `Count on by ${by}. Say the number ${by} after ${last}.`;
  }
  const eq = sentence.tokens.findIndex((t) => t.kind === "operator" && t.symbol === "=");
  const sides = [sentence.tokens.slice(0, eq), sentence.tokens.slice(eq + 1)];
  const turned = turnAroundStrategy(sides); // "3 + 5 = 5 + ?": a sum on each side
  if (turned !== null) return turned; // the same two numbers, turned around
  const tied = tensSumStrategy(sides); // "10 + 10 + 3 = ?": a ten for each bundle (Bamboo Bundler)
  if (tied !== null) return tied; // count the tens, then the ones
  const known = sides.find((s) => s.length === 3 && s.every((t) => t.kind !== "unknown"));
  if (known !== undefined) {
    const [a, o, b] = known;
    if (a.kind === "number" && o.kind === "operator" && b.kind === "number") {
      return `Start at ${a.value} and count ${o.symbol === "-" ? "back" : "on"} ${b.value}.`;
    }
  }
  const partial = sides.find((s) => s.length === 3);
  const other = sides.find((s) => s !== partial);
  if (partial !== undefined && other?.length === 1) {
    const a = partial[0].kind === "number" ? partial[0] : partial[2]; // the sum's shown number: "6 + ?" starts at 6, "? + 3" at 3 (adding turns around)
    const [c] = other;
    if (a.kind === "number" && c.kind === "number") {
      return `Start at ${a.value} and count on until you reach ${c.value}.`;
    }
  }
  return "The equals sign means both sides are the same amount.";
}

/**
 * The hint ladder's rung for the ABSTRACT tier. The generated ladder (and the
 * misconception corrections) talk about the board — cells, hops, rods, the scale —
 * which is not on screen when the child is answering a sentence on the pad, so here
 * the same rung is re-said about the sentence. The rung, its icon and its highlight
 * (which rings the box on the pad) are kept; only the words change, and as in the
 * generated ladder only the `worked` rung says the answer.
 */
export function abstractHint(activity: Activity, generated: ResolvedHint): ResolvedHint {
  const sentence = abstractSentence(activity);
  const text = sentenceText(sentence);
  const strategy = sentenceStrategy(sentence);
  const hint: ResolvedHint = { step: generated.step, icon: generated.icon, speech: "", caption: "" };
  if (generated.highlight !== undefined) hint.highlight = generated.highlight;
  switch (generated.step) {
    case "nudge":
      hint.speech = `Read the number sentence again. ${spokenSentence(sentence)}`;
      hint.caption = `Read it again: ${text} What number goes in the box?`;
      break;
    case "strategy":
      hint.speech = strategy;
      hint.caption = strategy;
      break;
    case "narrowed":
      hint.speech = `The glowing box is the number to find. ${strategy}`;
      hint.caption = `The glowing box is the number to find. ${strategy}`;
      break;
    case "worked": {
      const key = correctEntry(activity);
      const filled = filledSentence(sentence, key);
      hint.speech = `Watch: ${strategy} The box is ${key}. Now you try.`;
      hint.caption = `${filled}. Now you try!`;
      hint.workedExample = {
        steps: [`Read it: ${text}`, strategy, `So the box is ${key}: ${filled}.`, "Now you try."],
      };
      break;
    }
    default: {
      const _exhaustive: never = generated.step;
      return _exhaustive;
    }
  }
  return hint;
}
