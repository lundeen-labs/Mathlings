import type { Activity, ActivityOf, Expr, HintStep, SkillId } from "../core/types";
import { HEAVIER_CONTAINERS, HEAVIER_MASS_MAX, HEAVIER_MASS_MIN, HEAVIER_OBJECTS } from "../core/objects";
import { lineMax } from "../manipulatives/numberLineLayout"; // the drawn line's end (imports only core types: no cycle)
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
 * Nest Story's nest (contract `wave-1b.md` E12): five spaces when the story starts and ends within 5,
 * else ten. The nest never starts full, and an add-to story's result is always below its spaces, so
 * "fill the nest" is never the answer; the branch holds the spaces left (`nestSpaces − prefill` birds).
 */
export function nestSpaces(item: ActivityOf<"ten_frame_build">): 5 | 10 {
  return (item.prefill ?? 0) <= 4 && item.target <= 4 ? 5 : 10;
}

/** Hop Off the Log (#31): 2 to 10 frogs on the log, some hop off, at least one is left. */
function checkSeparate(item: ActivityOf<"ten_frame_build">): void {
  const frogs = item.prefill ?? 0;
  if (!(frogs >= 2 && frogs <= 10 && item.target >= 1 && item.target < frogs && item.frames === 1)) {
    throw new Error(`${item.id}: Hop Off the Log needs 2 to 10 frogs on one log and 1 or more left (1 <= target < prefill <= 10)`);
  }
}

/**
 * Nest Story (#50): an add-to or take-from story within 10, the result unknown, on a nest that never fills.
 * The nest never starts full by its bounds alone (1 to 9 birds; the five-space nest only for a start of
 * 4 or fewer), so the one nest rule left to check is an add-to story's result.
 */
function checkNestStory(item: ActivityOf<"ten_frame_build">): void {
  const start = item.prefill ?? 0;
  if (!(start >= 1 && start <= 9 && item.target >= 1 && item.target <= 10 && start !== item.target && item.frames === 1)) {
    throw new Error(`${item.id}: Nest Story starts with 1 to 9 birds and ends with 1 to 10 others, in one nest`);
  }
  const spaces = nestSpaces(item);
  if (item.target > start && item.target >= spaces) {
    throw new Error(`${item.id}: an add-to Nest Story ends below its nest's ${spaces} spaces, so "fill the nest" is never the answer`);
  }
}

/** Pond Reflection (#36): a double or a near double, `target` the sum, one frame up to ten and two past it. */
function checkDouble(item: ActivityOf<"ten_frame_build">): void {
  const [first, second] = item.addends ?? [0, 0];
  if (!(first >= 1 && second >= 1 && Math.abs(first - second) <= 1)) {
    throw new Error(`${item.id}: Pond Reflection's addends are a double or a near double (each 1 or more, at most one apart)`);
  }
  if (first + second !== item.target) throw new Error(`${item.id}: Pond Reflection's target is its addends' sum (${first + second})`);
  if (item.frames !== (item.target > 10 ? 2 : 1)) throw new Error(`${item.id}: a double of ${item.target} has ${item.target > 10 ? 2 : 1} frame(s)`);
}

/**
 * Count On From the Bigger (#38): "start + step" as written, the smaller addend 1 to 3 and the bigger 4
 * to 17, on a line of ones that runs to 20, so the sum (19 at most) is never the line's last tick.
 */
function checkCountOn(item: ActivityOf<"number_line_jump">): void {
  const step = item.step;
  if (step === undefined || step !== item.target - item.start) {
    throw new Error(`${item.id}: Count On From the Bigger's step is its second addend, target - start`);
  }
  const smaller = Math.min(item.start, step);
  const bigger = Math.max(item.start, step);
  if (!(smaller >= 1 && smaller <= 3 && bigger >= 4 && bigger <= 17 && item.target <= 19)) {
    throw new Error(`${item.id}: Count On From the Bigger adds 1 to 3 and 4 to 17, to a sum of 19 at most`);
  }
  if (lineMax(item) !== 20) throw new Error(`${item.id}: Count On From the Bigger's line runs 0 to 20 (lineMax), so the sum is never its last tick`);
}

/** Another Way to Build (#53): 20 to 99 with exactly one ten broken into ones, from a tray that holds the usual build too. */
function checkAnotherWay(item: ActivityOf<"base_ten_compose">): void {
  const usualTens = Math.floor(item.value / 10);
  if (!(item.value >= 20 && item.value <= 99)) throw new Error(`${item.id}: Another Way to Build makes 20 to 99`);
  const tens = item.tens;
  if (tens !== usualTens - 1) throw new Error(`${item.id}: Another Way to Build breaks exactly one ten (tens ${usualTens - 1})`);
  const ones = item.value - 10 * tens;
  if (item.supply === undefined || item.supply.rods < usualTens || item.supply.units < ones) {
    throw new Error(`${item.id}: Another Way to Build's tray holds ${usualTens} tens (the usual build) and ${ones} ones`);
  }
}

/** Every number a side of a balance shows: a number, or an expression's two operands and its value. */
function sideNumbers(side: Expr): number[] {
  if (typeof side === "number") return [side];
  return [side.left, side.right, side.op === "+" ? side.left + side.right : side.left - side.right];
}

/** Fair Seesaw? (#43): a written sentence to judge, both sides shown, every number in it 0 to 10. */
function checkTrueFalse(item: ActivityOf<"balance_equation">): void {
  if (item.missing !== "right" || item.unknown !== undefined) throw new Error(`${item.id}: Fair Seesaw? shows both sides: missing "right", no unknown`);
  if (![...sideNumbers(item.left), ...sideNumbers(item.right)].every((n) => n >= 0 && n <= 10)) {
    throw new Error(`${item.id}: every number on Fair Seesaw? is 0 to 10`);
  }
}

/** Which Is Heavier? (#67): two named objects or two closed containers, each a whole mass 1 to 4 (`core/objects.ts`). */
function checkHeavier(item: ActivityOf<"balance_equation">): void {
  if (item.missing !== "right" || item.unknown !== undefined) throw new Error(`${item.id}: Which Is Heavier? has missing "right" and no unknown`);
  const masses = [item.left, item.right];
  if (!masses.every((m) => typeof m === "number" && Number.isInteger(m) && m >= HEAVIER_MASS_MIN && m <= HEAVIER_MASS_MAX)) {
    throw new Error(`${item.id}: Which Is Heavier?'s left and right are whole masses ${HEAVIER_MASS_MIN} to ${HEAVIER_MASS_MAX}`);
  }
  const [leftThing, rightThing] = item.objects ?? ["", ""];
  const named = (thing: string) => Object.hasOwn(HEAVIER_OBJECTS, thing);
  const container = (thing: string) => HEAVIER_CONTAINERS.includes(thing);
  for (const thing of [leftThing, rightThing]) {
    if (!named(thing) && !container(thing)) throw new Error(`${item.id}: "${thing}" is neither a named object nor a container (core/objects.ts)`);
  }
  if (named(leftThing) !== named(rightThing)) throw new Error(`${item.id}: Which Is Heavier? compares two named objects or two containers, never one of each`);
  for (const [thing, mass] of [[leftThing, item.left], [rightThing, item.right]] as const) {
    if (named(thing) && HEAVIER_OBJECTS[thing] !== mass) throw new Error(`${item.id}: a ${thing} always weighs ${HEAVIER_OBJECTS[thing]}`);
  }
}

/**
 * Jaguar Spots (#6, contract `wave-1b.md` E10): Sage's card shows 2 to 8 spots; four option cards, exactly
 * one with as many, every other within two (two at least within one), and one of them in the target's
 * own form (the same-look bait). A right card in the target's form shows another arrangement, so a dice
 * target (one arrangement) never has a dice right card; a die face shows 6 or fewer. `b` is the biggest
 * option's count, so the item's range band holds every card.
 */
function checkSpots(item: ActivityOf<"compare_quantity">): void {
  const options = item.options ?? [];
  if (!(item.a >= 2 && item.a <= 8)) throw new Error(`${item.id}: Jaguar Spots' card shows 2 to 8 spots`);
  if (options.length !== 4) throw new Error(`${item.id}: Jaguar Spots has exactly 4 option cards`);
  const right = options.filter((o) => o.count === item.a);
  if (right.length !== 1) throw new Error(`${item.id}: exactly one option card has ${item.a} spots`);
  if (!options.every((o) => o.count >= 1 && Math.abs(o.count - item.a) <= 2)) throw new Error(`${item.id}: every option card is within two of ${item.a}, and shows 1 or more`);
  if (options.filter((o) => Math.abs(o.count - item.a) === 1).length < 2) throw new Error(`${item.id}: at least two option cards are one away from ${item.a}`);
  if (!options.some((o) => o.count !== item.a && o.form === item.targetForm)) throw new Error(`${item.id}: one wrong card is in the target's form (${item.targetForm})`);
  const [answer] = right;
  if (answer.form === item.targetForm && (answer.form === "dice" || answer.seed === item.scatterSeed)) {
    throw new Error(`${item.id}: a right card in the target's form shows another arrangement (another seed, never a die face)`);
  }
  if ((item.targetForm === "dice" && item.a > 6) || options.some((o) => o.form === "dice" && o.count > 6)) {
    throw new Error(`${item.id}: a die face shows 6 or fewer`);
  }
  const biggest = Math.max(...options.map((o) => o.count));
  if (item.b !== biggest) throw new Error(`${item.id}: Jaguar Spots' b is its biggest option card's count (${biggest})`);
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
      onlyOn(item, "prefill", item.prefill !== undefined, ["fill_to", "join", "separate", "story"]);
      onlyOn(item, "scatterSeed", item.scatterSeed !== undefined, ["scatter"]);
      onlyOn(item, "addends", item.addends !== undefined, ["double"]);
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
      if (item.variant === "separate") checkSeparate(item);
      if (item.variant === "story") checkNestStory(item);
      if (item.variant === "double") checkDouble(item);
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
      onlyOn(item, "objects", item.objects !== undefined, ["heavier"]);
      onlyOn(item, "ask", item.ask !== undefined, ["heavier"]);
      if (item.variant === "true_false") checkTrueFalse(item);
      if (item.variant === "heavier") checkHeavier(item);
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
      if (item.variant === "count_on") checkCountOn(item);
      return;
    }
    case "base_ten_compose":
      onlyOn(item, "supply", item.supply !== undefined, ["bundle", "another_way"]);
      onlyOn(item, "tens", item.tens !== undefined, ["another_way"]);
      if (item.variant === "bundle" && item.supply && (item.supply.rods !== 0 || item.supply.units < item.value)) {
        throw new Error(`${item.id}: Bamboo Bundler's tray holds only loose ones, at least ${item.value} of them`);
      }
      if (item.variant === "another_way") checkAnotherWay(item);
      return;
    case "fact_recall":
      if (item.variant === "within_5") {
        const [a, op, b] = item.fact;
        const result = op === "+" ? a + b : a - b;
        if (![a, b, result].every((n) => n >= 0 && n <= 5)) throw new Error(`${item.id}: Five-Finger Facts stay within 5`);
      }
      return;
    case "compare_quantity":
      onlyOn(item, "targetForm", item.targetForm !== undefined, ["spots"]);
      onlyOn(item, "scatterSeed", item.scatterSeed !== undefined, ["spots"]);
      onlyOn(item, "options", item.options !== undefined, ["spots"]);
      if (item.variant === "spots") checkSpots(item);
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

/**
 * A balance item's two sides balance: the unknown slot is encoded in the content as its intended value,
 * so both sides evaluate. Fair Seesaw? asks whether its sides balance and Which Is Heavier? weighs two
 * things, so either may not (contract `wave-1b.md` §3.1 F3). Throws on an unbalanced item of any other kind.
 */
export function checkSidesBalance(item: Activity): void {
  if (item.type !== "balance_equation" || item.variant === "true_false" || item.variant === "heavier") return;
  const lhs = slotValue(item, "left");
  const rhs = slotValue(item, "right");
  if (lhs !== rhs) throw new Error(`Unbalanced balance_equation ${item.id}: left=${lhs} != right=${rhs}`);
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
    checkSidesBalance(item);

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
