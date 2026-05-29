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

export function numberLineJumpItems(): Activity[] {
  const items: Activity[] = [];
  // Count-on jumps from 0 to the target: the number line is the *pictorial*
  // CPA representation of the root counting skill (ten-frames cover concrete).
  // Tagging the root gives a cold-start learner a second representation to vary on.
  for (let target = 1; target <= 10; target++) {
    items.push({
      id: `number_line_jump:0-${target}`,
      type: "number_line_jump",
      start: 0,
      target,
      step: 1,
      skills: ["number_sense.count"],
      cpa: "pictorial",
      promptAudio: `jump.0.${target}`,
    });
  }
  return items;
}

export function compareQuantityItems(): Activity[] {
  const items: Activity[] = [];
  const seen = new Set<string>();
  // Spread of pairs in 0..10: clear differences (±3), close calls (±1), and
  // equalities (0). Curated rather than the full 121-pair cross product so the
  // pool stays a manageable, varied set for the [0.75,0.85] selector band.
  for (let a = 1; a <= 9; a++) {
    for (const delta of [-3, -1, 0, 1, 3]) {
      const b = a + delta;
      if (b < 0 || b > 10) continue;
      const id = `compare:${a}v${b}`;
      if (seen.has(id)) continue;
      seen.add(id);
      items.push({
        id,
        type: "compare_quantity",
        a,
        b,
        skills: ["number_sense.compare"],
        cpa: "concrete",
        promptAudio: `compare.${a}.${b}`,
      });
    }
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
