import { describe, it, expect } from "vitest";
import { CONTENT, validateContent } from "./index";

describe("content registry", () => {
  it("is non-empty", () => {
    expect(CONTENT.length).toBeGreaterThan(0);
  });

  it("passes schema + uniqueness validation", () => {
    expect(() => validateContent(CONTENT)).not.toThrow();
  });

  it("validateContent throws on a duplicate id", () => {
    const dup = [CONTENT[0], CONTENT[0]];
    expect(() => validateContent(dup)).toThrow(/Duplicate/);
  });

  it("validateContent throws on a schema-invalid item", () => {
    const bad = [{ id: "x", type: "make_ten", addend: 999, skills: ["s"], cpa: "concrete", promptAudio: "a" }] as never;
    expect(() => validateContent(bad)).toThrow();
  });

  it("validateContent throws on an unbalanced balance_equation", () => {
    const bad = [
      {
        id: "balance:bad",
        type: "balance_equation",
        left: { left: 3, op: "+", right: 4 },
        right: 99,
        missing: "right",
        skills: ["equality.relation"],
        cpa: "pictorial",
        promptAudio: "balance.bad",
      },
    ] as never;
    expect(() => validateContent(bad)).toThrow(/balance/i);
  });

  it("validateContent accepts a balanced balance_equation", () => {
    const good = [
      {
        id: "balance:ok",
        type: "balance_equation",
        left: { left: 3, op: "+", right: 4 },
        right: 7,
        missing: "right",
        skills: ["equality.relation"],
        cpa: "pictorial",
        promptAudio: "balance.ok",
      },
    ] as never;
    expect(() => validateContent(good)).not.toThrow();
  });
});
