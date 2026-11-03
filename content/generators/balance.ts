import type { Activity } from "../../core/types";
import { PRODUCIBLE_TAGS } from "../../player/diagnose";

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
        misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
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
        misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
      });
    }
  }
  return items;
}
