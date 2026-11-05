import { describe, it, expect } from "vitest";
import { BKT_DEFAULTS } from "../core/constants";
import type { SkillNode } from "./dag";
import { SKILL_DAG } from "./dag";
import { isReady, READY_THRESHOLD, readiness } from "./readiness";

/** A small graph of its own, so the arithmetic does not depend on the engine's edges. */
const node = (id: string, prerequisites: string[]): SkillNode => ({
  id,
  label: id,
  prerequisites,
  domain: "CC",
  grade: "K",
  standards: ["K.CC.1"],
  topic: id,
});
const DAG: Record<string, SkillNode> = {
  root: node("root", []),
  one: node("one", ["root"]),
  two: node("two", ["root", "one"]),
};

describe("readiness", () => {
  it("is the product of the prerequisites' P(known), 1 for a root", () => {
    expect(readiness("root", {}, DAG)).toBe(1);
    expect(readiness("one", { root: { pKnown: 0.8 } }, DAG)).toBeCloseTo(0.8, 10);
    expect(readiness("two", { root: { pKnown: 0.95 }, one: { pKnown: 0.95 } }, DAG)).toBeCloseTo(0.9025, 10);
  });

  it("counts a prerequisite the learner has never met at the BKT prior", () => {
    expect(readiness("one", {}, DAG)).toBe(BKT_DEFAULTS.pInit);
    expect(readiness("two", { root: { pKnown: 1 } }, DAG)).toBe(BKT_DEFAULTS.pInit);
    expect(readiness("two", {}, DAG)).toBeCloseTo(BKT_DEFAULTS.pInit ** 2, 10);
  });

  it("treats a skill the graph does not know as ready, never as blocked", () => {
    expect(readiness("not.a.skill", {}, DAG)).toBe(1);
  });

  it("is ready from the threshold up, inclusive", () => {
    expect(READY_THRESHOLD).toBe(0.6);
    expect(isReady("one", { root: { pKnown: 0.6 } }, DAG)).toBe(true);
    expect(isReady("one", { root: { pKnown: 0.5999 } }, DAG)).toBe(false);
    expect(isReady("root", {}, DAG)).toBe(true);
  });

  it("reads the engine's graph by default: a fresh learner is ready only for the roots", () => {
    const ready = Object.keys(SKILL_DAG).filter((s) => isReady(s, {}));
    expect(ready.sort()).toEqual(["measurement.attributes", "number_sense.count", "number_sense.subitize"]);
    // Two prerequisites at the placement seed (0.6 each) are not enough: 0.36.
    expect(readiness("fluency.make_ten", { "number_sense.cardinality": { pKnown: 0.6 }, "operations.number_bonds_10": { pKnown: 0.6 } })).toBeCloseTo(0.36, 10);
  });
});
