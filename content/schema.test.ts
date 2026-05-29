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

  it("inferred schema type and the hand-written Activity union are mutually assignable", () => {
    const fromSchema: Activity = {} as ActivityParsed;
    const toSchema: ActivityParsed = {} as Activity;
    void fromSchema;
    void toSchema;
    expect(true).toBe(true);
  });
});
