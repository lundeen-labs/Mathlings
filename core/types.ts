export type SkillId = string;
export type Op = "+" | "-";
export type AudioRef = string;
export type CpaLevel = "concrete" | "pictorial" | "abstract";

export type Expr = number | { left: number; op: Op; right: number };

export interface ActivityBase {
  id: string;
  skills: SkillId[];
  cpa: CpaLevel;
  promptAudio: AudioRef;
  misconceptionTags?: string[];
  /**
   * Which kind of this type the item is (docs/curriculum/architecture.md §5.1): "scatter", "join",
   * "spill" and so on. Absent on the original kinds, so their saved ids and attempts stay valid.
   * The catalogue key of an item is `${type}:${variant ?? "default"}` ({@link kindKey}).
   */
  variant?: string; // optional: the kind within its type; absent means the original kind
}

export type Activity =
  // `layout: "chain"` is Barrel of Monkeys in Banana Grove: the ten-frame stood on its side, two
  // chains of five monkeys hooked arm to arm from a branch (the same 5-and-5 structure, same grading).
  // `layout: "scatter"` is Firefly Count: the pieces start scattered over the board instead of in a tray.
  // `start` pieces are already on the frame when the item opens (Hop On the Log, One More Banana);
  // `startLocked` keeps them there (the child only adds), otherwise the child may also take them off.
  // The answer is always the count on the frame when Done is pressed, graded against `target`.
  | (ActivityBase & { type: "ten_frame_build"; target: number; frames: 1 | 2; layout?: "chain" | "scatter"; start?: number; startLocked?: boolean })
  // `tick` is the gap between the marked stops (10 for Vine Climb by Tens), `max` the last stop drawn.
  | (ActivityBase & { type: "number_line_jump"; start: number; target: number; step?: number; tick?: number; max?: number })
  // `whole` is the number the two parts make (10 when absent: Make Ten); `cover` hides the empty
  // part of the frame under a leaf (Under the Leaf). The answer is the missing part, `whole - addend`.
  | (ActivityBase & { type: "make_ten"; addend: number; whole?: number; cover?: boolean })
  // `loose`: the board starts with single pieces only and ten of them must be bundled (Bamboo Bundler).
  | (ActivityBase & { type: "base_ten_compose"; value: number; loose?: boolean })
  // `term`: the unknown is that number inside the missing side's sum ("? + 3 = 8"), not the whole side.
  | (ActivityBase & { type: "balance_equation"; left: Expr; right: Expr; missing: "left" | "right"; term?: "left" | "right" })
  | (ActivityBase & { type: "compare_quantity"; a: number; b: number })
  // `blank`: which number of `a op b = c` the child supplies, 0 = a, 1 = b, 2 = c (2 when absent).
  | (ActivityBase & { type: "fact_recall"; fact: [number, Op, number]; blank?: 0 | 1 | 2 });

export type ActivityType = Activity["type"];

/** The catalogue key of an item's kind, `type:variant` ("ten_frame_build:scatter", "make_ten:default"). */
export function kindKey(activity: Pick<ActivityBase, "variant"> & { type: string }): string {
  return `${activity.type}:${activity.variant ?? "default"}`; // the original kinds read as ":default"
}

/**
 * One graded interaction, appended to the on-device response log. This is the
 * raw trace the continuous-learning engine learns from — the substrate for
 * spaced review and online difficulty/ability calibration. COPPA-clean by
 * construction: only an activity id, the skills it exercised, the boolean
 * outcome, the model's predicted success, and a timestamp — no PII, no device id.
 */
export interface Attempt {
  activityId: string;
  skills: SkillId[];
  correct: boolean;
  /** P(success) the selector predicted for this item at serve time, in [0,1]. */
  predicted: number;
  ts: number;
  /** The strategy tag the board derived from the child's moves ("started-bigger"), when it derives one (mastery/strategy.ts). A tag, never a recording. */
  strategy?: string;
}

/**
 * The hint-ladder rung (spec §8). Canonical home — `player/lifecycle.ts` and
 * `content/hintLibrary.ts` declare structurally identical aliases that a later
 * integration step reconciles to import from here. Four members, escalating from
 * a gentle nudge to a fully worked example; the first miss never reaches "worked".
 */
export type HintStep = "nudge" | "strategy" | "narrowed" | "worked";

/**
 * A declarative overlay directive a renderer may honor to draw attention to the
 * relevant part of its manipulative during a hint. Canonical home (mirrors the
 * alias in `content/hintLibrary.ts`). Renderers branch on `kind`.
 */
export type HintHighlight =
  | { kind: "pulse-cells"; cells: number[] }
  | { kind: "pulse-ticks"; from: number; to: number }
  | { kind: "pulse-snap"; snapId: string };

