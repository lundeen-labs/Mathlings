import type { Activity } from "../core/types";
import { numberKey, type Answer } from "../player/kernel";
import type { ResolvedHint } from "../content/hintLibrary";
import type { AbstractSentence, SentenceToken } from "./sentences/shared";
import { tenFrameAnswer, tenFrameSentence } from "./sentences/tenFrame";
import { makeTenAnswer, makeTenSentence } from "./sentences/makeTen";
import { numberLineAnswer, numberLineSentence } from "./sentences/numberLine";
import { baseTenAnswer, baseTenSentence } from "./sentences/baseTen";
import { balanceAnswer, balanceSentence } from "./sentences/balance";

// The token model lives with the family sentence builders in `sentences/shared.ts`.
export type { AbstractSentence, SentenceToken };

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
 *   make_ten         "addend + ? = 10"                  → { count: n }
 *   number_line_jump "start + d = ?" / "start - d = ?"  → { position: n }
 *   base_ten_compose "tens×10 + ones = ?" ("30 + 4")    → { compose: ⌊n/10⌋ tens, n mod 10 ones }
 *   balance_equation both sides, the missing side "?"   → { count: n }
 *
 * The ten-frame sentence anchors the target to 5 and 10 (the ten-frame's own two
 * landmarks), so the abstract item is still the ten-frame idea, written down.
 *
 * `abstractHint` re-says each hint rung about the sentence, because the generated
 * ladder talks about the board (cells, hops, rods), which the pad does not show.
 *
 * Each family's sentence and entry → Answer mapping live in `sentences/<family>.ts`;
 * the two functions here only dispatch on type. The box's value is the kernel's
 * `answerKey`, the one key the grader checks.
 */

export type SpatialActivity = Extract<
  Activity,
  { type: "ten_frame_build" | "make_ten" | "number_line_jump" | "base_ten_compose" | "balance_equation" }
>;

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

/**
 * Whether the item's abstract tier is answered on the number pad (`AbstractPad`): every spatial item
 * but a judge card whose abstract tier is the written sentence with its three verdict buttons (Fair
 * Seesaw?, `balance_equation:true_false`, contract wave-1b.md E8). Which Is Heavier? has no abstract
 * tier at all (`KIND_TIERS`). Every place that takes "abstract and spatial" to mean "the pad" asks
 * this: the player's pad hints and board width, the pad's spoken hint lines, the abstract praise.
 * Deliberately not a type guard: a judge card is spatial even though it is not answered on the pad.
 */
export function answeredOnPad(activity: Activity): boolean {
  return isSpatialActivity(activity) && !(activity.type === "balance_equation" && activity.variant === "true_false");
}

/** Narrow to the five spatial activities (the only ones with an abstract sentence here). */
export function asSpatial(activity: Activity): SpatialActivity {
  if (!isSpatialActivity(activity)) {
    throw new Error(`AbstractPad received a ${activity.type} activity`);
  }
  return activity;
}

/** The number sentence for an activity's abstract tier. */
export function abstractSentence(activity: Activity): AbstractSentence {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build":
      return tenFrameSentence(a);
    case "make_ten":
      return makeTenSentence(a);
    case "number_line_jump":
      return numberLineSentence(a);
    case "base_ten_compose":
      return baseTenSentence(a);
    case "balance_equation":
      return balanceSentence(a);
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
      return tenFrameAnswer(a, value);
    case "make_ten":
      return makeTenAnswer(a, value);
    case "number_line_jump":
      return numberLineAnswer(a, value);
    case "base_ten_compose":
      return baseTenAnswer(a, value);
    case "balance_equation":
      return balanceAnswer(a, value);
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

/**
 * The number that belongs in the box — the answer key `gradeAnswer` checks, as an entry (`numberKey`,
 * which throws for a judge kind: its verdict is never typed on the pad).
 */
export function correctEntry(activity: Activity): number {
  return numberKey(asSpatial(activity));
}

function sentenceWith(sentence: AbstractSentence, box: string): string {
  return sentence.tokens
    .map((t) => (t.kind === "number" ? String(t.value) : t.kind === "operator" ? (t.symbol === "-" ? "−" : t.symbol) : box))
    .join(" ");
}

/** The sentence as text with the box filled by `value` ("6 + 4 = 10"); minus is "−". */
export function filledSentence(sentence: AbstractSentence, value: number): string {
  return sentenceWith(sentence, String(value));
}

/** The sentence as text with the box shown as "?" ("6 + ? = 10"); minus is "−". */
export function sentenceText(sentence: AbstractSentence): string {
  return sentenceWith(sentence, "?");
}

const SPOKEN_OP: Record<"+" | "-" | "=", string> = { "+": "plus", "-": "minus", "=": "equals" };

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
  const text = words.join(" ");
  return entry !== undefined && entry !== "" ? text : `${text}?`;
}

const SAME_AMOUNT = "The equals sign means both sides are the same amount.";

/**
 * How to work a sentence out, in counting words, without saying the answer. A count is named only
 * when counting gives the box's number; anything else gets the equals-sign sentence, never a count
 * that would lead to a wrong number:
 *   "a + b = ?" / "a − b = ?" (the box is a whole side) → start at a and count on / back b;
 *   "a + ? = c"                                         → start at a and count on to c;
 *   "a − ? = c" (or c smaller than a)                   → start at a and count back to c;
 *   "a + b = b + ?", "? − b = c", "? = n", "n = ?"       → the equals sign means the same amount.
 * Counting the known side of "3 + 5 = 5 + ?" would land on 8, the operator-on-equals misconception,
 * so a box inside a sum on one side never gets a count. A family whose kind needs another strategy
 * (counting by tens) sets `strategy` on its sentence instead.
 */
function sentenceStrategy(sentence: AbstractSentence): string {
  const eq = sentence.tokens.findIndex((t) => t.kind === "operator" && t.symbol === "=");
  const sides = [sentence.tokens.slice(0, eq), sentence.tokens.slice(eq + 1)];
  const boxed = sides.find((s) => s.some((t) => t.kind === "unknown"));
  const other = sides.find((s) => s !== boxed);
  if (boxed === undefined || other === undefined) return SAME_AMOUNT;
  if (boxed.length === 1 && other.length === 3) {
    const [a, o, b] = other;
    if (a.kind === "number" && o.kind === "operator" && b.kind === "number") {
      return `Start at ${a.value} and count ${o.symbol === "-" ? "back" : "on"} ${b.value}.`;
    }
  }
  if (boxed.length === 3 && other.length === 1) {
    const [a, o, box] = boxed;
    const [c] = other;
    if (a.kind === "number" && o.kind === "operator" && box.kind === "unknown" && c.kind === "number") {
      const back = o.symbol === "-" || c.value < a.value;
      return `Start at ${a.value} and count ${back ? "back" : "on"} until you reach ${c.value}.`;
    }
  }
  return SAME_AMOUNT;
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
  return sentenceHint(abstractSentence(activity), correctEntry(activity), generated);
}

/**
 * {@link abstractHint} for a sentence and the number in its box. The strategy is the family
 * builder's own (`sentence.strategy`) when it set one, else the generic rule.
 */
export function sentenceHint(sentence: AbstractSentence, key: number, generated: ResolvedHint): ResolvedHint {
  const text = sentenceText(sentence);
  const strategy = sentence.strategy ?? sentenceStrategy(sentence);
  const hint: ResolvedHint = { step: generated.step, icon: generated.icon, speech: "", caption: "" };
  if (generated.highlight !== undefined) hint.highlight = generated.highlight;
  switch (generated.step) {
    case "nudge":
      hint.speech = `Read the number sentence again. ${spokenSentence(sentence)}`;
      hint.caption = `Read it again: ${text}${/[.!?]$/.test(text) ? "" : "."} What number goes in the box?`; // a sentence ending in a number gets its full stop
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
