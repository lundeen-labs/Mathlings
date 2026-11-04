import { describe, it, expect } from "vitest";
import { compareQuantityItems, compareVariants, COMPARE_KIND_META } from "./compare";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";
import { CONTENT, checkId, checkKind } from "../index";
import { CORRECTIONS } from "../misconceptions";
import { ITEM_FLOOR } from "../kinds";
import { hintsFor } from "../hintLibrary";
import { REVEAL_QUANTITIES } from "../hints/compare";
import { tiersFor } from "../../core/kind";
import type { Activity, ActivityOf } from "../../core/types";
import { PRODUCIBLE_COMPARE } from "../../player/diagnosers/compare";
import { gradeAnswer } from "../../player/kernel";
import { praiseFor, storyFor } from "../../game/story";
import { guideFor, regionOf } from "../../game/guides";
import { BANNED_CHILD_WORDS } from "../../story/terms";

describe("generators", () => {
  it("compareQuantityItems cover more/less/equal pairs within 0..10", () => {
    const items = compareQuantityItems();
    expect(items.length).toBeGreaterThan(0);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    let more = 0;
    let less = 0;
    let equal = 0;
    for (const item of items) {
      if (item.type === "compare_quantity") {
        expect(item.a).toBeGreaterThanOrEqual(0);
        expect(item.a).toBeLessThanOrEqual(10);
        expect(item.b).toBeGreaterThanOrEqual(0);
        expect(item.b).toBeLessThanOrEqual(10);
        expect(item.skills).toContain("number_sense.compare");
        if (item.a > item.b) more++;
        else if (item.a < item.b) less++;
        else equal++;
      }
    }
    // The curated spread must exercise all three comparison outcomes.
    expect(more).toBeGreaterThan(0);
    expect(less).toBeGreaterThan(0);
    expect(equal).toBeGreaterThan(0);
  });
});

const showdown = compareVariants() as ActivityOf<"compare_quantity">[];

describe("Number Showdown (#15)", () => {
  it("ships at least the item floor of valid numeral pairs from 1 to 10, with the kind's tags and ids", () => {
    expect(COMPARE_KIND_META["compare_quantity:numerals"].pending).toBeUndefined();
    expect(showdown.length).toBeGreaterThanOrEqual(ITEM_FLOOR);
    assertAllValid(showdown);
    assertUniqueIds(showdown);
    assertMisconceptionTags(showdown);
    for (const a of showdown) {
      expect(() => checkKind(a)).not.toThrow();
      expect(() => checkId(a)).not.toThrow();
      expect(a.variant).toBe("numerals");
      expect(a.id).toBe(`compare_quantity:numerals-${a.a}v${a.b}`);
      for (const n of [a.a, a.b]) {
        expect(n, a.id).toBeGreaterThanOrEqual(1);
        expect(n, a.id).toBeLessThanOrEqual(10);
      }
    }
    expect(CONTENT.filter((a) => a.type === "compare_quantity" && a.variant === "numerals").map((a) => a.id)).toEqual(showdown.map((a) => a.id));
  });

  it("homes every pair on compare_numerals, then compare, at Jaguar Rocks with Sage", () => {
    for (const a of showdown) {
      expect(a.skills).toEqual(["number_sense.compare_numerals", "number_sense.compare"]);
      expect(regionOf(a), a.id).toBe("jaguar_rocks");
      expect(guideFor(a), a.id).toBe("sage");
    }
  });

  it("puts the bigger number on both sides, and has pairs that are the same", () => {
    expect(showdown.some((a) => a.a > a.b)).toBe(true);
    expect(showdown.some((a) => a.a < a.b)).toBe(true);
    expect(showdown.filter((a) => a.a === a.b).length).toBeGreaterThanOrEqual(2);
  });

  it("orders easiest first: numbers to 5 before numbers to 10, the clearest call first", () => {
    const big = showdown.map((a) => Math.max(a.a, a.b));
    const firstPastFive = big.findIndex((n) => n > 5);
    expect(firstPastFive).toBeGreaterThan(0);
    expect(big.slice(firstPastFive).every((n) => n > 5)).toBe(true);
    expect(Math.abs(showdown[0].a - showdown[0].b)).toBe(4);
  });

  it("asks for the bare numerals past 5, with dots under the numerals to 5 (Bigger Bunch is the concrete board)", () => {
    for (const a of showdown) expect(a.cpa, a.id).toBe(Math.max(a.a, a.b) <= 5 ? "pictorial" : "abstract");
    expect(showdown[0].cpa).toBe("pictorial");
    expect(showdown.filter((a) => a.cpa === "abstract").length).toBeGreaterThan(showdown.length / 2);
  });

  it("is drawn at all three tiers", () => {
    for (const a of showdown) expect(tiersFor(a)).toEqual(["concrete", "pictorial", "abstract"]);
  });
});

describe("Number Showdown's grading and diagnosis", () => {
  const pair = (x: number, y: number) => showdown.find((a) => a.a === x && a.b === y) as Activity;

  it("accepts only the bigger number, or Same when they are the same", () => {
    const item = showdown.find((a) => a.a !== a.b) as ActivityOf<"compare_quantity">;
    const bigger = item.a > item.b ? "a" : "b";
    for (const choice of ["a", "b", "equal"] as const) expect(gradeAnswer(item, { kind: "choice", value: choice }).correct, choice).toBe(choice === bigger);
    const same = showdown.find((a) => a.a === a.b) as Activity;
    for (const choice of ["a", "b", "equal"] as const) expect(gradeAnswer(same, { kind: "choice", value: choice }).correct, choice).toBe(choice === "equal");
  });

  it("names choosing the smaller number, calling them the same, and missing that they are", () => {
    const item = pair(5, 1);
    expect(gradeAnswer(item, { kind: "choice", value: "b" }).misconceptionTag).toBe("compare.chose-smaller-number");
    expect(gradeAnswer(item, { kind: "choice", value: "equal" }).misconceptionTag).toBe("compare.false-equal-numbers");
    expect(gradeAnswer(pair(3, 3), { kind: "choice", value: "a" }).misconceptionTag).toBe("compare.missed-equal");
    const seen = new Set<string>();
    for (const a of showdown) {
      for (const value of ["a", "b", "equal"] as const) {
        const tag = gradeAnswer(a, { kind: "choice", value }).misconceptionTag;
        if (tag) seen.add(tag);
      }
    }
    expect([...seen].sort()).toEqual([...PRODUCIBLE_COMPARE["compare_quantity:numerals"]].sort());
  });
});

describe("Number Showdown's words", () => {
  const pair = (x: number, y: number) => showdown.find((a) => a.a === x && a.b === y) as Activity;

  it("asks Sage's question by tier and praises with the real numbers", () => {
    expect(storyFor(pair(5, 1)).ask).toBe("Look closely at the two numbers. Which number is bigger? Or are they the same? The bananas show how many.");
    expect(storyFor(pair(5, 1), "pictorial").ask).toBe("Look closely at the two numbers. Which number is bigger? Or are they the same? The dots show how many.");
    expect(storyFor(pair(5, 1), "abstract").ask).toBe("Look closely at the two numbers. Which number is bigger? Or are they the same?");
    expect(storyFor(pair(5, 1)).prop).toBe("banana"); // "Show me with bananas"
    expect(praiseFor(pair(5, 1), true)).toBe("You looked closely! 5 is bigger than 1!");
    expect(praiseFor(pair(3, 3), false, "abstract")).toBe("You kept trying! 3 and 3 are the same number!");
    // Bigger Bunch is unchanged and still ignores the tier
    const bunch = compareQuantityItems()[0];
    expect(storyFor(bunch, "abstract")).toEqual(storyFor(bunch));
  });

  it("reveals the quantities beneath on every rung, and says which is bigger only when worked", () => {
    for (const a of showdown) {
      const h = hintsFor(a);
      for (const step of ["nudge", "strategy", "narrowed", "worked"] as const) expect(h[step].highlight, `${a.id} ${step}`).toEqual(REVEAL_QUANTITIES);
      for (const step of ["nudge", "strategy", "narrowed"] as const) expect(`${h[step].speech} ${h[step].caption}`, `${a.id} ${step}`).not.toMatch(/\d/);
      expect(h.worked.workedExample?.steps.at(-1)).toBe("Now you try.");
    }
    expect(hintsFor(pair(5, 1)).worked.speech).toBe("Watch: I count 1, then on to 5. 5 comes later, so 5 is bigger. Now you try.");
    expect(hintsFor(pair(3, 3)).worked.caption).toBe("3 and 3 are the same. Now you try!");
  });

  it("corrects on the numeral cards in words about numbers, never bunches or lining things up", () => {
    for (const tag of PRODUCIBLE_COMPARE["compare_quantity:numerals"]) {
      const c = CORRECTIONS[tag];
      expect(c, tag).toBeDefined();
      expect(`${c.speech} ${c.caption}`.toLowerCase(), tag).not.toMatch(/\bbunch|\bline them up|\blonger\b/);
      for (const sentence of `${c.speech} ${c.caption}`.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, `${tag}: ${sentence}`).toBeLessThanOrEqual(14);
      for (const w of BANNED_CHILD_WORDS) expect(`${c.speech} ${c.caption}`.toLowerCase(), tag).not.toMatch(new RegExp(String.raw`\b${w}\b`));
    }
    // the bunch copy stays Bigger Bunch's
    expect(PRODUCIBLE_COMPARE["compare_quantity:default"]).toEqual(["compare.chose-fewer", "compare.false-equal", "compare.missed-equal"]);
  });

  it("keeps every sentence at 14 words or fewer and free of banned words", () => {
    for (const a of showdown) {
      const lines: string[] = [];
      for (const level of tiersFor(a)) lines.push(storyFor(a, level).ask, praiseFor(a, true, level), praiseFor(a, false, level));
      for (const h of Object.values(hintsFor(a))) lines.push(h.speech, h.caption, ...(h.workedExample?.steps ?? []));
      for (const text of lines) {
        for (const sentence of text.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, `${a.id}: ${sentence}`).toBeLessThanOrEqual(14);
        for (const w of BANNED_CHILD_WORDS) expect(text.toLowerCase(), a.id).not.toMatch(new RegExp(String.raw`\b${w}\b`));
      }
    }
  });
});
