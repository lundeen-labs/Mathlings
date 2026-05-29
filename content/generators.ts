import type { Activity } from "../core/types";

export function makeTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let addend = 1; addend <= 9; addend++) {
    items.push({
      id: `make_ten:${addend}`,
      type: "make_ten",
      addend,
      skills: ["fluency.make_ten"],
      cpa: "concrete",
      promptAudio: `make_ten.${addend}`,
    });
  }
  return items;
}

export function tenFrameBuildItems(): Activity[] {
  const items: Activity[] = [];
  for (let target = 1; target <= 20; target++) {
    items.push({
      id: `ten_frame_build:${target}`,
      type: "ten_frame_build",
      target,
      frames: target > 10 ? 2 : 1,
      // Building small quantities is the root counting skill; 6-10 is cardinality;
      // >10 seeds teen place value. The root must carry content or a brand-new
      // learner has nothing unlocked to start on.
      skills: target <= 5 ? ["number_sense.count"] : target <= 10 ? ["number_sense.cardinality"] : ["place_value.teen"],
      cpa: "concrete",
      promptAudio: `build.${target}`,
    });
  }
  return items;
}

export function factRecallItems(): Activity[] {
  const items: Activity[] = [];
  for (let a = 0; a <= 10; a++) {
    for (let b = 0; b <= 10; b++) {
      if (a + b > 20) continue;
      items.push({
        id: `fact:${a}+${b}`,
        type: "fact_recall",
        fact: [a, "+", b],
        skills: ["fluency.add_within_20"],
        cpa: "abstract",
        promptAudio: `fact.${a}.add.${b}`,
      });
    }
  }
  return items;
}

export function baseTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let value = 11; value <= 99; value++) {
    items.push({
      id: `base_ten:${value}`,
      type: "base_ten_compose",
      value,
      skills: ["place_value.two_digit"],
      cpa: "concrete",
      promptAudio: `compose.${value}`,
    });
  }
  return items;
}

export function balanceEquationItems(): Activity[] {
  const items: Activity[] = [];
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      items.push({
        id: `balance:${a}+${b}`,
        type: "balance_equation",
        left: { left: a, op: "+", right: b },
        right: a + b,
        missing: "right",
        skills: ["equality.relation"],
        cpa: "pictorial",
        promptAudio: `balance.${a}.${b}`,
      });
    }
  }
  return items;
}
