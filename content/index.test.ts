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
});
