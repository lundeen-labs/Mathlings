import type { VariantOf } from "./kind";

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
}

/**
 * One activity item. `variant` names the item's kind within its type (`core/kind.ts`; absent = the
 * type's original kind). Every other field after `type` is the item's payload; the optional ones are
 * read only by the kinds that use them, so an item without them plays exactly as before.
 */
export type Activity =
  // `layout: "chain"` is Barrel of Monkeys in Banana Grove: the ten-frame stood on its side, two
  // chains of five monkeys hooked arm to arm from a branch (the same 5-and-5 structure, same grading).
  // Its items carry `variant: "chain"` too; the two always go together (checked in validateContent).
  | (ActivityBase & {
      type: "ten_frame_build";
      variant?: VariantOf<"ten_frame_build">;
      target: number;
      frames: 1 | 2;
      layout?: "chain";
      /** Counters already in the frame when the item starts (fill_to: removable; join: locked). */
      prefill?: number;
      /** Seeds the scattered start positions of a scatter count, so an item always looks the same. */
      scatterSeed?: number;
    })
  | (ActivityBase & {
      type: "number_line_jump";
      variant?: VariantOf<"number_line_jump">;
      start: number;
      target: number;
      /** The jump: always `target - start` (the Godot parity test pins it). */
      step?: number;
      /** The value between two drawn ticks (decades: 10). Absent = 1, one tick per whole number. */
      interval?: 1 | 5 | 10 | 100;
    })
  | (ActivityBase & {
      type: "make_ten";
      variant?: VariantOf<"make_ten">;
      addend: number;
      /** The whole the parts make. Absent = 10 (make ten); `addend` is always below it. */
      whole?: number;
    })
  | (ActivityBase & {
      type: "base_ten_compose";
      variant?: VariantOf<"base_ten_compose">;
      value: number;
      /** The pieces in the tray. Absent = the standard tray (9 rods and 10 units). */
      supply?: { rods: number; units: number };
    })
  | (ActivityBase & {
      type: "balance_equation";
      variant?: VariantOf<"balance_equation">;
      left: Expr;
      right: Expr;
      missing: "left" | "right";
      /**
       * Which operand of the `missing` side's expression is the unknown ("3 + 5 = 5 + ?" is missing
       * "right", unknown "right"). Absent = the whole missing side is the unknown.
       */
      unknown?: "left" | "right";
    })
  | (ActivityBase & { type: "compare_quantity"; variant?: VariantOf<"compare_quantity">; a: number; b: number })
  | (ActivityBase & { type: "fact_recall"; variant?: VariantOf<"fact_recall">; fact: [number, Op, number] });

export type ActivityType = Activity["type"];

/** One member of the union, narrowed by type: what a per-family module (hints, story, diagnosis) takes. */
export type ActivityOf<T extends ActivityType> = Extract<Activity, { type: T }>;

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
  /**
   * Set on an attempt the guide demonstrated first (the worked hint shown before the child tried, on
   * the first item of a new kind). The demonstration gave the answer away, so the engine's evidence
   * (BKT, Elo difficulty, solved sets) must skip the row; it still counts as the kind having been seen.
   */
  guided?: true;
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

