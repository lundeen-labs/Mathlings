import type { Activity, HintStep, SkillId } from "../core/types";
import { slotValue } from "../player/kernel";
import { activitySchema } from "./schema";
import {
  tenFrameBuildItems,
  makeTenItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  leapFrogItems,
  compareQuantityItems,
  tenFrameVariants,
  makeTenVariants,
  numberLineVariants,
  baseTenVariants,
  balanceVariants,
  compareVariants,
  factVariants,
} from "./generators";
import { kindKey, VARIANTS } from "../core/kind";
import { KIND_META, producibleTags } from "./kinds";
import { CORRECTIONS } from "./misconceptions";
import { hintsFor, type ResolvedHint } from "./hintLibrary";

/** The four hint rungs every item must resolve with non-empty copy (spec §8). */
const HINT_RUNGS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"];

/**
 * Build-failing hint-coverage invariant (spec §18): every rung must carry
 * non-empty `speech` AND `caption` so a pre-reader is never left without a
 * spoken cue or on-screen text. Exported so the guard can be unit-tested against
 * a hand-built (intentionally blank) rung record without a `hintsFor` seam.
 */
export function assertHintCoverage(
  hints: Record<HintStep, ResolvedHint>,
  id: string,
): void {
  for (const rung of HINT_RUNGS) {
    const h = hints[rung];
    if (!h || h.speech.trim() === "" || h.caption.trim() === "") {
      throw new Error(
        `Incomplete hint coverage for ${id}: rung "${rung}" needs non-empty speech and caption`,
      );
    }
  }
}

/**
 * Invariant 4 (no timers): a key that would time a child. Matched against every key of an item, nested
 * ones too, before the schema runs, so the error says what is wrong. It must never match `hour` or
 * `minute`: the Wave 3 clock kinds carry those as the time a clock shows.
 */
export const TIMER_KEY = /^(time_?limit|count_?down|expires?(_?at)?|deadline|timer|timeout)/i;

/** Throws when any key of a value, at any depth, is a timer key. */
function rejectTimerKeys(value: unknown, id: string): void {
  if (value === null || typeof value !== "object") return;
  for (const [key, inner] of Object.entries(value)) {
    if (TIMER_KEY.test(key)) throw new Error(`${id}: "${key}" would time the child; activities have no timers`);
    rejectTimerKeys(inner, id);
  }
}

/** Throws unless `field` is set exactly on the kinds that read it. */
function onlyOn(item: Activity, field: string, has: boolean, kinds: readonly (string | undefined)[]): void {
  const reads = kinds.includes(item.variant);
  if (reads && !has) throw new Error(`${item.id}: a ${item.type}:${item.variant} item needs "${field}"`);
  if (!reads && has) throw new Error(`${item.id}: "${field}" is read only by ${kinds.join(", ")} items`);
}

/**
 * The payload rules of each kind, which a zod discriminated-union member cannot express (a `.refine`
 * makes it a ZodEffects, which zod v3 rejects there). A kind's own fields are required on it and refused
 * on every other kind, so a stray field is a typo, never a silent no-op. Throws on the first broken rule.
 */
export function checkKind(item: Activity): void {
  switch (item.type) {
    case "ten_frame_build":
      // Barrel of Monkeys: the chain layout and the chain kind always go together.
      if ((item.variant === "chain") !== (item.layout === "chain")) {
        throw new Error(`${item.id}: layout "chain" and variant "chain" must be set together`);
      }
      onlyOn(item, "prefill", item.prefill !== undefined, ["fill_to", "join"]);
      onlyOn(item, "scatterSeed", item.scatterSeed !== undefined, ["scatter"]);
      if (Math.max(item.target, item.prefill ?? 0) > item.frames * 10) throw new Error(`${item.id}: ${item.frames} frame(s) cannot hold ${Math.max(item.target, item.prefill ?? 0)}`);
      if (item.variant === "fill_to" && Math.abs(item.target - (item.prefill ?? 0)) !== 1) {
        throw new Error(`${item.id}: One More Banana's target is one more or one less than its prefill`);
      }
      if (item.variant === "join" && !(1 <= (item.prefill ?? 0) && (item.prefill ?? 0) < item.target && item.target <= 10)) {
        throw new Error(`${item.id}: Hop On the Log needs 1 <= prefill < target <= 10`);
      }
      if (item.variant === "scatter" && !(item.target >= 1 && item.target <= 10 && item.frames === 1)) {
        throw new Error(`${item.id}: Firefly Count counts 1 to 10 into one frame`);
      }
      return;
    case "make_ten": {
      const whole = item.whole ?? 10;
      if (item.addend >= whole) throw new Error(`${item.id}: addend ${item.addend} must be below the whole ${whole}`);
      onlyOn(item, "whole", item.whole !== undefined, ["spill", "hidden"]); // the default kind makes ten
      return;
    }
    case "balance_equation": {
      // An unknown operand needs an expression on the missing side to be an operand of.
      if (item.unknown !== undefined && typeof item[item.missing] === "number") {
        throw new Error(`${item.id}: unknown "${item.unknown}" needs an expression on the missing side "${item.missing}"`);
      }
      if (item.unknown !== undefined && item.variant !== "turnaround" && item.variant !== "any_slot") {
        throw new Error(`${item.id}: "unknown" is read only by turnaround and any_slot items`);
      }
      if (item.variant === "turnaround") {
        const { left, right } = item;
        const swapped =
          typeof left !== "number" &&
          typeof right !== "number" &&
          left.op === "+" &&
          right.op === "+" &&
          left.left !== left.right &&
          right.left === left.right &&
          right.right === left.left;
        if (!swapped || item.unknown === undefined) throw new Error(`${item.id}: Swap Sides is a + b = b + a, a and b different, with an operand in the box`);
      }
      return;
    }
    case "number_line_jump": {
      // The jump is always the distance from the start to the target (the Godot parity test pins it).
      if (item.step !== undefined && item.step !== item.target - item.start) {
        throw new Error(`${item.id}: step ${item.step} must be target - start (${item.target - item.start})`);
      }
      const interval = item.interval ?? 1;
      if (item.variant === "decades") {
        if (interval <= 1 || item.start % interval !== 0 || item.target % interval !== 0) {
          throw new Error(`${item.id}: Vine Climb by Tens needs an interval above 1, with the start and target on its ticks`);
        }
      } else if (interval !== 1) {
        throw new Error(`${item.id}: an interval other than 1 is read only by decades items`);
      }
      if ((item.variant === "count_on_from" || item.variant === "decades") && item.target <= item.start) {
        throw new Error(`${item.id}: a ${item.variant} line counts forward`);
      }
      if (item.variant === "count_back" && item.target >= item.start) throw new Error(`${item.id}: a count_back line counts back`);
      return;
    }
    case "base_ten_compose":
      onlyOn(item, "supply", item.supply !== undefined, ["bundle"]);
      if (item.supply && (item.supply.rods !== 0 || item.supply.units < item.value)) {
        throw new Error(`${item.id}: Bamboo Bundler's tray holds only loose ones, at least ${item.value} of them`);
      }
      return;
    case "fact_recall":
      if (item.variant === "within_5") {
        const [a, op, b] = item.fact;
        const result = op === "+" ? a + b : a - b;
        if (![a, b, result].every((n) => n >= 0 && n <= 5)) throw new Error(`${item.id}: Five-Finger Facts stay within 5`);
      }
      return;
    case "compare_quantity":
      return;
    default: {
      const _exhaustive: never = item;
      return _exhaustive;
    }
  }
}

/**
 * The id rule (contract §2.1): an item of a variant kind has the id `${type}:${variant}-<parameters>`, as
 * `ten_frame_build:chain-3` and `number_line_jump:leap-5-11` always had; a default item's id never starts
 * like one, so a new kind's ids can never collide with a saved one. Ids are the persistence key.
 */
export function checkId(item: Activity): void {
  if (item.variant !== undefined) {
    const prefix = `${item.type}:${item.variant}-`;
    if (!item.id.startsWith(prefix)) throw new Error(`${item.id}: a ${item.type}:${item.variant} item's id starts with "${prefix}"`);
    return;
  }
  for (const variant of VARIANTS[item.type] as readonly string[]) {
    if (item.id.startsWith(`${item.type}:${variant}-`)) throw new Error(`${item.id}: a default item's id looks like a ${variant} item's`);
  }
}

export function validateContent(items: Activity[]): void {
  const ids = new Set<string>();
  for (const item of items) {
    rejectTimerKeys(item, item.id); // before the schema, so a timer is named as a timer
    activitySchema.parse(item);
    const kind = kindKey(item);
    if (KIND_META[kind].pending) {
      throw new Error(`${item.id} is a ${kind} item, but that kind is still pending: clear its pending flag when it ships`);
    }
    checkKind(item);
    checkId(item);
    if (ids.has(item.id)) throw new Error(`Duplicate activity id: ${item.id}`);
    ids.add(item.id);
    if (item.type === "balance_equation") {
      // The unknown slot is encoded in the content as its intended value, so both sides evaluate.
      const lhs = slotValue(item, "left");
      const rhs = slotValue(item, "right");
      if (lhs !== rhs) {
        throw new Error(
          `Unbalanced balance_equation ${item.id}: left=${lhs} != right=${rhs}`,
        );
      }
    }

    // ---- Misconception closure (spec §18) ----
    const declared = item.misconceptionTags ?? [];
    // (a) Every declared tag must resolve to a child-facing correction, else a
    //     diagnosed misconception would have nothing to say.
    for (const tag of declared) {
      if (!CORRECTIONS[tag]) {
        throw new Error(
          `Missing CORRECTIONS entry for misconception tag "${tag}" declared by ${item.id}`,
        );
      }
    }
    // (b) Every tag the diagnoser CAN emit for this kind must be declared, so a
    //     diagnoser can never surface a tag the item didn't carry.
    for (const producible of producibleTags(item)) {
      if (!declared.includes(producible)) {
        throw new Error(
          `Item ${item.id} is missing producible misconception tag "${producible}"`,
        );
      }
    }

    // ---- Hint coverage (spec §18) ----
    assertHintCoverage(hintsFor(item), item.id);
  }
}

/**
 * Every generator, in CONTENT order. The legacy families come first in their historical order (CONTENT
 * order is each skill's range ladder, and the Godot story export follows it); each family's Wave 1a
 * kinds come after all of them, through its own `<family>Variants()`, so a family adds a kind by
 * editing only its own generator module.
 */
const GENERATORS: readonly (() => Activity[])[] = [
  tenFrameBuildItems,
  makeTenItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  leapFrogItems,
  compareQuantityItems,
  // Wave 1a
  tenFrameVariants,
  makeTenVariants,
  numberLineVariants,
  baseTenVariants,
  balanceVariants,
  compareVariants,
  factVariants,
];

function assembleContent(): Activity[] {
  const items = GENERATORS.flatMap((generate) => generate());
  validateContent(items); // fail the build/import on any invalid content row
  return items;
}

// Validated at module load — importing this module throws on invalid content.
export const CONTENT: Activity[] = assembleContent();

/**
 * Every skill that at least one item trains (any of an item's skills, not only its home one). A skill
 * outside this set has nothing to play yet, so a place or land asks nothing of the child for it: the
 * story's stamps, the place and land rewards and the World key's playable count all read this
 * (contract §2.3 item 5 applies the same rule to Newton's pick).
 */
export const SKILLS_WITH_ITEMS: ReadonlySet<SkillId> = new Set(CONTENT.flatMap((item) => item.skills));
