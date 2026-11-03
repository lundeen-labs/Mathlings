import { describe, it, expect } from "vitest";
import { CONTENT, validateContent, assertHintCoverage, checkId, checkKind, TIMER_KEY } from "./index";
import type { Activity } from "../core/types";
import { hintsFor } from "./hintLibrary";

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
        misconceptionTags: ["equality.operator-on-equals", "equality.off-by-one"],
      },
    ] as never;
    expect(() => validateContent(good)).not.toThrow();
  });

  it("the real CONTENT passes the full invariant suite (misconception closure + hint coverage)", () => {
    expect(() => validateContent(CONTENT)).not.toThrow();
    // Every item carries a non-empty misconceptionTags array.
    for (const item of CONTENT) {
      expect(item.misconceptionTags).toBeDefined();
      expect(item.misconceptionTags!.length).toBeGreaterThan(0);
    }
  });

  it("throws when a misconceptionTag has no CORRECTIONS entry", () => {
    const bad = [
      {
        id: "ten_frame_build:99",
        type: "ten_frame_build",
        target: 5,
        frames: 1,
        skills: ["number_sense.count"],
        cpa: "concrete",
        promptAudio: "build.5",
        // a tag with no correction mapping
        misconceptionTags: ["tenframe.off-by-one", "tenframe.frame-confusion", "tenframe.nonexistent"],
      },
    ] as never;
    expect(() => validateContent(bad)).toThrow(/correction|CORRECTIONS|tenframe\.nonexistent/i);
  });

  it("throws when an item omits a producible tag (diagnoser could emit an undeclared tag)", () => {
    const bad = [
      {
        id: "ten_frame_build:98",
        type: "ten_frame_build",
        target: 5,
        frames: 1,
        skills: ["number_sense.count"],
        cpa: "concrete",
        promptAudio: "build.5",
        // missing "tenframe.frame-confusion" from the producible set
        misconceptionTags: ["tenframe.off-by-one"],
      },
    ] as never;
    expect(() => validateContent(bad)).toThrow(/producible|missing|tenframe\.frame-confusion/i);
  });

  it("every real CONTENT item resolves all four hint rungs with non-empty speech + caption", () => {
    // Direct positive coverage of the hint-coverage invariant over real content.
    for (const item of CONTENT) {
      const hints = hintsFor(item);
      for (const rung of ["nudge", "strategy", "narrowed", "worked"] as const) {
        expect(hints[rung].speech.trim().length).toBeGreaterThan(0);
        expect(hints[rung].caption.trim().length).toBeGreaterThan(0);
      }
      expect(() => assertHintCoverage(hints, item.id)).not.toThrow();
    }
  });

  it("assertHintCoverage throws when a rung has empty speech", () => {
    const hints = hintsFor(CONTENT[0]);
    const broken = { ...hints, strategy: { ...hints.strategy, speech: "" } };
    expect(() => assertHintCoverage(broken, "broken")).toThrow(/hint coverage/i);
  });

  it("assertHintCoverage throws when a rung has whitespace-only caption", () => {
    const hints = hintsFor(CONTENT[0]);
    const broken = { ...hints, worked: { ...hints.worked, caption: "   " } };
    expect(() => assertHintCoverage(broken, "broken")).toThrow(/hint coverage/i);
  });
});

describe("checkKind (the rules that relate two fields)", () => {
  const b = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

  it("passes every real CONTENT item", () => {
    for (const item of CONTENT) expect(() => checkKind(item), item.id).not.toThrow();
  });

  it("requires the chain layout and the chain kind together", () => {
    const chain: Activity = { ...b, id: "c", type: "ten_frame_build", variant: "chain", layout: "chain", target: 4, frames: 1 };
    expect(() => checkKind(chain)).not.toThrow();
    expect(() => checkKind({ ...chain, variant: undefined })).toThrow(/chain/);
    expect(() => checkKind({ ...chain, layout: undefined })).toThrow(/chain/);
  });

  it("keeps an addend below its whole, ten when no whole is given", () => {
    const part: Activity = { ...b, id: "h", type: "make_ten", variant: "hidden", whole: 5, addend: 4 };
    expect(() => checkKind(part)).not.toThrow();
    expect(() => checkKind({ ...part, addend: 5 })).toThrow(/below the whole 5/);
    // The default kind gives no whole: it makes ten.
    expect(() => checkKind({ ...part, variant: undefined, whole: undefined, addend: 9 })).not.toThrow();
    expect(() => checkKind({ ...part, variant: undefined, whole: undefined, addend: 10 })).toThrow(/below the whole 10/);
  });

  it("puts an unknown operand only on a missing side that is an expression", () => {
    const turn: Activity = { ...b, id: "t", type: "balance_equation", variant: "turnaround", left: { left: 3, op: "+", right: 5 }, right: { left: 5, op: "+", right: 3 }, missing: "right", unknown: "right" };
    expect(() => checkKind(turn)).not.toThrow();
    expect(() => checkKind({ ...turn, right: 8 })).toThrow(/needs an expression/);
  });

  it("requires a kind's own fields on it and refuses them on every other kind", () => {
    const ten = { ...b, id: "x", type: "ten_frame_build" as const, frames: 1 as const };
    expect(() => checkKind({ ...ten, variant: "fill_to", prefill: 4, target: 5 })).not.toThrow();
    expect(() => checkKind({ ...ten, variant: "fill_to", target: 5 })).toThrow(/needs "prefill"/);
    expect(() => checkKind({ ...ten, target: 5, prefill: 4 })).toThrow(/"prefill" is read only by fill_to, join/);
    expect(() => checkKind({ ...ten, variant: "scatter", target: 5 })).toThrow(/needs "scatterSeed"/);
    expect(() => checkKind({ ...ten, target: 5, scatterSeed: 1 })).toThrow(/"scatterSeed"/);
    expect(() => checkKind({ ...b, id: "m", type: "make_ten", addend: 3, whole: 10 })).toThrow(/"whole" is read only by spill, hidden/);
    expect(() => checkKind({ ...b, id: "m", type: "make_ten", variant: "spill", addend: 3 })).toThrow(/needs "whole"/);
    expect(() => checkKind({ ...b, id: "u", type: "base_ten_compose", value: 13, supply: { rods: 0, units: 13 } })).toThrow(/"supply" is read only by bundle/);
    expect(() => checkKind({ ...b, id: "u", type: "base_ten_compose", variant: "bundle", value: 13 })).toThrow(/needs "supply"/);
    const balance = { ...b, id: "q", type: "balance_equation" as const, left: { left: 3, op: "+" as const, right: 5 }, right: 8, missing: "left" as const, unknown: "right" as const };
    expect(() => checkKind(balance)).toThrow(/"unknown" is read only by turnaround and any_slot/);
    expect(() => checkKind({ ...balance, variant: "any_slot" })).not.toThrow();
    expect(() => checkKind({ ...b, id: "n", type: "number_line_jump", start: 0, target: 4, step: 4, interval: 10 })).toThrow(/read only by decades/);
  });

  it("holds each Wave 1a kind to its own arithmetic", () => {
    const ten = { ...b, id: "x", type: "ten_frame_build" as const, frames: 1 as const };
    expect(() => checkKind({ ...ten, variant: "fill_to", prefill: 4, target: 6 })).toThrow(/one more or one less/);
    expect(() => checkKind({ ...ten, variant: "fill_to", prefill: 14, target: 15 })).toThrow(/cannot hold 15/); // one frame holds ten
    expect(() => checkKind({ ...ten, variant: "fill_to", prefill: 14, target: 15, frames: 2 })).not.toThrow();
    expect(() => checkKind({ ...ten, variant: "join", prefill: 4, target: 7 })).not.toThrow();
    expect(() => checkKind({ ...ten, variant: "join", prefill: 7, target: 7 })).toThrow(/Hop On the Log/);
    expect(() => checkKind({ ...ten, variant: "scatter", target: 7, scatterSeed: 2 })).not.toThrow();
    expect(() => checkKind({ ...ten, variant: "scatter", target: 12, scatterSeed: 2, frames: 2 })).toThrow(/Firefly Count/);
    const line = { ...b, id: "n", type: "number_line_jump" as const };
    expect(() => checkKind({ ...line, variant: "decades", start: 10, target: 40, step: 30, interval: 10 })).not.toThrow();
    expect(() => checkKind({ ...line, variant: "decades", start: 10, target: 45, step: 35, interval: 10 })).toThrow(/on its ticks/);
    expect(() => checkKind({ ...line, variant: "decades", start: 10, target: 40, step: 30 })).toThrow(/interval above 1/);
    expect(() => checkKind({ ...line, variant: "count_on_from", start: 8, target: 6, step: -2 })).toThrow(/counts forward/);
    expect(() => checkKind({ ...line, variant: "count_back", start: 12, target: 15, step: 3 })).toThrow(/counts back/);
    expect(() => checkKind({ ...b, id: "u", type: "base_ten_compose", variant: "bundle", value: 13, supply: { rods: 1, units: 3 } })).toThrow(/only loose ones/);
    expect(() => checkKind({ ...b, id: "u", type: "base_ten_compose", variant: "bundle", value: 13, supply: { rods: 0, units: 12 } })).toThrow(/at least 13/);
    expect(() => checkKind({ ...b, id: "f", type: "fact_recall", variant: "within_5", fact: [2, "+", 3] })).not.toThrow();
    expect(() => checkKind({ ...b, id: "f", type: "fact_recall", variant: "within_5", fact: [4, "+", 3] })).toThrow(/within 5/);
    const turn = { ...b, id: "t", type: "balance_equation" as const, variant: "turnaround" as const, missing: "right" as const, unknown: "right" as const };
    expect(() => checkKind({ ...turn, left: { left: 3, op: "+", right: 5 }, right: { left: 5, op: "+", right: 3 } })).not.toThrow();
    expect(() => checkKind({ ...turn, left: { left: 3, op: "+", right: 5 }, right: { left: 3, op: "+", right: 5 } })).toThrow(/Swap Sides/); // not swapped
    expect(() => checkKind({ ...turn, left: { left: 4, op: "+", right: 4 }, right: { left: 4, op: "+", right: 4 } })).toThrow(/Swap Sides/); // a and b the same
    expect(() => checkKind({ ...turn, unknown: undefined, left: { left: 3, op: "+", right: 5 }, right: { left: 5, op: "+", right: 3 } })).toThrow(/Swap Sides/); // the box is an operand
  });

  it("keeps every number line's step equal to target - start", () => {
    const line = { ...b, id: "n", type: "number_line_jump" as const, start: 3, target: 7 };
    expect(() => checkKind({ ...line, step: 4 })).not.toThrow();
    expect(() => checkKind(line)).not.toThrow(); // no step: the jump is implied
    expect(() => checkKind({ ...line, step: 2 })).toThrow(/step 2 must be target - start \(4\)/);
  });

  it("is enforced by validateContent, so a bad pairing stops the content from loading", () => {
    const bad = [{ ...b, id: "c", type: "ten_frame_build", layout: "chain", target: 4, frames: 1 }] as never;
    expect(() => validateContent(bad)).toThrow(/chain/);
  });
});

describe("no timers (invariant 4)", () => {
  const item = CONTENT[0];

  it("refuses a key that would time the child, nested ones too, before the schema says unknown key", () => {
    for (const key of ["timeLimit", "time_limit", "countdown", "countDown", "expires", "expiresAt", "deadline", "timer", "timeout"]) {
      expect(() => validateContent([{ ...item, [key]: 5 } as never]), key).toThrow(/would time the child/);
    }
    const supplied = CONTENT.find((c) => c.type === "base_ten_compose");
    expect(() => validateContent([{ ...supplied, supply: { rods: 0, units: 5, countdown: 3 } } as never])).toThrow(/"countdown" would time the child/);
  });

  it("never mistakes a clock's hour or minute for a timer", () => {
    for (const key of ["hour", "minute", "minutes", "hours", "time", "showTime"]) expect(TIMER_KEY.test(key), key).toBe(false);
    for (const key of ["timeLimit", "countdown", "deadline", "timer", "timeout", "expiresAt"]) expect(TIMER_KEY.test(key), key).toBe(true);
  });
});

describe("the id rule", () => {
  const b2 = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

  it("gives a variant item an id starting with its type and variant", () => {
    const item: Activity = { ...b2, id: "make_ten:hidden-8-5", type: "make_ten", variant: "hidden", whole: 8, addend: 5 };
    expect(() => checkId(item)).not.toThrow();
    expect(() => checkId({ ...item, id: "make_ten:8-5" })).toThrow(/starts with "make_ten:hidden-"/);
    expect(() => checkId({ ...item, id: "make_ten:spill-8-5" })).toThrow(/starts with "make_ten:hidden-"/);
  });

  it("never lets a default item's id look like a variant item's", () => {
    const item: Activity = { ...b2, id: "make_ten:3", type: "make_ten", addend: 3 };
    expect(() => checkId(item)).not.toThrow();
    expect(() => checkId({ ...item, id: "make_ten:spill-3" })).toThrow(/looks like a spill item's/);
  });

  it("holds for every CONTENT item, the shipped chain and leap ids included", () => {
    for (const item of CONTENT) expect(() => checkId(item), item.id).not.toThrow();
    expect(CONTENT.some((c) => c.id.startsWith("ten_frame_build:chain-") && c.variant === "chain")).toBe(true);
    expect(CONTENT.some((c) => c.id.startsWith("number_line_jump:leap-") && c.variant === "leap")).toBe(true);
  });
});
