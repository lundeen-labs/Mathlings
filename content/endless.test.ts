import { describe, it, expect } from "vitest";
import {
  BALANCE_MAX_KEY,
  ENDLESS_KINDS,
  START_TIER,
  TIER_ROWS,
  endlessId,
  generateEndless,
  isEndlessId,
  parseEndlessId,
  tierCap,
  type Rand,
} from "./endless";
import { validateContent } from "./index";
import { PRODUCIBLE_TAGS } from "../player/diagnose";
import { gradeAnswer, type Answer } from "../player/kernel";
import { hintsFor } from "./hintLibrary";
import { asNumberLine } from "../manipulatives/numberLineLayout";
import { SKILL_DAG } from "../mastery/dag";
import type { Activity } from "../core/types";

/** Small deterministic PRNG (mulberry32) so property sweeps are reproducible. */
function prng(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The answer that the kernel must accept for an item (closed-form key). */
function keyOf(a: Activity): number {
  switch (a.type) {
    case "ten_frame_build":
      return a.target;
    case "make_ten":
      return 10 - a.addend;
    case "number_line_jump":
      return a.target;
    case "base_ten_compose":
      return a.value;
    case "compare_quantity":
      return a.a - a.b;
    case "fact_recall":
      return a.fact[1] === "+" ? a.fact[0] + a.fact[2] : a.fact[0] - a.fact[2];
    case "balance_equation": {
      const side = a[a.missing];
      return typeof side === "number" ? side : side.op === "+" ? side.left + side.right : side.left - side.right;
    }
  }
}

const TIERS = [...Array.from({ length: 14 }, (_, i) => i), 25, 60, 200];
const DRAWS = 40;

describe("endless generator", () => {
  it("produces valid content (schema, balance, misconception closure, hint coverage) for every kind at every tier", () => {
    const rand = prng(1);
    const items: Activity[] = [];
    for (const kind of ENDLESS_KINDS) {
      for (const tier of TIERS) {
        for (let i = 0; i < DRAWS; i += 1) items.push(generateEndless(kind, tier, { rand }));
      }
    }
    // validateContent also rejects duplicate ids; dedupe first (repeats are legal across draws).
    const unique = [...new Map(items.map((a) => [a.id, a])).values()];
    expect(() => validateContent(unique)).not.toThrow();
    expect(unique.length).toBeGreaterThan(400);
  });

  it("stays inside every renderer's physical ceiling", () => {
    const rand = prng(2);
    for (const kind of ENDLESS_KINDS) {
      for (const tier of TIERS) {
        for (let i = 0; i < DRAWS; i += 1) {
          const a = generateEndless(kind, tier, { rand });
          switch (a.type) {
            case "ten_frame_build":
              expect(a.target).toBeGreaterThanOrEqual(1);
              expect(a.target).toBeLessThanOrEqual(20);
              expect(a.frames).toBe(a.target > 10 ? 2 : 1);
              break;
            case "make_ten":
              expect(a.addend).toBeGreaterThanOrEqual(1);
              expect(a.addend).toBeLessThanOrEqual(9);
              break;
            case "number_line_jump":
              expect(a.start).toBeGreaterThanOrEqual(0);
              expect(a.target).toBeGreaterThanOrEqual(0);
              expect(a.target).toBeLessThanOrEqual(20);
              expect(a.target).not.toBe(a.start);
              expect(a.target - a.start).toBe(a.step);
              break;
            case "compare_quantity":
              expect(Math.min(a.a, a.b)).toBeGreaterThanOrEqual(1);
              expect(Math.max(a.a, a.b)).toBeLessThanOrEqual(20);
              break;
            case "fact_recall": {
              const key = keyOf(a);
              expect(key).toBeGreaterThanOrEqual(0);
              expect(key).toBeLessThanOrEqual(99); // the number pad caps at 2 digits
              break;
            }
            case "base_ten_compose":
              expect(a.value).toBeGreaterThanOrEqual(11);
              expect(a.value).toBeLessThanOrEqual(99);
              break;
            case "balance_equation": {
              const key = keyOf(a);
              expect(key).toBeGreaterThanOrEqual(1);
              expect(key).toBeLessThanOrEqual(BALANCE_MAX_KEY);
              break;
            }
          }
        }
      }
    }
  });

  it("every generated item is solvable: the closed-form key grades correct", () => {
    const rand = prng(3);
    for (const kind of ENDLESS_KINDS) {
      for (const tier of [0, 2, 4, 8]) {
        const a = generateEndless(kind, tier, { rand });
        const key = keyOf(a);
        const answer: Answer =
          a.type === "compare_quantity"
            ? { kind: "choice", value: key > 0 ? "a" : key < 0 ? "b" : "equal" }
            : a.type === "base_ten_compose"
              ? { kind: "compose", tens: Math.floor(key / 10), ones: key % 10 }
              : a.type === "number_line_jump"
                ? { kind: "position", value: key }
                : { kind: "count", value: key };
        expect(gradeAnswer(a, answer).correct).toBe(true);
      }
    }
  });

  it("tags only real skills and the type's producible misconceptions", () => {
    const rand = prng(4);
    for (const kind of ENDLESS_KINDS) {
      for (const tier of TIERS) {
        const a = generateEndless(kind, tier, { rand });
        for (const s of a.skills) expect(SKILL_DAG[s]).toBeDefined();
        expect(a.misconceptionTags).toEqual(PRODUCIBLE_TAGS[kind]);
      }
    }
  });

  it("difficulty climbs with tier (mean magnitude rises through the table)", () => {
    const mean = (kind: (typeof ENDLESS_KINDS)[number], tier: number, f: (a: Activity) => number) => {
      const rand = prng(10 + tier);
      let sum = 0;
      for (let i = 0; i < 200; i += 1) sum += f(generateEndless(kind, tier, { rand }));
      return sum / 200;
    };
    const tf = (t: number) => mean("ten_frame_build", t, (a) => (a.type === "ten_frame_build" ? a.target : 0));
    expect(tf(0)).toBeLessThan(tf(2));
    expect(tf(2)).toBeLessThan(tf(5));
    const fact = (t: number) => mean("fact_recall", t, keyOf);
    expect(fact(0)).toBeLessThan(fact(3));
    expect(fact(3)).toBeLessThan(fact(8));
    const gap = (t: number) =>
      mean("compare_quantity", t, (a) => (a.type === "compare_quantity" ? Math.abs(a.a - a.b) : 0));
    expect(gap(0)).toBeGreaterThan(gap(4)); // closer piles are harder to compare
  });

  it("saturates past the last descriptor row instead of breaking", () => {
    for (const kind of ENDLESS_KINDS) {
      const a = generateEndless(kind, TIER_ROWS[kind] + 1000, { rand: prng(5) });
      expect(parseEndlessId(a.id)?.tier).toBe(TIER_ROWS[kind] + 1000);
    }
  });

  it("round-trips its id format and is distinguishable from curriculum ids", () => {
    const id = endlessId("make_ten", 3, "7");
    expect(id).toBe("endless:make_ten:t3:7");
    expect(parseEndlessId(id)).toEqual({ kind: "make_ten", tier: 3, signature: "7" });
    expect(isEndlessId(id)).toBe(true);
    expect(parseEndlessId("make_ten:7")).toBeNull();
    expect(parseEndlessId("endless:not_a_kind:t1:x")).toBeNull();
    expect(isEndlessId("fact:3+4")).toBe(false);
  });

  it("honours the no-repeat window whenever the tier has alternatives", () => {
    const rand = prng(6);
    const recent: string[] = [];
    for (let i = 0; i < 60; i += 1) {
      const a = generateEndless("fact_recall", 1, { rand, avoid: new Set(recent) });
      const sig = parseEndlessId(a.id)!.signature;
      expect(recent).not.toContain(sig);
      recent.push(sig);
      if (recent.length > 6) recent.shift();
    }
  });

  it("returns a valid item even when the whole tier is inside the avoid window", () => {
    const avoid = new Set(["5", "9", "1"]); // make_ten tier 0 has exactly these
    const a = generateEndless("make_ten", 0, { rand: prng(7), avoid });
    expect(a.type).toBe("make_ten");
  });

  it("gates two-digit facts behind place-value mastery and caps every ladder at saturation", () => {
    expect(tierCap("fact_recall", new Set())).toBe(4);
    expect(tierCap("fact_recall", new Set(["place_value.two_digit"]))).toBe(TIER_ROWS.fact_recall - 1);
    expect(tierCap("make_ten", new Set())).toBe(TIER_ROWS.make_ten - 1);
    const capped = generateEndless("fact_recall", 4, { rand: prng(8) });
    expect(capped.skills).toEqual(["fluency.add_within_20"]);
  });

  it("starts every kind's ladder inside its table", () => {
    for (const kind of ENDLESS_KINDS) {
      expect(START_TIER[kind]).toBeGreaterThanOrEqual(0);
      expect(START_TIER[kind]).toBeLessThan(TIER_ROWS[kind]);
    }
  });

  it("every number-line hop fits on the drawn line (both the start and the landing tick exist)", () => {
    const rand = prng(20);
    for (const tier of TIERS) {
      for (let i = 0; i < DRAWS; i += 1) {
        const a = generateEndless("number_line_jump", tier, { rand });
        const spec = asNumberLine(a);
        expect(a.type === "number_line_jump" && a.start).toBeLessThanOrEqual(spec.max);
        expect(spec.target).toBeLessThanOrEqual(spec.max);
        expect(spec.max).toBeLessThanOrEqual(20);
      }
    }
  });

  it("balance hints never state the answer before the worked rung", () => {
    const rand = prng(21);
    for (const tier of TIERS) {
      const a = generateEndless("balance_equation", tier, { rand });
      const key = keyOf(a);
      if (a.type !== "balance_equation") continue;
      const expr = typeof a.left === "number" ? a.right : a.left;
      // An operand that happens to equal the key (8 − 4 = 4) is shown on the scale anyway.
      if (typeof expr !== "number" && (expr.left === key || expr.right === key)) continue;
      const hints = hintsFor(a);
      for (const rung of ["nudge", "strategy", "narrowed"] as const) {
        expect(hints[rung].caption).not.toMatch(new RegExp(`(^|\\D)${key}(\\D|$)`));
      }
    }
  });

  it("backward-hop worked examples count back from the start", () => {
    const steps = hintsFor({
      id: "x",
      type: "number_line_jump",
      start: 15,
      target: 8,
      step: -7,
      skills: ["number_sense.count"],
      cpa: "pictorial",
      promptAudio: "x",
    }).worked.workedExample!.steps;
    expect(steps[1]).toBe("Count back, one tick at a time: 14, 13, 12, 11, 10, 9, 8.");
    expect(steps[2]).toBe("That is 7 hops in all.");
  });
});
