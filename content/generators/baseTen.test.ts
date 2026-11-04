import { describe, it, expect } from "vitest";
import { baseTenItems, baseTenVariants, BASE_TEN_KIND_META } from "./baseTen";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";
import { CONTENT, checkId, checkKind } from "../index";
import { ITEM_FLOOR } from "../kinds";
import { hintsFor } from "../hintLibrary";
import { rangeBand, tiersFor } from "../../core/kind";
import type { Activity, ActivityOf } from "../../core/types";
import { PRODUCIBLE_BASE_TEN } from "../../player/diagnosers/baseTen";
import { CORRECTIONS } from "../misconceptions"; // each tag's spoken correction and caption
import { gradeAnswer, type Answer } from "../../player/kernel";
import { abstractHint, abstractSentence, answerFromEntry, sentenceText } from "../../manipulatives/abstractSentence";
import { praiseFor, storyFor } from "../../game/story";
import { regionOf } from "../../game/guides";
import { BANNED_CHILD_WORDS } from "../../story/terms";

describe("generators", () => {
  it("baseTenItems cover two-digit values and are valid", () => {
    const items = baseTenItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "base_ten_compose") {
        expect(item.value).toBeGreaterThanOrEqual(11);
        expect(item.value).toBeLessThanOrEqual(99);
      }
    }
  });
});

const bundles = baseTenVariants() as ActivityOf<"base_ten_compose">[];

describe("Bamboo Bundler (#52)", () => {
  it("ships 24 items, 10 to 33, easiest first: one bundle, then two and three", () => {
    expect(BASE_TEN_KIND_META["base_ten_compose:bundle"].pending).toBeUndefined();
    expect(bundles.length).toBeGreaterThanOrEqual(ITEM_FLOOR);
    expect(bundles.map((a) => a.value)).toEqual(Array.from({ length: 24 }, (_, i) => 10 + i));
    const bands = bundles.map(rangeBand);
    for (let i = 1; i < bands.length; i++) expect(bands[i]).toBeGreaterThanOrEqual(bands[i - 1]);
    expect(bundles[0].cpa).toBe("concrete");
  });

  it("are valid rows: bundle ids, the kind's tags, a tray of loose ones only with a few to spare", () => {
    assertAllValid(bundles);
    assertUniqueIds(bundles);
    assertMisconceptionTags(bundles);
    for (const a of bundles) {
      expect(() => checkKind(a)).not.toThrow();
      expect(() => checkId(a)).not.toThrow();
      expect(a.id).toBe(`base_ten_compose:bundle-${a.value}`);
      expect(a.variant).toBe("bundle");
      expect(a.supply?.rods, a.id).toBe(0);
      const spare = (a.supply?.units ?? 0) - a.value;
      expect(spare, a.id).toBeGreaterThanOrEqual(3);
      expect(spare, a.id).toBeLessThanOrEqual(6);
    }
    expect(new Set(bundles.map((a) => (a.supply?.units ?? 0) - a.value)).size).toBeGreaterThan(1); // the spare count varies
  });

  it("homes the teens on place_value.teen and twenty to 33 on two_digit, both at Tower Cliffs", () => {
    for (const a of bundles) {
      expect(a.skills, a.id).toEqual([a.value < 20 ? "place_value.teen" : "place_value.two_digit"]);
      expect(regionOf(a), a.id).toBe("place_valley");
    }
  });

  it("are the bundle items CONTENT serves, after every legacy item", () => {
    expect(CONTENT.filter((a) => a.type === "base_ten_compose" && a.variant === "bundle").map((a) => a.id)).toEqual(bundles.map((a) => a.id));
  });
});

describe("Bamboo Bundler's grading and diagnosis", () => {
  const compose = (tens: number, ones: number): Answer => ({ kind: "compose", tens, ones });
  const b23 = bundles.find((a) => a.value === 23) as Activity;

  it("accepts every mix of tens and ones that makes the number, and nothing else", () => {
    for (const [tens, ones] of [[2, 3], [1, 13], [0, 23]]) expect(gradeAnswer(b23, compose(tens, ones)).correct, `${tens}+${ones}`).toBe(true);
    for (const [tens, ones] of [[2, 4], [3, 2], [3, 3], [0, 0]]) expect(gradeAnswer(b23, compose(tens, ones)).correct, `${tens}+${ones}`).toBe(false);
  });

  it("names a miscounted bundle, miscounted loose sticks, and swapped digits typed on the pad", () => {
    // In the kind's own words (tens, ones left over), never the legacy board's long sticks and singles.
    expect(gradeAnswer(b23, compose(1, 3)).misconceptionTag).toBe("baseten.bundle-miscounted-tens");
    expect(gradeAnswer(b23, compose(2, 2)).misconceptionTag).toBe("baseten.bundle-miscounted-ones");
    expect(gradeAnswer(b23, answerFromEntry(b23, 32)).misconceptionTag).toBe("baseten.bundle-tens-ones-swapped");
    expect(gradeAnswer(b23, compose(3, 2)).misconceptionTag).toBe("baseten.bundle-tens-ones-swapped"); // swapped on the mat too
    for (const tag of PRODUCIBLE_BASE_TEN["base_ten_compose:bundle"]) {
      const words = `${CORRECTIONS[tag].speech} ${CORRECTIONS[tag].caption}`.toLowerCase();
      expect(words, tag).not.toMatch(/single|long stick/); // the hints' words, at both tiers
    }
  });

  it("reaches every tag the kind declares from some wrong answer", () => {
    const seen = new Set<string>();
    for (const a of bundles) {
      for (let tens = 0; tens <= 4; tens++) {
        for (let ones = 0; ones <= 9; ones++) {
          const tag = gradeAnswer(a, compose(tens, ones)).misconceptionTag;
          if (tag !== undefined) seen.add(tag);
        }
      }
    }
    expect([...seen].sort()).toEqual([...PRODUCIBLE_BASE_TEN["base_ten_compose:bundle"]].sort());
  });
});

describe("Bamboo Bundler's words and sentence", () => {
  const at = (value: number) => bundles.find((a) => a.value === value) as Activity;

  it("writes the pad sentence as a 10 for each bundle, then the loose ones, and counts by tens", () => {
    expect(sentenceText(abstractSentence(at(23)))).toBe("10 + 10 + 3 = ?");
    expect(sentenceText(abstractSentence(at(10)))).toBe("10 + 0 = ?");
    expect(sentenceText(abstractSentence(at(30)))).toBe("10 + 10 + 10 + 0 = ?");
    expect(abstractSentence(at(33)).maxDigits).toBe(2);
    const strategy = abstractHint(at(23), hintsFor(at(23)).strategy);
    expect(strategy.caption).toBe("Count on by tens for the tens, then count on the ones.");
    expect(abstractHint(at(23), hintsFor(at(23)).worked).caption).toBe("10 + 10 + 3 = 23. Now you try!");
  });

  it("asks Atlas's favour in the kind's own pieces, and praises the bundles with the real numbers", () => {
    expect(storyFor(at(13)).ask).toBe("Let's make 13 with loose bamboo sticks together. Ten sticks tie into one bundle.");
    expect(storyFor(at(13), "pictorial").ask).toBe("Let's build 13 with single squares. Ten squares join into one stick of ten.");
    expect(storyFor(at(13)).prop).toBe("cane");
    expect(praiseFor(at(23), true)).toBe("Steady work! 2 bundles of ten and 3 loose sticks make 23!");
    expect(praiseFor(at(11), false)).toBe("You kept trying! 1 bundle of ten and 1 loose stick make 11!");
    expect(praiseFor(at(20), true)).toBe("Steady work! 2 bundles of ten make 20!");
    expect(praiseFor(at(10), true, "pictorial")).toBe("Steady work! 1 stick of ten makes 10!");
    expect(praiseFor(at(23), true, "abstract")).toBe("Steady work! You found the missing number: 10 + 10 + 3 = 23!");
  });

  it("hints that ten ones make one ten, and says the tens and ones only on the worked rung", () => {
    const h = hintsFor(at(23));
    expect(h.nudge.speech).toBe("Make 23 with loose ones. Ten ones make one ten.");
    expect(h.narrowed.highlight).toEqual({ kind: "pulse-snap", snapId: "place-value-mat" });
    for (const step of ["nudge", "strategy", "narrowed"] as const) expect(`${h[step].speech} ${h[step].caption}`).not.toMatch(/2 tens|3 ones/);
    expect(h.worked.speech).toBe("Watch: I count ten ones in, and they make one ten. I make 2 tens, with 3 ones left over. That is 23. Now you try.");
    expect(h.worked.workedExample?.steps.at(-1)).toBe("Now you try.");
  });

  it("says ones and tens on every rung, never one tier's pieces, so one ladder fits both boards", () => {
    for (const a of bundles) {
      for (const h of Object.values(hintsFor(a))) {
        const text = [h.speech, h.caption, ...(h.workedExample?.steps ?? [])].join(" ").toLowerCase();
        expect(text, a.id).not.toMatch(/\b(singles?|long sticks?|sticks?|bundles?|squares?|bamboo)\b/);
        expect(text, a.id).toMatch(/\bones?\b/);
      }
    }
  });

  it("keeps every sentence at 14 words or fewer and free of banned words, at every tier and rung", () => {
    for (const a of bundles) {
      const lines: string[] = [];
      for (const level of tiersFor(a)) lines.push(storyFor(a, level).ask, praiseFor(a, true, level), praiseFor(a, false, level));
      for (const h of Object.values(hintsFor(a))) {
        lines.push(h.speech, h.caption, ...(h.workedExample?.steps ?? []));
        const onPad = abstractHint(a, h);
        lines.push(onPad.speech, onPad.caption);
      }
      for (const text of lines) {
        for (const sentence of text.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, `${a.id}: ${sentence}`).toBeLessThanOrEqual(14);
        for (const w of BANNED_CHILD_WORDS) expect(text.toLowerCase(), a.id).not.toMatch(new RegExp(String.raw`\b${w}\b`));
      }
    }
  });
});
