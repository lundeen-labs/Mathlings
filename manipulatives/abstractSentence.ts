import type { Activity, Expr } from "../core/types";
import type { Answer } from "../player/kernel";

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
 */

export type SpatialActivity = Extract<
  Activity,
  { type: "ten_frame_build" | "make_ten" | "number_line_jump" | "base_ten_compose" | "balance_equation" }
>;

export type SentenceToken =
  | { kind: "number"; value: number }
  | { kind: "operator"; symbol: "+" | "-" | "=" }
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
const op = (symbol: "+" | "-" | "="): SentenceToken => ({ kind: "operator", symbol });
const UNKNOWN: SentenceToken = { kind: "unknown" };

function exprTokens(e: Expr): SentenceToken[] {
  return typeof e === "number" ? [num(e)] : [num(e.left), op(e.op), num(e.right)];
}

/** The number sentence for an activity's abstract tier. */
export function abstractSentence(activity: Activity): AbstractSentence {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build": {
      const t = a.target;
      const [x, y] = t <= 5 ? [t - 1, 1] : t <= 10 ? [5, t - 5] : [10, t - 10];
      return { tokens: [num(x), op("+"), num(y), op("="), UNKNOWN], maxDigits: 2 };
    }
    case "make_ten":
      return { tokens: [num(a.addend), op("+"), UNKNOWN, op("="), num(10)], maxDigits: 2 };
    case "number_line_jump": {
      const forward = a.target >= a.start;
      const distance = Math.abs(a.target - a.start);
      return {
        tokens: [num(a.start), op(forward ? "+" : "-"), num(distance), op("="), UNKNOWN],
        maxDigits: 2,
      };
    }
    case "base_ten_compose": {
      const tens = Math.floor(a.value / 10);
      const ones = a.value % 10;
      return { tokens: [num(tens * 10), op("+"), num(ones), op("="), UNKNOWN], maxDigits: 2 };
    }
    case "balance_equation": {
      const left = a.missing === "left" ? [UNKNOWN] : exprTokens(a.left);
      const right = a.missing === "right" ? [UNKNOWN] : exprTokens(a.right);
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

function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

/** The number that belongs in the box — the answer key `gradeAnswer` checks, as an entry. */
export function correctEntry(activity: Activity): number {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build":
      return a.target;
    case "make_ten":
      return 10 - a.addend;
    case "number_line_jump":
      return a.target;
    case "base_ten_compose":
      return a.value;
    case "balance_equation":
      return evalExpr(a[a.missing]);
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

/** The sentence as text with the box filled by `value` ("6 + 4 = 10"); minus is "−". */
export function filledSentence(sentence: AbstractSentence, value: number): string {
  return sentence.tokens
    .map((t) =>
      t.kind === "number" ? String(t.value) : t.kind === "operator" ? (t.symbol === "-" ? "−" : t.symbol) : String(value),
    )
    .join(" ");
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
