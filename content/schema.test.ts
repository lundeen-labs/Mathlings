import { describe, it, expect } from "vitest";
import { parseActivity, safeParseActivity, type ActivityParsed } from "./schema";
import type { Activity } from "../core/types";

const validMakeTen = {
  id: "make_ten:7",
  type: "make_ten",
  addend: 7,
  skills: ["fluency.make_ten"],
  cpa: "concrete",
  promptAudio: "make_ten.7",
};

describe("activitySchema", () => {
  it("accepts a valid make_ten activity", () => {
    expect(() => parseActivity(validMakeTen)).not.toThrow();
  });

  it("rejects an unknown activity type", () => {
    const res = safeParseActivity({ ...validMakeTen, type: "nope" });
    expect(res.success).toBe(false);
  });

  it("rejects a make_ten with addend out of range", () => {
    const res = safeParseActivity({ ...validMakeTen, addend: 99 });
    expect(res.success).toBe(false);
  });

  it("rejects an activity with no skills", () => {
    const res = safeParseActivity({ ...validMakeTen, skills: [] });
    expect(res.success).toBe(false);
  });

  it("rejects an activity with an unknown/misspelled key (strict)", () => {
    expect(() => parseActivity({ ...validMakeTen, addnd: 3 })).toThrow();
  });

  it("accepts a balance_equation with a nested expression", () => {
    const res = safeParseActivity({
      id: "balance:3+4",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
      skills: ["equality.relation"],
      cpa: "pictorial",
      promptAudio: "balance.3.4",
    });
    expect(res.success).toBe(true);
  });

  it("accepts the kind word and the optional payload fields of each type", () => {
    const b = { skills: ["s"], cpa: "concrete", promptAudio: "a" };
    const ok = [
      { ...b, id: "1", type: "ten_frame_build", variant: "fill_to", target: 7, frames: 1, prefill: 6 },
      { ...b, id: "2", type: "ten_frame_build", variant: "scatter", target: 7, frames: 1, scatterSeed: 2 },
      { ...b, id: "3", type: "number_line_jump", variant: "decades", start: 10, target: 40, step: 30, interval: 10 },
      { ...b, id: "4", type: "make_ten", variant: "hidden", addend: 3, whole: 8 },
      { ...b, id: "5", type: "base_ten_compose", variant: "bundle", value: 23, supply: { rods: 0, units: 30 } },
      { ...b, id: "6", type: "balance_equation", variant: "turnaround", left: { left: 3, op: "+", right: 5 }, right: { left: 5, op: "+", right: 3 }, missing: "right", unknown: "right" },
      { ...b, id: "7", type: "compare_quantity", variant: "numerals", a: 3, b: 8 },
      { ...b, id: "8", type: "fact_recall", variant: "within_5", fact: [2, "+", 3] },
    ];
    for (const item of ok) expect(safeParseActivity(item).success, item.id).toBe(true);
  });

  it("rejects a variant word of another type, and payload values outside their ranges", () => {
    const b = { skills: ["s"], cpa: "concrete", promptAudio: "a" };
    const bad = [
      { ...b, id: "1", type: "ten_frame_build", variant: "spill", target: 7, frames: 1 },
      { ...b, id: "2", type: "number_line_jump", start: 0, target: 6, interval: 3 },
      { ...b, id: "3", type: "make_ten", addend: 3, whole: 11 },
      { ...b, id: "4", type: "base_ten_compose", value: 23, supply: { rods: 0, units: 30, flats: 1 } },
      { ...b, id: "5", type: "balance_equation", left: 3, right: 3, missing: "left", unknown: "middle" },
      { ...b, id: "6", type: "ten_frame_build", target: 7, frames: 1, prefill: -1 },
    ];
    for (const item of bad) expect(safeParseActivity(item).success, item.id).toBe(false);
  });

  it("inferred schema type and the hand-written Activity union are mutually assignable", () => {
    const fromSchema: Activity = {} as ActivityParsed;
    const toSchema: ActivityParsed = {} as Activity;
    void fromSchema;
    void toSchema;
    expect(true).toBe(true);
  });
});
