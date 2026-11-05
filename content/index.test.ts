import { describe, it, expect } from "vitest";
import { CONTENT, validateContent, assertHintCoverage, checkId, checkKind, checkSidesBalance, nestSpaces, TIMER_KEY } from "./index";
import type { Activity, ActivityOf, SpotForm, SpotOption } from "../core/types";
import { HEAVIER_CONTAINERS, HEAVIER_OBJECTS } from "../core/objects";
import { lineMax } from "../manipulatives/numberLineLayout";
import { hintsFor } from "./hintLibrary";
import { KIND_META } from "./kinds";
import { kindKey } from "../core/kind";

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

describe("checkKind: Wave 1b's eight kinds (contract wave-1b.md §3.1 F3)", () => {
  const b = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };
  const tenOf = (extra: Partial<ActivityOf<"ten_frame_build">>): ActivityOf<"ten_frame_build"> => ({ ...b, id: "t", type: "ten_frame_build", target: 5, frames: 1, ...extra });
  const lineOf = (extra: Partial<ActivityOf<"number_line_jump">>): ActivityOf<"number_line_jump"> => ({ ...b, id: "n", type: "number_line_jump", start: 2, target: 9, ...extra });
  const baseOf = (extra: Partial<ActivityOf<"base_ten_compose">>): ActivityOf<"base_ten_compose"> => ({ ...b, id: "u", type: "base_ten_compose", value: 34, ...extra });
  const balOf = (extra: Partial<ActivityOf<"balance_equation">>): ActivityOf<"balance_equation"> => ({ ...b, id: "q", type: "balance_equation", left: 3, right: 3, missing: "right", ...extra });
  const cmpOf = (extra: Partial<ActivityOf<"compare_quantity">>): ActivityOf<"compare_quantity"> => ({ ...b, id: "c", type: "compare_quantity", a: 5, b: 7, ...extra });
  const card = (count: number, form: SpotForm, seed = count): SpotOption => ({ count, form, seed });

  // One valid item of each kind (two where a kind has two shapes the rules treat apart).
  const separate = tenOf({ variant: "separate", prefill: 7, target: 5 });
  const storyAdd = tenOf({ variant: "story", prefill: 3, target: 5 });
  const storyTake = tenOf({ variant: "story", prefill: 4, target: 1 });
  const double = tenOf({ variant: "double", addends: [3, 4], target: 7 });
  const doubleTeen = tenOf({ variant: "double", addends: [7, 8], target: 15, frames: 2 }); // band 20: two frames, pad only
  const countOn = lineOf({ variant: "count_on", start: 2, target: 9, step: 7 });
  const countOnBiggerFirst = lineOf({ variant: "count_on", start: 17, target: 19, step: 2 });
  const anotherWay = baseOf({ variant: "another_way", value: 34, tens: 2, supply: { rods: 3, units: 14 } }); // rods in the tray
  const trueFalse = balOf({ variant: "true_false", left: { left: 3, op: "+", right: 4 }, right: { left: 7, op: "+", right: 2 } });
  const heavier = balOf({ variant: "heavier", left: 3, right: 1, objects: ["coconut", "leaf"], ask: "heavier" });
  const heavierBoxes = balOf({ variant: "heavier", left: 4, right: 1, objects: ["box", "sack"], ask: "lighter" });
  const spots = cmpOf({ variant: "spots", a: 5, b: 7, targetForm: "dice", scatterSeed: 1, options: [card(4, "dice", 2), card(5, "frame"), card(6, "fingers"), card(7, "row")] });

  it("accepts a valid item of each kind, a band-20 double and an Another Way with tens in its tray among them", () => {
    for (const item of [separate, storyAdd, storyTake, double, doubleTeen, countOn, countOnBiggerFirst, anotherWay, trueFalse, heavier, heavierBoxes, spots]) {
      expect(() => checkKind(item), item.id).not.toThrow();
    }
  });

  // No-new-violator form (contract wave-1b.md §2.3 item 6): each package clears its own kinds' pending
  // flags as they ship, so this holds while some are pending and others are not (F7's scratch landing).
  it("refuses to load an item of a Wave 1b kind while that kind is pending, and only then", () => {
    const named = (item: Activity, n: number) => ({ ...item, id: `${item.type}:${item.variant}-${n}` });
    const items = [separate, storyAdd, storyTake, double, doubleTeen, countOn, countOnBiggerFirst, anotherWay, trueFalse, heavier, heavierBoxes, spots].map(named);
    for (const item of items) {
      const kind = kindKey(item);
      const stillPending = new RegExp(`${kind} item, but that kind is still pending`);
      if (KIND_META[kind].pending) expect(() => validateContent([item]), item.id).toThrow(stillPending);
      else expect(() => validateContent([item]), item.id).not.toThrow(stillPending);
    }
  });

  it("requires each kind's own fields on it and refuses them on every other kind", () => {
    expect(() => checkKind({ ...separate, prefill: undefined })).toThrow(/needs "prefill"/);
    expect(() => checkKind({ ...storyAdd, prefill: undefined })).toThrow(/needs "prefill"/);
    expect(() => checkKind({ ...double, prefill: 3 })).toThrow(/"prefill" is read only by fill_to, join, separate, story/);
    expect(() => checkKind({ ...double, addends: undefined })).toThrow(/needs "addends"/);
    expect(() => checkKind(tenOf({ addends: [2, 3] }))).toThrow(/"addends" is read only by double/);
    expect(() => checkKind({ ...separate, scatterSeed: 1 })).toThrow(/"scatterSeed" is read only by scatter/);
    expect(() => checkKind({ ...spots, targetForm: undefined })).toThrow(/needs "targetForm"/);
    expect(() => checkKind({ ...spots, scatterSeed: undefined })).toThrow(/needs "scatterSeed"/);
    expect(() => checkKind({ ...spots, options: undefined })).toThrow(/needs "options"/);
    expect(() => checkKind(cmpOf({ variant: "numerals", targetForm: "dice" }))).toThrow(/"targetForm" is read only by spots/);
    expect(() => checkKind(cmpOf({ scatterSeed: 2 }))).toThrow(/"scatterSeed" is read only by spots/);
    expect(() => checkKind(cmpOf({ options: [card(5, "row")] }))).toThrow(/"options" is read only by spots/);
    expect(() => checkKind({ ...anotherWay, supply: undefined })).toThrow(/needs "supply"/);
    expect(() => checkKind({ ...anotherWay, tens: undefined })).toThrow(/needs "tens"/);
    expect(() => checkKind(baseOf({ variant: "bundle", value: 13, supply: { rods: 0, units: 16 }, tens: 0 }))).toThrow(/"tens" is read only by another_way/);
    expect(() => checkKind(baseOf({ tens: 2 }))).toThrow(/"tens" is read only by another_way/);
    expect(() => checkKind({ ...heavier, objects: undefined })).toThrow(/needs "objects"/);
    expect(() => checkKind({ ...heavier, ask: undefined })).toThrow(/needs "ask"/);
    expect(() => checkKind({ ...trueFalse, objects: ["box", "sack"] })).toThrow(/"objects" is read only by heavier/);
    expect(() => checkKind(balOf({ ask: "heavier" }))).toThrow(/"ask" is read only by heavier/);
  });

  it("scopes Bamboo Bundler's loose-ones tray to Bamboo Bundler: Another Way to Build's tray holds tens", () => {
    expect(() => checkKind(anotherWay)).not.toThrow();
    expect(() => checkKind(baseOf({ variant: "bundle", value: 13, supply: { rods: 1, units: 3 } }))).toThrow(/only loose ones/);
  });

  it("Hop Off the Log: 2 to 10 frogs on one log, 1 or more left", () => {
    expect(() => checkKind({ ...separate, prefill: 1, target: 1 })).toThrow(/Hop Off the Log/);
    expect(() => checkKind({ ...separate, prefill: 11, target: 5, frames: 2 })).toThrow(/Hop Off the Log/);
    expect(() => checkKind({ ...separate, target: 0 })).toThrow(/Hop Off the Log/);
    expect(() => checkKind({ ...separate, target: 7 })).toThrow(/Hop Off the Log/); // none hopped off
    expect(() => checkKind({ ...separate, frames: 2 })).toThrow(/Hop Off the Log/);
    expect(() => checkKind({ ...separate, prefill: 2, target: 1 })).not.toThrow();
    expect(() => checkKind({ ...separate, prefill: 10, target: 1 })).not.toThrow();
  });

  it("Nest Story: 1 to 9 birds to start, 1 to 10 at the end, an add-to never filling the nest", () => {
    expect(() => checkKind({ ...storyAdd, prefill: 0 })).toThrow(/Nest Story starts/);
    expect(() => checkKind({ ...storyAdd, prefill: 10, target: 5 })).toThrow(/Nest Story starts/);
    expect(() => checkKind({ ...storyTake, target: 0 })).toThrow(/Nest Story starts/);
    expect(() => checkKind({ ...storyAdd, target: 11, frames: 2 })).toThrow(/Nest Story starts/);
    expect(() => checkKind({ ...storyAdd, target: 3 })).toThrow(/Nest Story starts/); // nothing came or went
    expect(() => checkKind({ ...storyAdd, frames: 2 })).toThrow(/Nest Story starts/);
    expect(() => checkKind({ ...storyAdd, prefill: 6, target: 10 })).toThrow(/never the answer/); // "fill the nest"
    expect(() => checkKind({ ...storyAdd, prefill: 6, target: 9 })).not.toThrow();
    expect(() => checkKind({ ...storyTake, prefill: 9, target: 1 })).not.toThrow();
  });

  it("gives Nest Story five spaces when the story starts and ends within 5, else ten", () => {
    expect(nestSpaces(tenOf({ variant: "story", prefill: 2, target: 4 }))).toBe(5);
    expect(nestSpaces(tenOf({ variant: "story", prefill: 4, target: 1 }))).toBe(5);
    expect(nestSpaces(tenOf({ variant: "story", prefill: 4, target: 5 }))).toBe(10);
    expect(nestSpaces(tenOf({ variant: "story", prefill: 5, target: 2 }))).toBe(10);
  });

  it("never lets a Nest Story start full, end an add-to on a full nest, or put exactly the change on the branch", () => {
    let valid = 0;
    for (let prefill = 0; prefill <= 10; prefill++) {
      for (let target = 0; target <= 10; target++) {
        const item = tenOf({ variant: "story", prefill, target });
        let ok = true;
        try {
          checkKind(item);
        } catch {
          ok = false;
        }
        if (!ok) continue;
        valid += 1;
        const spaces = nestSpaces(item);
        expect(prefill, `${prefill} -> ${target}`).toBeLessThan(spaces);
        if (target > prefill) {
          expect(target, `${prefill} -> ${target}`).toBeLessThan(spaces);
          expect(spaces - prefill, `${prefill} -> ${target}: the branch's birds`).not.toBe(target - prefill);
        }
      }
    }
    expect(valid).toBeGreaterThan(50); // the rules leave every story within 10 but the full nests
  });

  it("Pond Reflection: a double or near double, its sum the target, one frame to ten and two past it", () => {
    expect(() => checkKind({ ...double, addends: [0, 1], target: 1 })).toThrow(/double or a near double/);
    expect(() => checkKind({ ...double, addends: [3, 5], target: 8 })).toThrow(/double or a near double/);
    expect(() => checkKind({ ...double, target: 8 })).toThrow(/addends' sum \(7\)/);
    expect(() => checkKind({ ...double, frames: 2 })).toThrow(/a double of 7 has 1 frame/);
    expect(() => checkKind({ ...doubleTeen, frames: 1 })).toThrow(/cannot hold 15/); // the frame capacity check stays
    expect(() => checkKind({ ...double, addends: [4, 3] })).not.toThrow(); // the bigger first: a pad item
    expect(() => checkKind({ ...doubleTeen, addends: [10, 10], target: 20 })).not.toThrow();
    expect(() => checkKind({ ...doubleTeen, addends: [5, 6], target: 11 })).not.toThrow();
  });

  it("Count On From the Bigger: 1 to 3 and 4 to 17 in either order, a sum of 19 at most, on a line to 20", () => {
    expect(() => checkKind({ ...countOn, step: undefined })).toThrow(/step is its second addend/);
    expect(() => checkKind({ ...countOn, step: 6 })).toThrow(/step 6 must be target - start \(7\)/);
    expect(() => checkKind({ ...countOn, start: 0, target: 9, step: 9 })).toThrow(/adds 1 to 3 and 4 to 17/);
    expect(() => checkKind({ ...countOn, start: 4, target: 9, step: 5 })).toThrow(/adds 1 to 3 and 4 to 17/); // no smaller addend
    expect(() => checkKind({ ...countOn, start: 2, target: 3, step: 1 })).toThrow(/adds 1 to 3 and 4 to 17/); // no bigger addend
    expect(() => checkKind({ ...countOn, start: 1, target: 19, step: 18 })).toThrow(/adds 1 to 3 and 4 to 17/);
    expect(() => checkKind({ ...countOn, start: 3, target: 20, step: 17 })).toThrow(/adds 1 to 3 and 4 to 17/); // the sum would be the last tick
    expect(() => checkKind({ ...countOn, interval: 10 })).toThrow(/read only by decades/);
    expect(() => checkKind({ ...countOn, start: 2, target: 19, step: 17 })).not.toThrow();
    // The line runs to 20 whatever the sum, so the sum is never its last tick (manipulatives/numberLineLayout.ts).
    for (const item of [countOn, countOnBiggerFirst, { ...countOn, start: 1, target: 5, step: 4 }]) expect(lineMax(item), item.id).toBe(20);
  });

  it("Another Way to Build: 20 to 99 with one ten broken, from a tray that also holds the usual build", () => {
    expect(() => checkKind({ ...anotherWay, value: 19, tens: 0, supply: { rods: 1, units: 19 } })).toThrow(/makes 20 to 99/);
    expect(() => checkKind({ ...anotherWay, value: 100, tens: 9, supply: { rods: 10, units: 19 } })).toThrow(/makes 20 to 99/);
    expect(() => checkKind({ ...anotherWay, tens: 3 })).toThrow(/breaks exactly one ten \(tens 2\)/); // the usual build
    expect(() => checkKind({ ...anotherWay, tens: 1 })).toThrow(/breaks exactly one ten/); // two broken
    expect(() => checkKind({ ...anotherWay, supply: { rods: 2, units: 14 } })).toThrow(/holds 3 tens/); // the usual build must be possible
    expect(() => checkKind({ ...anotherWay, supply: { rods: 3, units: 13 } })).toThrow(/and 14 ones/);
    expect(() => checkKind({ ...anotherWay, value: 20, tens: 1, supply: { rods: 2, units: 10 } })).not.toThrow();
    expect(() => checkKind({ ...anotherWay, value: 99, tens: 8, supply: { rods: 9, units: 19 } })).not.toThrow();
  });

  it("Fair Seesaw?: both sides shown, every number 0 to 10", () => {
    expect(() => checkKind({ ...trueFalse, missing: "left" })).toThrow(/shows both sides/);
    expect(() => checkKind({ ...trueFalse, unknown: "right" })).toThrow(/"unknown" is read only by turnaround and any_slot/);
    expect(() => checkKind({ ...trueFalse, left: { left: 6, op: "+", right: 5 } })).toThrow(/0 to 10/); // 11
    expect(() => checkKind({ ...trueFalse, left: { left: 3, op: "-", right: 4 } })).toThrow(/0 to 10/); // below zero
    expect(() => checkKind({ ...trueFalse, right: 11 })).toThrow(/0 to 10/);
    expect(() => checkKind({ ...trueFalse, right: 7 })).not.toThrow(); // a true sentence
    expect(() => checkKind({ ...trueFalse, left: { left: 10, op: "-", right: 10 }, right: 0 })).not.toThrow();
  });

  it("Which Is Heavier?: two named objects or two containers, each a whole mass 1 to 4, a named one at its own mass", () => {
    expect(() => checkKind({ ...heavier, left: { left: 1, op: "+", right: 2 } })).toThrow(/whole masses 1 to 4/);
    expect(() => checkKind({ ...heavier, right: 0 })).toThrow(/whole masses 1 to 4/);
    expect(() => checkKind({ ...heavierBoxes, left: 5 })).toThrow(/whole masses 1 to 4/);
    expect(() => checkKind({ ...heavier, missing: "left" })).toThrow(/missing "right"/);
    expect(() => checkKind({ ...heavier, objects: ["rock", "leaf"] })).toThrow(/"rock" is neither/);
    expect(() => checkKind({ ...heavier, objects: ["coconut", "box"] })).toThrow(/never one of each/);
    expect(() => checkKind({ ...heavier, left: 2 })).toThrow(/a coconut always weighs 3/);
    expect(() => checkKind({ ...heavier, objects: ["leaf", "coconut"], left: 1, right: 3, ask: "lighter" })).not.toThrow();
    expect(() => checkKind({ ...heavierBoxes, left: 2, right: 2, objects: ["basket", "basket"] })).not.toThrow(); // a same pair
  });

  it("weighs every named object at a whole mass 1 to 4, lightest first, and names three containers apart from them", () => {
    const masses = Object.values(HEAVIER_OBJECTS);
    expect(Object.keys(HEAVIER_OBJECTS).sort()).toEqual(["banana", "coconut", "feather", "leaf", "mango", "nut", "pineapple", "stone"]);
    for (const mass of masses) expect(Number.isInteger(mass) && mass >= 1 && mass <= 4).toBe(true);
    expect(masses).toEqual([...masses].sort((x, y) => x - y));
    expect(new Set(masses)).toEqual(new Set([1, 2, 3, 4])); // every mass is some object's, so a congruent pair can span them
    expect([...HEAVIER_CONTAINERS].sort()).toEqual(["basket", "box", "sack"]);
    for (const box of HEAVIER_CONTAINERS) expect(Object.hasOwn(HEAVIER_OBJECTS, box), box).toBe(false);
  });

  it("Jaguar Spots: 2 to 8 spots, four cards, one right, the rest near it, a same-look bait, honest dice and b", () => {
    const opts = (...cards: SpotOption[]) => ({ ...spots, options: cards });
    expect(() => checkKind({ ...spots, a: 1 })).toThrow(/shows 2 to 8 spots/);
    expect(() => checkKind({ ...spots, a: 9 })).toThrow(/shows 2 to 8 spots/);
    expect(() => checkKind(opts(card(4, "dice", 2), card(5, "frame"), card(6, "fingers")))).toThrow(/exactly 4 option cards/);
    expect(() => checkKind(opts(card(5, "dice", 2), card(5, "frame"), card(6, "fingers"), card(7, "row")))).toThrow(/exactly one option card has 5/);
    expect(() => checkKind(opts(card(4, "dice", 2), card(6, "frame"), card(6, "fingers"), card(7, "row")))).toThrow(/exactly one option card has 5/);
    expect(() => checkKind({ ...opts(card(4, "dice", 2), card(5, "frame"), card(6, "fingers"), card(8, "row")), b: 8 })).toThrow(/within two of 5/);
    expect(() => checkKind({ ...spots, a: 2, b: 3, targetForm: "row", options: [card(1, "row"), card(2, "frame"), card(3, "fingers"), card(0, "scatter")] })).toThrow(/1 or more/);
    expect(() => checkKind(opts(card(3, "dice", 2), card(5, "frame"), card(7, "row"), card(6, "fingers")))).toThrow(/at least two option cards are one away/);
    expect(() => checkKind(opts(card(4, "frame"), card(5, "fingers"), card(6, "row"), card(7, "scatter")))).toThrow(/one wrong card is in the target's form/);
    expect(() => checkKind({ ...spots, targetForm: "scatter", options: [card(4, "scatter", 2), card(5, "scatter", 1), card(6, "frame"), card(7, "row")] })).toThrow(/another arrangement/);
    expect(() => checkKind(opts(card(4, "dice", 2), card(5, "dice", 9), card(6, "frame"), card(7, "row")))).toThrow(/another arrangement/); // a die face has one
    expect(() => checkKind(opts(card(4, "dice", 2), card(5, "frame"), card(6, "fingers"), card(7, "dice")))).toThrow(/6 or fewer/);
    expect(() => checkKind({ ...spots, a: 7, b: 9, options: [card(6, "dice", 2), card(7, "frame"), card(8, "fingers"), card(9, "row")] })).toThrow(/6 or fewer/);
    expect(() => checkKind({ ...spots, b: 6 })).toThrow(/biggest option card's count \(7\)/);
    // The right card in the target's own form, in another arrangement (20-35% of the items, content/wave1b.test.ts).
    expect(() => checkKind({ ...spots, targetForm: "scatter", options: [card(4, "scatter", 2), card(5, "scatter", 9), card(6, "frame"), card(7, "row")] })).not.toThrow();
    expect(() => checkKind({ ...spots, a: 8, b: 10, targetForm: "frame", options: [card(7, "frame"), card(8, "fingers"), card(9, "row"), card(10, "scatter")] })).not.toThrow();
  });

  it("exempts the two judge kinds from the balanced-sides check, and only them", () => {
    expect(() => checkSidesBalance(trueFalse)).not.toThrow(); // 3 + 4 against 7 + 2: the child says it does not balance
    expect(() => checkSidesBalance(heavier)).not.toThrow(); // a coconut against a leaf
    expect(() => checkSidesBalance(balOf({ left: { left: 3, op: "+", right: 4 }, right: 9 }))).toThrow(/Unbalanced balance_equation/);
    expect(() => checkSidesBalance(balOf({ variant: "any_slot", left: { left: 3, op: "+", right: 4 }, right: 9, missing: "left", unknown: "right" }))).toThrow(/Unbalanced/);
    expect(() => checkSidesBalance(separate)).not.toThrow(); // not a balance item
  });

  it("names each kind's items by their kind and refuses a timer anywhere in their payload", () => {
    expect(() => checkId({ ...spots, id: "compare_quantity:spots-5-dice" })).not.toThrow();
    expect(() => checkId({ ...spots, id: "compare_quantity:5" })).toThrow(/starts with "compare_quantity:spots-"/);
    expect(() => checkId(cmpOf({ id: "compare_quantity:spots-5" }))).toThrow(/looks like a spots item's/);
    expect(() => checkId({ ...countOn, id: "number_line_jump:count_on-2-9" })).not.toThrow();
    expect(() => checkId({ ...countOn, id: "number_line_jump:count_on_from-2-9" })).toThrow(/starts with "number_line_jump:count_on-"/);
    const timed = { ...spots, id: "compare_quantity:spots-5", options: [{ ...card(4, "dice", 2), timeLimit: 3 }, card(5, "frame"), card(6, "fingers"), card(7, "row")] };
    expect(() => validateContent([timed as never])).toThrow(/"timeLimit" would time the child/);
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
