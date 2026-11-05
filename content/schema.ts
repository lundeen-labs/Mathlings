import { z } from "zod";
import type { Activity } from "../core/types";
import { VARIANTS } from "../core/kind";

const cpa = z.enum(["concrete", "pictorial", "abstract"]);
const op = z.enum(["+", "-"]);

const base = {
  id: z.string().min(1),
  skills: z.array(z.string().min(1)).min(1),
  cpa,
  promptAudio: z.string().min(1),
  misconceptionTags: z.array(z.string()).optional(),
};

const exprSchema = z.union([
  z.number().int(),
  z.object({ left: z.number().int(), op, right: z.number().int() }).strict(),
]);

const side = z.enum(["left", "right"]);

/** How a Jaguar Spots card shows its spots (`SpotForm` in `core/types.ts`). */
const spotForm = z.enum(["dice", "frame", "fingers", "row", "scatter"]);

// Every member is strict, so an unknown key (a misspelling, or a timer field) stops the content from
// loading. The optional payload fields mirror `core/types.ts`; the rules that relate two fields (an
// addend below its whole, a chain layout with the chain variant) cannot live in a discriminated union
// member in zod v3, so `validateContent` checks them (`checkKind` in `content/index.ts`).
export const activitySchema = z.discriminatedUnion("type", [
  z.object({
    ...base,
    type: z.literal("ten_frame_build"),
    variant: z.enum(VARIANTS.ten_frame_build).optional(),
    target: z.number().int().min(0).max(20),
    frames: z.union([z.literal(1), z.literal(2)]),
    layout: z.literal("chain").optional(),
    prefill: z.number().int().min(0).max(20).optional(),
    scatterSeed: z.number().int().min(0).optional(),
    addends: z.tuple([z.number().int(), z.number().int()]).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("number_line_jump"),
    variant: z.enum(VARIANTS.number_line_jump).optional(),
    start: z.number().int(),
    target: z.number().int(),
    step: z.number().int().optional(),
    interval: z.union([z.literal(1), z.literal(5), z.literal(10), z.literal(100)]).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("make_ten"),
    variant: z.enum(VARIANTS.make_ten).optional(),
    addend: z.number().int().min(1).max(9),
    whole: z.number().int().min(2).max(10).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("base_ten_compose"),
    variant: z.enum(VARIANTS.base_ten_compose).optional(),
    value: z.number().int().min(0).max(100),
    supply: z.object({ rods: z.number().int().min(0).max(10), units: z.number().int().min(0).max(99) }).strict().optional(),
    tens: z.number().int().min(0).max(10).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("balance_equation"),
    variant: z.enum(VARIANTS.balance_equation).optional(),
    left: exprSchema,
    right: exprSchema,
    missing: side,
    unknown: side.optional(),
    objects: z.tuple([z.string().min(1), z.string().min(1)]).optional(),
    ask: z.enum(["heavier", "lighter"]).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("compare_quantity"),
    variant: z.enum(VARIANTS.compare_quantity).optional(),
    a: z.number().int(),
    b: z.number().int(),
    targetForm: spotForm.optional(),
    scatterSeed: z.number().int().min(0).optional(),
    options: z.array(z.object({ count: z.number().int(), form: spotForm, seed: z.number().int().min(0) }).strict()).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("fact_recall"),
    variant: z.enum(VARIANTS.fact_recall).optional(),
    fact: z.tuple([z.number().int(), op, z.number().int()]),
  }).strict(),
]);

export type ActivityParsed = z.infer<typeof activitySchema>;

// Compile-time guarantee that the schema and the hand-written type agree, in both directions: every
// parsed item is an Activity, and every Activity field has a schema entry of the same type.
const _typeCheck: Activity = {} as ActivityParsed;
const _typeCheckBack: ActivityParsed = {} as Activity;
void _typeCheck;
void _typeCheckBack;

export function parseActivity(input: unknown): ActivityParsed {
  return activitySchema.parse(input);
}

export function safeParseActivity(input: unknown) {
  return activitySchema.safeParse(input);
}
