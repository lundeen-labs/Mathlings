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
   * The story place an item is played in when it lives outside the Jungle (a place id from
   * `story/lands.ts`, e.g. "shell_beach"). It picks the guide, the board, the pieces and the copy.
   * Absent on every Jungle item, whose place follows from its skills (`game/guides.ts` `regionOf`).
   */
  place?: string;
}

export type Activity =
  // `layout: "chain"` is Barrel of Monkeys in Banana Grove: the ten-frame stood on its side, two
  // chains of five monkeys hooked arm to arm from a branch (the same 5-and-5 structure, same grading).
  | (ActivityBase & { type: "ten_frame_build"; target: number; frames: 1 | 2; layout?: "chain" })
  | (ActivityBase & { type: "number_line_jump"; start: number; target: number; step?: number })
  | (ActivityBase & { type: "make_ten"; addend: number })
  | (ActivityBase & { type: "base_ten_compose"; value: number })
  | (ActivityBase & { type: "balance_equation"; left: Expr; right: Expr; missing: "left" | "right" })
  | (ActivityBase & { type: "compare_quantity"; a: number; b: number })
  | (ActivityBase & { type: "fact_recall"; fact: [number, Op, number] })
  // A number bond (Hammock Hollow): two parts make a whole. `missing: "whole"` asks for the whole from
  // both parts (putting together); `missing: "part"` shows the whole and `parts[0]` and asks for `parts[1]`.
  | (ActivityBase & { type: "number_bond"; whole: number; parts: [number, number]; missing: "whole" | "part" })
  // A quick look (Jaguar Rocks): `count` things in an open arrangement, never flashed or hidden; the
  // child taps the matching number card. `groups` are the parts the eye sees (5 on a die is 4 and 1).
  | (ActivityBase & { type: "quick_look"; count: number; arrangement: QuickLookArrangement; groups: number[] });

/** How a quick look's things are laid out: a die face, a ten-frame, two hands, a domino, or a small scatter. */
export type QuickLookArrangement = "dice" | "ten_frame" | "fingers" | "domino" | "scatter";

export type ActivityType = Activity["type"];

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

