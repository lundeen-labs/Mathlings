/**
 * Every kind's metadata and producible tags in one place, gathered from the family modules that own
 * them: each family's catalogue entries live in `generators/<family>.ts` (`<FAMILY>_KIND_META`) and
 * the tags its diagnoser can emit per kind in `player/diagnosers/<family>.ts` (`PRODUCIBLE_<FAMILY>`).
 * Both tables are typed `Record<KindKey, …>`, so a kind declared in `core/kind.ts` without an entry
 * here is a compile error.
 */

import type { Activity } from "../core/types";
import { kindKey, type KindKey } from "../core/kind";
import { TEN_FRAME_KIND_META } from "./generators/tenFrame";
import { NUMBER_LINE_KIND_META } from "./generators/numberLine";
import { MAKE_TEN_KIND_META } from "./generators/makeTen";
import { BASE_TEN_KIND_META } from "./generators/baseTen";
import { BALANCE_KIND_META } from "./generators/balance";
import { COMPARE_KIND_META } from "./generators/compare";
import { FACT_KIND_META } from "./generators/fact";
import { PRODUCIBLE_TEN_FRAME } from "../player/diagnosers/tenFrame";
import { PRODUCIBLE_NUMBER_LINE } from "../player/diagnosers/numberLine";
import { PRODUCIBLE_MAKE_TEN } from "../player/diagnosers/makeTen";
import { PRODUCIBLE_BASE_TEN } from "../player/diagnosers/baseTen";
import { PRODUCIBLE_BALANCE } from "../player/diagnosers/balance";
import { PRODUCIBLE_COMPARE } from "../player/diagnosers/compare";
import { PRODUCIBLE_FACT } from "../player/diagnosers/fact";

/** What the content knows about a kind. */
export interface KindMeta {
  /** The kind's name in the catalogue (`docs/curriculum/architecture.md` §4). */
  name: string;
  /** Its row in the catalogue; absent for a shipped kind the catalogue does not list. */
  row?: number;
  /**
   * Declared but not built yet: the kind has no items (`validateContent` rejects one) and the
   * curriculum invariants skip it. The family package clears the flag when the kind ships.
   */
  pending?: true;
}

export const KIND_META: Record<KindKey, KindMeta> = {
  ...TEN_FRAME_KIND_META,
  ...NUMBER_LINE_KIND_META,
  ...MAKE_TEN_KIND_META,
  ...BASE_TEN_KIND_META,
  ...BALANCE_KIND_META,
  ...COMPARE_KIND_META,
  ...FACT_KIND_META,
};

/**
 * Every tag the diagnosers can emit, per kind. Drives the content invariant that each item declares
 * its kind's list, and the closure check that `CORRECTIONS` maps every producible tag.
 */
export const PRODUCIBLE_TAGS: Record<KindKey, readonly string[]> = {
  ...PRODUCIBLE_TEN_FRAME,
  ...PRODUCIBLE_NUMBER_LINE,
  ...PRODUCIBLE_MAKE_TEN,
  ...PRODUCIBLE_BASE_TEN,
  ...PRODUCIBLE_BALANCE,
  ...PRODUCIBLE_COMPARE,
  ...PRODUCIBLE_FACT,
};

/** Every tag the diagnosers can emit for this item's kind. */
export function producibleTags(activity: Activity): readonly string[] {
  return PRODUCIBLE_TAGS[kindKey(activity)];
}
