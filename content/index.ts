import type { Activity, HintStep } from "../core/types";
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
import { kindKey } from "../core/kind";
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
 * The payload rules that relate two fields of one item, which a zod discriminated-union member cannot
 * express (a `.refine` makes it a ZodEffects, which zod v3 rejects there). Throws on the first broken rule.
 */
export function checkKind(item: Activity): void {
  switch (item.type) {
    case "ten_frame_build":
      // Barrel of Monkeys: the chain layout and the chain kind always go together.
      if ((item.variant === "chain") !== (item.layout === "chain")) {
        throw new Error(`${item.id}: layout "chain" and variant "chain" must be set together`);
      }
      return;
    case "make_ten": {
      const whole = item.whole ?? 10;
      if (item.addend >= whole) throw new Error(`${item.id}: addend ${item.addend} must be below the whole ${whole}`);
      return;
    }
    case "balance_equation":
      // An unknown operand needs an expression on the missing side to be an operand of.
      if (item.unknown !== undefined && typeof item[item.missing] === "number") {
        throw new Error(`${item.id}: unknown "${item.unknown}" needs an expression on the missing side "${item.missing}"`);
      }
      return;
    case "number_line_jump":
    case "base_ten_compose":
    case "compare_quantity":
    case "fact_recall":
      return;
    default: {
      const _exhaustive: never = item;
      return _exhaustive;
    }
  }
}

export function validateContent(items: Activity[]): void {
  const ids = new Set<string>();
  for (const item of items) {
    activitySchema.parse(item);
    const kind = kindKey(item);
    if (KIND_META[kind].pending) {
      throw new Error(`${item.id} is a ${kind} item, but that kind is still pending: clear its pending flag when it ships`);
    }
    checkKind(item);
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
