import { z } from "zod";
import type { Activity } from "../core/types";

const cpa = z.enum(["concrete", "pictorial", "abstract"]);
const op = z.enum(["+", "-"]);

const base = {
  id: z.string().min(1),
  skills: z.array(z.string().min(1)).min(1),
  cpa,
  promptAudio: z.string().min(1),
  misconceptionTags: z.array(z.string()).optional(),
  variant: z.string().regex(/^[a-z][a-z0-9_]*$/).optional(), // the kind within its type: lower-case words joined by "_"
};

const exprSchema = z.union([
  z.number().int(),
  z.object({ left: z.number().int(), op, right: z.number().int() }).strict(),
]);

export const activitySchema = z.discriminatedUnion("type", [
  // A ten-frame item: target 0-20 on one or two frames; `start` pieces (0-20) may already sit on it.
  z.object({ ...base, type: z.literal("ten_frame_build"), target: z.number().int().min(0).max(20), frames: z.union([z.literal(1), z.literal(2)]), layout: z.enum(["chain", "scatter"]).optional(), start: z.number().int().min(0).max(20).optional(), startLocked: z.boolean().optional() }).strict(),
  // A number-line item: `tick` (gap between stops) is 1 or more, `max` (last stop) 1 or more.
  z.object({ ...base, type: z.literal("number_line_jump"), start: z.number().int(), target: z.number().int(), step: z.number().int().optional(), tick: z.number().int().min(1).optional(), max: z.number().int().min(1).optional() }).strict(),
  // A two-parts item: the known part 1-9 of a whole 2-10 (10 when absent), optionally under a leaf.
  z.object({ ...base, type: z.literal("make_ten"), addend: z.number().int().min(1).max(9), whole: z.number().int().min(2).max(10).optional(), cover: z.boolean().optional() }).strict(),
  // A base-ten item: the value 0-100, optionally started from loose single pieces.
  z.object({ ...base, type: z.literal("base_ten_compose"), value: z.number().int().min(0).max(100), loose: z.boolean().optional() }).strict(),
  // A seesaw item: two sides, which one is missing, and optionally which number inside it.
  z.object({ ...base, type: z.literal("balance_equation"), left: exprSchema, right: exprSchema, missing: z.enum(["left", "right"]), term: z.enum(["left", "right"]).optional() }).strict(),
  z.object({ ...base, type: z.literal("compare_quantity"), a: z.number().int(), b: z.number().int() }).strict(), // two amounts to compare
  // A fact item: `a op b`, with `blank` naming the number the child supplies (2, the result, when absent).
  z.object({ ...base, type: z.literal("fact_recall"), fact: z.tuple([z.number().int(), op, z.number().int()]), blank: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional() }).strict(),
]);

/**
 * Invariant 4 (docs/curriculum/architecture.md §5.1): nothing in the content may carry a clock.
 * Every variant is `.strict()`, so an unknown key already fails; these names are refused by name
 * so a later schema change cannot let a timer in by adding the field on purpose.
 */
export const FORBIDDEN_TIMER_KEYS: readonly string[] = ["timeLimit", "countdown", "expires", "timeout", "deadline"]; // keys that would make an item timed

/** Throw if an item (or anything nested in it) carries a timer key from {@link FORBIDDEN_TIMER_KEYS}. */
export function assertNoTimer(input: unknown, id: string): void {
  if (input === null || typeof input !== "object") return; // only objects and arrays can hold keys
  for (const [key, value] of Object.entries(input)) { // walk every key of this level
    if (FORBIDDEN_TIMER_KEYS.includes(key)) throw new Error(`Item ${id} carries a timer field "${key}": no item may be timed`); // refuse the clock
    assertNoTimer(value, id); // and look inside nested values (a side of an equation, a tuple)
  }
}

export type ActivityParsed = z.infer<typeof activitySchema>;

// Compile-time guarantee that the schema and the hand-written type agree.
const _typeCheck: Activity = {} as ActivityParsed;
void _typeCheck;

export function parseActivity(input: unknown): ActivityParsed {
  return activitySchema.parse(input);
}

export function safeParseActivity(input: unknown) {
  return activitySchema.safeParse(input);
}
