export type SkillId = string;
export type Op = "+" | "-";
export type AudioRef = string;
export type CpaLevel = "concrete" | "pictorial" | "abstract";

export type Expr = number | { left: number; op: Op; right: number };

export interface ActivityBase {
  id: string;
  skills: SkillId[];
  cpa: CpaLevel;
  promptAudio: AudioRef;
  misconceptionTags?: string[];
}

export type Activity =
  | (ActivityBase & { type: "ten_frame_build"; target: number; frames: 1 | 2 })
  | (ActivityBase & { type: "number_line_jump"; start: number; target: number; step?: number })
  | (ActivityBase & { type: "make_ten"; addend: number })
  | (ActivityBase & { type: "base_ten_compose"; value: number })
  | (ActivityBase & { type: "balance_equation"; left: Expr; right: Expr; missing: "left" | "right" })
  | (ActivityBase & { type: "compare_quantity"; a: number; b: number })
  | (ActivityBase & { type: "fact_recall"; fact: [number, Op, number] });

export type ActivityType = Activity["type"];
