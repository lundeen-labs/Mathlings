import { describe, it, expect } from "vitest";
import { makeTenItems, makeTenVariants } from "./makeTen";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";
import type { ActivityOf, CpaLevel } from "../../core/types";
import { checkId, checkKind } from "../index";
import { ITEM_FLOOR } from "../kinds";
import { CORRECTIONS } from "../misconceptions";
import { hintsFor } from "../hintLibrary";
import { diagnoseMakeTen, PRODUCIBLE_MAKE_TEN } from "../../player/diagnosers/makeTen";
import { diagnose } from "../../player/diagnose";
import { anotherWay, answerKey, gradeAnswer, type Answer } from "../../player/kernel";
import { praiseFor, storyFor } from "../../game/story";
import { kindKey, tiersFor, rangeBand } from "../../core/kind";
import { BANNED_CHILD_WORDS } from "../../story/terms";
import { makeTenAnswer, makeTenSentence } from "../../manipulatives/sentences/makeTen";
import { text } from "../../manipulatives/sentences/testHelpers";

type MakeTen = ActivityOf<"make_ten">;
const variants = makeTenVariants() as MakeTen[];
const hidden = variants.filter((a) => a.variant === "hidden");
const spill = variants.filter((a) => a.variant === "spill");

describe("generators", () => {
  it("makeTenItems covers addends 1..9, all valid, unique ids", () => {
    const items = makeTenItems();
    expect(items).toHaveLength(9);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
  });
});

describe("Under the Leaf and Coconut Spill items", () => {
  it("give each kind at least the item floor, valid payloads, unique ids and their kind's tags", () => {
    expect(hidden.length).toBeGreaterThanOrEqual(ITEM_FLOOR);
    expect(spill.length).toBeGreaterThanOrEqual(ITEM_FLOOR);
    expect(variants.length).toBe(hidden.length + spill.length);
    assertAllValid(variants);
    assertUniqueIds([...makeTenItems(), ...variants]);
    assertMisconceptionTags(variants);
    for (const item of variants) {
      expect(() => checkKind(item), item.id).not.toThrow();
      expect(() => checkId(item), item.id).not.toThrow();
    }
  });

  it("cover every whole and part: Under the Leaf wholes 2..10, Coconut Spill wholes 4..10 (a whole below 4 has one split only)", () => {
    expect(hidden).toHaveLength(45); // 1 + 2 + ... + 9 hidden parts
    expect(spill).toHaveLength(42); // 3 + 4 + ... + 9 shown splits
    for (const a of hidden) {
      expect(a.id).toBe(`make_ten:hidden-${a.whole}-${a.addend}`);
      expect(a.addend).toBeLessThan(a.whole ?? 0);
    }
    for (const a of spill) {
      expect(a.id).toBe(`make_ten:spill-${a.whole}-${a.addend}`);
      expect(a.whole).toBeGreaterThanOrEqual(4);
    }
  });

  it("order each kind easiest first: by whole, then (Under the Leaf) by the size of the hidden part", () => {
    const key = (a: MakeTen) => [a.whole ?? 10, a.variant === "hidden" ? answerKey(a) : a.addend];
    for (const list of [hidden, spill]) {
      for (let i = 1; i < list.length; i++) {
        const [w0, p0] = key(list[i - 1]);
        const [w1, p1] = key(list[i]);
        expect(w1 > w0 || (w1 === w0 && p1 > p0), `${list[i - 1].id} before ${list[i].id}`).toBe(true);
      }
      // the range band never steps back down either
      for (let i = 1; i < list.length; i++) expect(rangeBand(list[i])).toBeGreaterThanOrEqual(rangeBand(list[i - 1]));
    }
  });

  it("home every item at number bonds, and tag Under the Leaf's wholes of ten with making ten too (home skill first)", () => {
    for (const a of variants) {
      expect(a.skills[0], a.id).toBe("operations.number_bonds_10");
      // a spill finds no complement, so even its wholes of ten are no evidence of making ten
      const makesTen = a.whole === 10 && a.variant === "hidden";
      expect(a.skills, a.id).toEqual(makesTen ? ["operations.number_bonds_10", "fluency.make_ten"] : ["operations.number_bonds_10"]);
    }
    expect(variants.filter((a) => a.whole === 10)).toHaveLength(9 + 9);
  });

  it("author each item at a tier its kind draws, small wholes concrete: Under the Leaf C/P/A, Coconut Spill C/P", () => {
    for (const a of variants) expect(tiersFor(a), a.id).toContain(a.cpa);
    expect(tiersFor(hidden[0])).toEqual(["concrete", "pictorial", "abstract"]);
    expect(tiersFor(spill[0])).toEqual(["concrete", "pictorial"]);
    expect(new Set(hidden.map((a) => a.cpa))).toEqual(new Set(["concrete", "pictorial"]));
    expect(new Set(spill.map((a) => a.cpa))).toEqual(new Set(["concrete", "pictorial"]));
  });

  it("always leave a new way to split a spill's whole", () => {
    for (const a of spill) {
      const [p, q] = anotherWay(a);
      expect(p + q, a.id).toBe(a.whole);
      expect([p, q], a.id).not.toContain(a.addend);
    }
  });
});

/** Every sentence of a line (split after . ! ?). */
const sentences = (line: string) => line.split(/(?<=[.!?])\s+/).filter((s) => s.trim() !== "");
/** Matches `n` said as a whole number (String.raw keeps `\b` a word boundary). */
const saysNumber = (n: number) => new RegExp(String.raw`\b${n}\b`);

describe("the number-bond kinds' copy", () => {
  const levels = (a: MakeTen): CpaLevel[] => [...tiersFor(a)];
  const spoken = (a: MakeTen): string[] => [
    ...levels(a).flatMap((level) => [storyFor(a, level).ask, praiseFor(a, true, level), praiseFor(a, false, level)]),
    ...Object.values(hintsFor(a)).flatMap((h) => [h.speech, h.caption, ...(h.workedExample?.steps ?? [])]),
  ];
  /** Every correction a child can meet on these two kinds: one per tag they declare. */
  const bondCorrections = [...new Set([...PRODUCIBLE_MAKE_TEN["make_ten:hidden"], ...PRODUCIBLE_MAKE_TEN["make_ten:spill"]])].map((tag) => CORRECTIONS[tag]);
  /** Words in a caption, as the architecture's caption rule counts them (a dash or a sign is no word). */
  const words = (line: string) => line.replace(/[—–]/g, " ").split(/\s+/).filter((w) => /\w/.test(w)).length;

  it("keeps every sentence to 14 words, with none of the banned words", () => {
    expect(bondCorrections.every((c) => c.tag.startsWith("bond."))).toBe(true);
    const lines = [...variants.flatMap(spoken), ...bondCorrections.flatMap((c) => [c.speech, c.caption])];
    for (const line of lines) {
      for (const sentence of sentences(line)) expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(14);
      for (const banned of BANNED_CHILD_WORDS) expect(line.toLowerCase(), line).not.toMatch(new RegExp(String.raw`\b${banned}\b`));
    }
  });

  it("keeps every hint and correction caption to 4-10 words", () => {
    const captions = [...variants.flatMap((a) => Object.values(hintsFor(a)).map((h) => h.caption)), ...bondCorrections.map((c) => c.caption)];
    for (const caption of new Set(captions)) {
      expect(words(caption), caption).toBeGreaterThanOrEqual(4);
      expect(words(caption), caption).toBeLessThanOrEqual(10);
    }
  });

  it("never says ten unless the whole is ten (the make-ten copy is not reused)", () => {
    for (const a of variants.filter((v) => v.whole !== 10)) {
      for (const line of spoken(a)) expect(line.toLowerCase(), `${a.id}: ${line}`).not.toMatch(/\bten\b|\b10\b/);
    }
    for (const c of bondCorrections) expect(`${c.speech} ${c.caption}`.toLowerCase(), c.tag).not.toMatch(/\bten\b|\b10\b/);
  });

  it("names the item's own whole in the ask, and the shown part and its partner in Under the Leaf's praise", () => {
    const a = hidden.find((h) => h.id === "make_ten:hidden-8-5");
    if (!a) throw new Error("make_ten:hidden-8-5 is gone");
    expect(storyFor(a, "concrete").ask).toBe("Mmm, slowly. I have 8 bananas in all. How many hide under the leaf? Put that many on it!");
    expect(storyFor(a, "pictorial").ask).toBe("8 dots in all. How many are under the leaf? Put that many dots on it.");
    expect(praiseFor(a, true)).toBe("You took your time! 5 and 3 make 8!");
    expect(praiseFor(a, true, "abstract")).toBe("You took your time! You found the missing number: 8 = 5 + 3!");
    const s = spill.find((v) => v.id === "make_ten:spill-7-3");
    if (!s) throw new Error("make_ten:spill-7-3 is gone");
    expect(storyFor(s, "concrete").ask).toBe("Mmm, slowly. 7 coconuts sit in my two shells. Move some to make 7 a new way!");
    expect(praiseFor(s, false)).toBe("You kept trying! You found a new way to make 7!");
  });

  it("gives every item four rungs, and says the missing part only on the worked rung", () => {
    for (const a of variants) {
      const h = hintsFor(a);
      for (const step of ["nudge", "strategy", "narrowed"] as const) {
        const said = `${h[step].speech} ${h[step].caption}`;
        if (a.variant === "hidden") expect(said, `${a.id} ${step}`).not.toMatch(saysNumber(answerKey(a)));
        // A spill's early rungs name no part at all, only the whole.
        else expect(said.replaceAll(new RegExp(String.raw`\b${a.whole}\b`, "g"), ""), `${a.id} ${step}`).not.toMatch(/\d/);
      }
      expect(h.worked.workedExample?.steps.at(-1)).toBe("Now you try.");
      const [p, q] = a.variant === "spill" ? anotherWay(a) : [a.addend, answerKey(a)];
      expect(h.worked.caption, a.id).toBe(`${p} and ${q} make ${a.whole}${a.variant === "spill" ? " too" : ""}. Now you try!`);
    }
  });

  it("rings the leaf, or the shell the worked way takes a coconut from, on the narrowed rung", () => {
    const leaf = hintsFor(hidden[0]).narrowed.highlight;
    expect(leaf).toEqual({ kind: "pulse-snap", snapId: "leaf" });
    for (const a of spill) {
      const [left] = anotherWay(a);
      expect(hintsFor(a).narrowed.highlight, a.id).toEqual({ kind: "pulse-snap", snapId: left < a.addend ? "shell-left" : "shell-right" });
    }
  });

  it("rings a zone on every rung that says something glows", () => {
    let glowing = 0;
    for (const a of variants) {
      for (const h of Object.values(hintsFor(a))) {
        const said = [h.speech, h.caption, ...(h.workedExample?.steps ?? [])].join(" ");
        if (!/\bglow/i.test(said)) continue;
        glowing += 1;
        expect(h.highlight, `${a.id} ${h.step}`).toBeDefined();
      }
    }
    expect(glowing).toBe(variants.length); // each item's narrowed rung
  });

  it("maps every tag the two kinds declare to a correction", () => {
    for (const tag of [...PRODUCIBLE_MAKE_TEN["make_ten:hidden"], ...PRODUCIBLE_MAKE_TEN["make_ten:spill"]]) expect(CORRECTIONS[tag], tag).toBeDefined();
  });
});

// ---- the diagnoser on the two kinds (the default kind's table is player/diagnosers/makeTen.test.ts) ----

const probe = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };
const leaf = (whole: number, addend: number): MakeTen => ({ ...probe, id: `make_ten:hidden-${whole}-${addend}`, type: "make_ten", variant: "hidden", whole, addend });
const shells = (whole: number, addend: number): MakeTen => ({ ...probe, id: `make_ten:spill-${whole}-${addend}`, type: "make_ten", variant: "spill", whole, addend });

interface Row {
  name: string;
  activity: MakeTen;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // Under the Leaf: 8 in all, 5 in sight, 3 hiding
  ...(
    [
      ["the whole taken for the hidden part (answered 8)", 8, "bond.part-as-whole"],
      ["the part in sight said again (answered 5)", 5, "bond.repeated-part"],
      ["one too many (answered 4)", 4, "bond.off-by-one"],
      ["one too few (answered 2)", 2, "bond.off-by-one"],
      ["so many that the parts pass the whole (answered 6)", 6, "bond.parts-exceed-whole"],
      ["more than the whole (answered 9)", 9, "bond.parts-exceed-whole"],
      ["none on the leaf (answered 0)", 0, undefined],
    ] as const
  ).map(([what, value, expected]): Row => ({ name: `under the leaf: ${what}`, activity: leaf(8, 5), answer: { kind: "count", value }, expected })),
  {
    name: "under the leaf: the part in sight beats the off-by-one it also is (5 in all, 3 in sight, answered 3)",
    activity: leaf(5, 3),
    answer: { kind: "count", value: 3 },
    expected: "bond.repeated-part",
  },
  {
    name: "under the leaf: never the make-ten tags, even for a whole of ten (answered 10)",
    activity: leaf(10, 6),
    answer: { kind: "count", value: 10 },
    expected: "bond.part-as-whole",
  },
  // Coconut Spill: 7 in all, shown 3 and 4
  ...(
    [
      ["the shown split again", [3, 4], "bond.repeated-split"],
      ["the shown split turned round", [4, 3], "bond.repeated-split"],
      ["every coconut in the left shell", [7, 0], "bond.part-as-whole"],
      ["every coconut in the right shell", [0, 7], "bond.part-as-whole"],
      ["one coconut left on the sand", [2, 4], "bond.left-out"],
      ["several coconuts left on the sand", [1, 2], "bond.left-out"],
      ["every coconut on the sand", [0, 0], "bond.left-out"],
      ["one shell empty and some on the sand", [5, 0], "bond.left-out"],
      ["never a count slip, even one short of the whole", [3, 3], "bond.left-out"],
      ["a negative part (the board cannot)", [-1, 8], undefined],
      ["more coconuts than there are (the board cannot)", [5, 5], undefined],
      ["three parts", [1, 2, 4], undefined],
    ] as const
  ).map(([what, parts, expected]): Row => ({ name: `coconut spill: ${what}`, activity: shells(7, 3), answer: { kind: "partition", parts: [...parts] }, expected })),
  { name: "coconut spill: a count is not a split, so it gets no tag", activity: shells(7, 3), answer: { kind: "count", value: 3 }, expected: undefined },
];

describe("diagnosing Under the Leaf and Coconut Spill", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseMakeTen(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
      if (row.expected) expect(PRODUCIBLE_MAKE_TEN[kindKey(row.activity)], row.name).toContain(row.expected);
    });
  }

  it("reaches every tag the two kinds declare (each one has a row above)", () => {
    for (const kind of ["make_ten:hidden", "make_ten:spill"] as const) {
      const reached = new Set(rows.filter((r) => kindKey(r.activity) === kind).map((r) => r.expected));
      for (const tag of PRODUCIBLE_MAKE_TEN[kind]) expect(reached.has(tag), `${kind} ${tag}`).toBe(true);
    }
  });
});

describe("the two kinds' number sentences", () => {
  it("Under the Leaf: whole = part in sight + ?, never = 10 for another whole", () => {
    const a = leaf(8, 5);
    expect(text(makeTenSentence(a).tokens)).toBe("8 = 5 + ?");
    expect(makeTenSentence(a).strategy).toBeUndefined(); // the generic rule counts on from 5 to 8
    for (const item of hidden) {
      const sentence = text(makeTenSentence(item).tokens);
      expect(sentence, item.id).toBe(`${item.whole} = ${item.addend} + ?`);
      if (item.whole !== 10) expect(sentence, item.id).not.toMatch(/\b10\b/);
    }
  });

  it("Coconut Spill (never on the pad): its box is the key's left shell, and a typed number commits that split", () => {
    const a = shells(7, 3);
    expect(text(makeTenSentence(a).tokens)).toBe("7 = ? + 5"); // the worked way is 2 and 5
    expect(makeTenAnswer(a, 2)).toEqual({ kind: "partition", parts: [2, 5] });
    expect(gradeAnswer(a, makeTenAnswer(a, 2)).correct).toBe(true);
    expect(gradeAnswer(a, makeTenAnswer(a, 3)).correct).toBe(false); // the shown split
  });
});
