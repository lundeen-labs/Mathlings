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
      /**
       * Counters already in the frame when the item starts (fill_to: removable; join: locked; separate:
       * the frogs on the log, removable; story: the birds in the nest at the start).
       */
      prefill?: number;
      /** Seeds the scattered start positions of a scatter count, so an item always looks the same. */
      scatterSeed?: number;
      /** Pond Reflection's two addends as written ("3 + 4": [3, 4]), at most one apart; `target` is their sum. */
      addends?: [number, number];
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
      /** Another Way to Build: the tens the child may use, one fewer than the usual build ("34 with only 2 tens"). */
      tens?: number;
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
      /**
       * Which Is Heavier?: what sits on the left pan and on the right one, each a named object of
       * `HEAVIER_OBJECTS` or a closed container of `HEAVIER_CONTAINERS` (`core/objects.ts`). Their masses
       * are `left` and `right`.
       */
      objects?: [string, string];
      /** Which Is Heavier?: the question, which of the two is heavier or which is lighter. */
      ask?: "heavier" | "lighter";
    })
  | (ActivityBase & {
      type: "compare_quantity";
      variant?: VariantOf<"compare_quantity">;
      /** The first count (Jaguar Spots: the target card's spots). */
      a: number;
      /** The second count (Jaguar Spots: the biggest count among the option cards). */
      b: number;
      /** Jaguar Spots: how the target card shows its spots. */
      targetForm?: SpotForm;
      /** Jaguar Spots: seeds the target card's arrangement, so an item always looks the same. */
      scatterSeed?: number;
      /** Jaguar Spots: the four option cards, in the order shown, each with its count, form and arrangement seed. */
      options?: SpotOption[];
    })
  | (ActivityBase & { type: "fact_recall"; variant?: VariantOf<"fact_recall">; fact: [number, Op, number] });

/**
 * How a Jaguar Spots card shows its spots: a die face (6 or fewer), a ten-frame, fingers, one row, or
 * loose spots in small clusters.
 */
export type SpotForm = "dice" | "frame" | "fingers" | "row" | "scatter";

/** One Jaguar Spots option card: how many spots, in which form, and the seed of its arrangement. */
export interface SpotOption {
  count: number;
  form: SpotForm;
  seed: number;
}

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
  /**
   * How the first try was answered, as a strategy tag (`player/strategy.ts`: Count On From the Bigger's
   * `count_on.from-bigger` and so on), so a reload judges the evidence as the live session did
   * (`mastery/evidence.ts` `countsAs`). A tag naming a choice the child made on the board, never a
   * recording: still no PII. Absent for every kind that names no strategy.
   */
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

