import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_BALANCE } from "../../player/diagnosers/balance";

/** The balance family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const BALANCE_KIND_META: Record<KindKeyOf<"balance_equation">, KindMeta> = {
  "balance_equation:default": { name: "Make It Balance", row: 41 },
  "balance_equation:turnaround": { name: "Swap Sides", row: 42, pending: true },
  "balance_equation:any_slot": { name: "Mystery Stone", row: 44, pending: true },
};

const BALANCE_TAGS = PRODUCIBLE_BALANCE["balance_equation:default"];

export function balanceEquationItems(): Activity[] {
  const items: Activity[] = [];
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      // Missing right hand (e.g. 2 + 3 = ?)
      items.push({
        id: `balance:${a}+${b}:r`,
        type: "balance_equation",
        left: { left: a, op: "+", right: b },
        right: a + b,
        missing: "right",
        skills: ["equality.relation"],
        cpa: a + b <= 5 ? "concrete" : "pictorial",
        promptAudio: `balance.${a}.${b}.r`,
        misconceptionTags: [...BALANCE_TAGS],
      });
      // Missing left hand (e.g. ? + 3 = 5)
      items.push({
        id: `balance:${a}+${b}:l`,
        type: "balance_equation",
        left: { left: a, op: "+", right: b },
        right: a + b,
        missing: "left",
        skills: ["equality.relation"],
        cpa: a + b <= 5 ? "concrete" : "pictorial",
        promptAudio: `balance.${a}.${b}.l`,
        misconceptionTags: [...BALANCE_TAGS],
      });
    }
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged. Empty until the first of them ships.
 */
export function balanceVariants(): Activity[] {
  return [];
}
