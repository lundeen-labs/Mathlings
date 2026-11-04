import { describe, it, expect } from "vitest";
import { numberLineJumpItems, numberLineVariants, NUMBER_LINE_KIND_META } from "./numberLine";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";
import { ITEM_FLOOR } from "../kinds";
import { CONTENT, checkId, checkKind } from "../index";
import { CORRECTIONS } from "../misconceptions";
import { hintsFor } from "../hintLibrary";
import { kindKey, rangeBand, tiersFor } from "../../core/kind";
import type { Activity, ActivityOf } from "../../core/types";
import { diagnose } from "../../player/diagnose";
import { diagnoseNumberLine, PRODUCIBLE_NUMBER_LINE } from "../../player/diagnosers/numberLine";
import { gradeAnswer, type Answer } from "../../player/kernel";
import { asNumberLine } from "../../manipulatives/numberLineLayout";
import { abstractHint, abstractSentence, correctEntry, sentenceText } from "../../manipulatives/abstractSentence";
import { praiseFor, storyFor } from "../../game/story";
import { BANNED_CHILD_WORDS } from "../../story/terms";

describe("generators", () => {
  it("numberLineJumpItems covers targets 1..10 with various start points", () => {
    const items = numberLineJumpItems();
    expect(items).toHaveLength(59);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "number_line_jump") {
        expect(item.start).toBeGreaterThanOrEqual(0);
        expect(item.target).toBeGreaterThanOrEqual(0);
        expect(item.target).toBeLessThanOrEqual(10);
        expect(item.skills).toContain("number_sense.count");
      }
    }
  });
});

const lines = numberLineVariants() as ActivityOf<"number_line_jump">[];
const ofVariant = (variant: string) => lines.filter((a) => a.variant === variant);

describe("the number line's Wave 1a kinds", () => {
  it("are all shipped (no pending flag), each with at least the item floor", () => {
    for (const variant of ["count_on_from", "decades", "count_back"] as const) {
      expect(NUMBER_LINE_KIND_META[`number_line_jump:${variant}`].pending, variant).toBeUndefined();
      expect(ofVariant(variant).length, variant).toBeGreaterThanOrEqual(ITEM_FLOOR);
    }
    expect(lines.every((a) => a.type === "number_line_jump" && a.variant !== undefined)).toBe(true);
  });

  it("are valid rows with their kind's tags, unique ids of the form type:variant-start-target", () => {
    assertAllValid(lines);
    assertUniqueIds(lines);
    assertMisconceptionTags(lines);
    for (const a of lines) {
      expect(() => checkKind(a)).not.toThrow();
      expect(() => checkId(a)).not.toThrow();
      expect(a.id).toBe(`number_line_jump:${a.variant}-${a.start}-${a.target}`);
      expect(a.step).toBe(a.target - a.start); // the Godot parity test pins it
    }
  });

  it("homes every counting line on count_sequence, its first skill (Banana Grove)", () => {
    for (const a of lines) expect(a.skills[0], a.id).toBe("number_sense.count_sequence");
    for (const a of ofVariant("count_back")) {
      // only a count back of one is "one less"; counting back two or three is number order alone
      expect(a.skills, a.id).toEqual(a.step === -1 ? ["number_sense.count_sequence", "number_sense.one_more_less"] : ["number_sense.count_sequence"]);
    }
  });

  it("Start Here counts on 1 to 3 from 6 or more, to 20 at most", () => {
    for (const a of ofVariant("count_on_from")) {
      expect(a.start, a.id).toBeGreaterThanOrEqual(6);
      expect(a.target - a.start, a.id).toBeGreaterThanOrEqual(1);
      expect(a.target - a.start, a.id).toBeLessThanOrEqual(3);
      expect(a.target, a.id).toBeLessThanOrEqual(20);
      expect(a.interval, a.id).toBeUndefined();
    }
  });

  it("Vine Climb by Tens has a knot every ten, starting and landing on knots, at most 100", () => {
    for (const a of ofVariant("decades")) {
      expect(a.interval, a.id).toBe(10);
      expect(a.start % 10, a.id).toBe(0);
      expect(a.target % 10, a.id).toBe(0);
      expect(a.target, a.id).toBeGreaterThan(a.start);
      expect(a.target, a.id).toBeLessThanOrEqual(100);
      expect(a.target - a.start, a.id).toBeGreaterThanOrEqual(10);
    }
    // the tens sequence to 100 is reached, both from 0 and from a ten
    expect(ofVariant("decades").some((a) => a.start === 0 && a.target === 100)).toBe(true);
  });

  it("Coconut Countdown counts back 1 to 3 from 11 to 20", () => {
    const starts = new Set<number>();
    for (const a of ofVariant("count_back")) {
      expect(a.start, a.id).toBeGreaterThanOrEqual(11);
      expect(a.start, a.id).toBeLessThanOrEqual(20);
      expect(a.start - a.target, a.id).toBeGreaterThanOrEqual(1);
      expect(a.start - a.target, a.id).toBeLessThanOrEqual(3);
      starts.add(a.start);
    }
    expect([...starts].sort((x, y) => x - y)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  });

  it("orders each kind easiest first: no item sits in a smaller range band than one before it, and the first hop is the shortest", () => {
    for (const variant of ["count_on_from", "decades", "count_back"]) {
      const items = ofVariant(variant);
      const bands = items.map(rangeBand);
      for (let i = 1; i < bands.length; i++) expect(bands[i], items[i].id).toBeGreaterThanOrEqual(bands[i - 1]);
      const hop = (a: ActivityOf<"number_line_jump">) => Math.abs(a.target - a.start) / (a.interval ?? 1);
      expect(hop(items[0]), variant).toBe(Math.min(...items.map(hop)));
    }
    // Coconut Countdown says one less first, for every start, before counting back two or three.
    const back = ofVariant("count_back").map((a) => a.start - a.target);
    expect(back.slice(0, 10)).toEqual(Array(10).fill(1));
  });

  it("never ends a counting-on line on its answer, but on its band: Start Here at 20, Vine Climb at 100", () => {
    for (const a of ofVariant("count_on_from")) expect(asNumberLine(a).max, a.id).toBe(20);
    for (const a of ofVariant("decades")) expect(asNumberLine(a).max, a.id).toBe(100);
    // only the items whose answer is the band's own end still land on the last tick
    const onLastTick = lines.filter((a) => a.variant !== "count_back" && asNumberLine(a).max === a.target).map((a) => a.id);
    expect(onLastTick.sort()).toEqual(
      [
        "number_line_jump:count_on_from-17-20",
        "number_line_jump:decades-0-100",
        "number_line_jump:decades-70-100",
        "number_line_jump:decades-80-100",
      ].sort(),
    );
    // Coconut Countdown's line ends on the start it was given (contract: max(10, start, target)), never the answer
    for (const a of ofVariant("count_back")) expect(asNumberLine(a).max, a.id).toBe(a.start);
  });

  it("starts each kind's ladder on a concrete board", () => {
    for (const variant of ["count_on_from", "decades", "count_back"]) expect(ofVariant(variant)[0].cpa, variant).toBe("concrete");
    for (const a of lines) expect(kindKey(a)).toBe(`number_line_jump:${a.variant}`);
  });

  it("are the counting lines CONTENT serves, in this order, after every legacy item", () => {
    const served = CONTENT.filter((a) => a.type === "number_line_jump" && a.variant !== undefined && a.variant !== "leap");
    expect(served.map((a) => a.id)).toEqual(lines.map((a) => a.id));
  });
});

// ---- diagnosis ----------------------------------------------------------------------------------

const line = (variant: "count_on_from" | "decades" | "count_back", start: number, target: number): ActivityOf<"number_line_jump"> => ({
  id: "probe",
  type: "number_line_jump",
  variant,
  start,
  target,
  step: target - start,
  ...(variant === "decades" ? { interval: 10 as const } : {}),
  skills: ["number_sense.count_sequence"],
  cpa: "concrete",
  promptAudio: "p",
});
const at = (value: number): Answer => ({ kind: "position", value });

describe("diagnosing the counting lines", () => {
  const rows: [string, ActivityOf<"number_line_jump">, number, string | undefined][] = [
    ["Start Here: counted the 3 hops from the start of the line, landed on 3", line("count_on_from", 7, 10), 3, "count.restarted-at-one"],
    ["Start Here: put the marker on 1 and hopped 3, landed on 4", line("count_on_from", 7, 10), 4, "count.restarted-at-one"],
    ["Start Here: one past the landing is a slip of one", line("count_on_from", 7, 9), 10, "numberline.off-by-one"],
    ["Start Here: moved back, but not to the hop count", line("count_on_from", 7, 10), 6, "numberline.wrong-direction"],
    ["Start Here: left on the start", line("count_on_from", 12, 14), 12, "numberline.didnt-move"],
    ["Start Here: past the landing by more than one names no misconception", line("count_on_from", 6, 7), 10, undefined],
    ["Vine Climb: stopped a ten short", line("decades", 20, 50), 40, "skip.lost-place"],
    ["Vine Climb: two tens short is still losing count", line("decades", 0, 50), 30, "skip.lost-place"],
    ["Vine Climb: a ten past (typed on the pad)", line("decades", 20, 50), 60, "skip.lost-place"],
    ["Vine Climb: climbed down from the start", line("decades", 20, 50), 10, "numberline.wrong-direction"],
    ["Vine Climb: left on the start", line("decades", 0, 30), 0, "skip.didnt-move"],
    ["Vine Climb: a number between the knots (typed on the pad) names none", line("decades", 0, 30), 31, undefined],
    ["Coconut Countdown: one short of the landing", line("count_back", 15, 12), 13, "numberline.off-by-one"],
    ["Coconut Countdown: one past the landing", line("count_back", 15, 12), 11, "numberline.off-by-one"],
    ["Coconut Countdown: left on the start", line("count_back", 15, 12), 15, "numberline.didnt-move"],
    ["Coconut Countdown: adding, typed on the pad past the line's end, is not its kind's tag", line("count_back", 15, 12), 18, undefined],
  ];
  for (const [name, activity, value, expected] of rows) {
    it(name, () => {
      expect(diagnoseNumberLine(activity, at(value))).toBe(expected);
      expect(diagnose(activity, at(value))).toBe(expected); // the dispatcher agrees
      expect(gradeAnswer(activity, at(value))).toEqual({ correct: false, ...(expected ? { misconceptionTag: expected } : {}) });
      if (expected) expect(PRODUCIBLE_NUMBER_LINE[kindKey(activity)]).toContain(expected);
    });
  }

  it("reaches every tag a counting line declares from a landing on its own line, and no other", () => {
    for (const variant of ["count_on_from", "decades", "count_back"] as const) {
      const seen = new Set<string>();
      for (const a of ofVariant(variant)) {
        const { max, interval } = asNumberLine(a);
        for (let value = 0; value <= max; value += interval) {
          const grade = gradeAnswer(a, at(value));
          expect(grade.correct, `${a.id} at ${value}`).toBe(value === a.target);
          if (grade.misconceptionTag !== undefined) seen.add(grade.misconceptionTag);
        }
      }
      expect([...seen].sort(), variant).toEqual([...PRODUCIBLE_NUMBER_LINE[`number_line_jump:${variant}`]].sort());
    }
  });

  it("gives every new tag a correction", () => {
    for (const tag of ["count.restarted-at-one", "skip.lost-place", "skip.didnt-move"]) {
      expect(CORRECTIONS[tag]?.tag, tag).toBe(tag);
      expect(CORRECTIONS[tag].speech.length, tag).toBeGreaterThan(10);
      expect(CORRECTIONS[tag].caption.length, tag).toBeGreaterThan(5);
    }
  });

  it("never tells a by-tens vine to hop one number at a time: left on the start is its own correction", () => {
    expect(PRODUCIBLE_NUMBER_LINE["number_line_jump:decades"]).not.toContain("numberline.didnt-move");
    const { speech, caption } = CORRECTIONS["skip.didnt-move"];
    expect(`${speech} ${caption}`).toMatch(/\bten\b/i);
    expect(`${speech} ${caption}`).not.toMatch(/one number|knot/i); // true on Beaker's knots and on the drawn line
  });
});

// ---- the abstract sentence ----------------------------------------------------------------------

describe("the counting lines' number sentence on the pad", () => {
  it("is start ± hops = ?, with room for the line's biggest number", () => {
    expect(sentenceText(abstractSentence(line("count_on_from", 7, 10)))).toBe("7 + 3 = ?");
    expect(sentenceText(abstractSentence(line("count_back", 15, 12)))).toBe("15 − 3 = ?");
    expect(sentenceText(abstractSentence(line("decades", 20, 50)))).toBe("20 + 30 = ?");
    expect(abstractSentence(line("decades", 0, 100)).maxDigits).toBe(3);
    // the vine runs to 100 on every item, so the pad takes any knot the board has
    expect(abstractSentence(line("decades", 20, 50)).maxDigits).toBe(3);
    expect(abstractSentence(line("count_on_from", 7, 10)).maxDigits).toBe(2);
    expect(abstractSentence(line("count_back", 20, 17)).maxDigits).toBe(2);
    for (const a of lines) expect(abstractSentence(a).maxDigits, a.id).toBe(String(asNumberLine(a).max).length);
    for (const a of lines) expect(String(correctEntry(a)).length, a.id).toBeLessThanOrEqual(abstractSentence(a).maxDigits);
  });

  it("counts the tens on Vine Climb by Tens, never forty ones, and never says the box", () => {
    const tens = line("decades", 20, 50);
    expect(abstractSentence(tens).strategy).toBe("Start at 20 and count on by tens, 3 tens in all.");
    expect(abstractSentence(line("decades", 0, 10)).strategy).toBe("Start at 0 and count on by tens, 1 ten in all.");
    const strategy = abstractHint(tens, hintsFor(tens).strategy).caption;
    expect(strategy).toBe("Start at 20 and count on by tens, 3 tens in all.");
    expect(strategy).not.toMatch(/\b50\b/);
    expect(abstractHint(tens, hintsFor(tens).worked).caption).toBe("20 + 30 = 50. Now you try!");
    // the other two keep the generic count, which counts to the box
    expect(abstractHint(line("count_on_from", 7, 10), hintsFor(line("count_on_from", 7, 10)).strategy).caption).toBe("Start at 7 and count on 3.");
    expect(abstractHint(line("count_back", 15, 12), hintsFor(line("count_back", 15, 12)).strategy).caption).toBe("Start at 15 and count back 3.");
  });
});

// ---- copy ---------------------------------------------------------------------------------------

/** Every sentence of a line is at most 14 words, and no line uses a banned word (story bible §3). */
function expectChildCopy(text: string, where: string): void {
  for (const sentence of text.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, `${where}: ${sentence}`).toBeLessThanOrEqual(14);
  for (const w of BANNED_CHILD_WORDS) expect(text.toLowerCase(), where).not.toMatch(new RegExp(String.raw`\b${w}\b`));
}

/** Every line an item can speak or show: the ask and the praise at each tier, every hint rung. */
function spokenCopy(a: Activity): string[] {
  const out: string[] = [];
  for (const level of tiersFor(a)) {
    out.push(storyFor(a, level).ask, praiseFor(a, true, level), praiseFor(a, false, level));
  }
  for (const h of Object.values(hintsFor(a))) {
    out.push(h.speech, h.caption, ...(h.workedExample?.steps ?? []));
    if (tiersFor(a).includes("abstract")) {
      const onPad = abstractHint(a, h);
      out.push(onPad.speech, onPad.caption);
    }
  }
  return out;
}

describe("the counting lines' words", () => {
  it("keep every sentence short and free of banned words, at every tier and rung", () => {
    for (const a of lines) for (const text of spokenCopy(a)) expectChildCopy(text, a.id);
    for (const tag of ["count.restarted-at-one", "skip.lost-place"]) {
      expectChildCopy(CORRECTIONS[tag].speech, tag);
      expectChildCopy(CORRECTIONS[tag].caption, tag);
    }
  });

  it("ask for the count, never the landing, and praise the counting with the real numbers", () => {
    expect(storyFor(line("count_on_from", 7, 10)).ask).toBe("Ooh! I start on vine 7, not on 1. Count on 3 more! Where do I land?");
    expect(storyFor(line("count_on_from", 7, 10), "pictorial").ask).toBe("Start at 7. Hop forward 3 more. Where does the marker land?");
    expect(storyFor(line("decades", 0, 40)).ask).toBe("Ooh! Each knot is ten more. Swing 4 times, one knot each time! Where do I land?");
    expect(storyFor(line("decades", 20, 30)).ask).toBe("Ooh! I'm on knot 20. Each knot is ten more. Swing once, to the next knot! Where do I land?");
    expect(storyFor(line("decades", 20, 50), "pictorial").ask).toBe("Each hop is ten more. Start at 20. Hop 3 times. Where does the marker land?");
    // plain words for a pre-reader: no "hop on" (to board), no idiom, no "swing 3 tens" or "hop 3 tens",
    // and no "swing over" (it can be heard as passing the knots and landing beyond them)
    for (const a of lines) {
      for (const level of tiersFor(a)) expect(storyFor(a, level).ask, a.id).not.toMatch(/\bhop on\b|\b(hop|swing) \d+ tens?\b|swing over|keep your place/i);
      for (const h of Object.values(hintsFor(a))) expect(`${h.speech} ${h.caption}`, a.id).not.toMatch(/\b(hop|swing) \d+ tens?\b|swing over/i);
    }
    expect(hintsFor(line("decades", 20, 50)).narrowed.caption).toBe("Hop 3 times from 20, ten each hop.");
    expect(CORRECTIONS["skip.lost-place"].speech).not.toMatch(/keep your place/i);
    expect(storyFor(line("count_back", 15, 12)).ask).toBe("Coconut countdown! I'm on vine 15. Count back 3! Where do I land?");
    expect(storyFor(line("count_back", 15, 12), "abstract").ask).toBe("Can you help me? What number goes in the box?");
    for (const a of lines) {
      for (const level of ["concrete", "pictorial"] as const) expect(storyFor(a, level).ask, a.id).not.toMatch(new RegExp(String.raw`\b${a.target}\b`));
    }
    expect(praiseFor(line("count_on_from", 7, 10), true)).toBe("Wow! You swung me on from 7 to 10, counting on!");
    expect(praiseFor(line("decades", 20, 50), false, "pictorial")).toBe("You kept trying! You hopped the marker from 20 to 50, counting by tens!");
    expect(praiseFor(line("count_back", 15, 12), true)).toBe("Wow! You swung me back from 15 to 12, counting back!");
    expect(praiseFor(line("count_back", 15, 12), true, "abstract")).toBe("Wow! You found the missing number: 15 − 3 = 12!");
  });

  it("say the landing only on the worked rung", () => {
    for (const a of lines) {
      const hints = hintsFor(a);
      for (const step of ["nudge", "strategy", "narrowed"] as const) {
        expect(`${hints[step].speech} ${hints[step].caption}`, `${a.id} ${step}`).not.toMatch(new RegExp(String.raw`\b${a.target}\b`));
      }
      expect(hints.worked.speech, a.id).toContain(`I land on ${a.target}.`);
      expect(hints.worked.workedExample?.steps.at(-1)).toBe("Now you try.");
      expect(hints.narrowed.highlight, a.id).toEqual({ kind: "pulse-ticks", from: Math.min(a.start, a.target), to: Math.max(a.start, a.target) });
    }
    expect(hintsFor(line("decades", 20, 50)).worked.speech).toBe("Watch: I start at 20 and count by tens. 30, 40, 50. I land on 50. Now you try.");
    expect(hintsFor(line("count_on_from", 7, 10)).nudge.speech).toBe("We start at 7, not at 1. Count on from there.");
  });
});
