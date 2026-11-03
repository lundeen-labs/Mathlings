import { describe, it, expect } from "vitest";
import { balanceEquationItems, balanceVariants } from "./balance";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";
import type { ActivityOf, CpaLevel } from "../../core/types";
import { checkId, checkKind } from "../index";
import { ITEM_FLOOR } from "../kinds";
import { CORRECTIONS } from "../misconceptions";
import { hintsFor } from "../hintLibrary";
import { PRODUCIBLE_BALANCE } from "../../player/diagnosers/balance";
import { answerKey, slotValue } from "../../player/kernel";
import { praiseFor, storyFor } from "../../game/story";
import { rangeBand, tiersFor } from "../../core/kind";
import { abstractSentence, sentenceText } from "../../manipulatives/abstractSentence";
import { BANNED_CHILD_WORDS } from "../../story/terms";

type Balance = ActivityOf<"balance_equation">;
const variants = balanceVariants() as Balance[];
const turnaround = variants.filter((a) => a.variant === "turnaround");
const anySlot = variants.filter((a) => a.variant === "any_slot");

describe("generators", () => {
  it("balanceEquationItems are valid equalities", () => {
    const items = balanceEquationItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    expect(items.length).toBe(50); // 25 addition combinations * 2 (left/right missing)
  });
});

describe("Swap Sides and Mystery Stone items", () => {
  it("give each kind at least the item floor, valid payloads, unique ids and their kind's tags", () => {
    expect(turnaround.length).toBeGreaterThanOrEqual(ITEM_FLOOR);
    expect(anySlot.length).toBeGreaterThanOrEqual(ITEM_FLOOR);
    expect(variants.length).toBe(turnaround.length + anySlot.length);
    assertAllValid(variants);
    assertUniqueIds([...balanceEquationItems(), ...variants]);
    assertMisconceptionTags(variants);
    for (const item of variants) {
      expect(() => checkKind(item), item.id).not.toThrow();
      expect(() => checkId(item), item.id).not.toThrow();
      expect(slotValue(item, "left"), item.id).toBe(slotValue(item, "right")); // balanced, the box at its key
    }
  });

  it("give Swap Sides every pair of different parts up to 10, with the box in each of its four places", () => {
    expect(turnaround).toHaveLength(40);
    expect(new Set(turnaround.map((a) => `${a.missing}-${a.unknown}`)).size).toBe(4);
    expect(abstractSentence(turnaround[0]).tokens.map((t) => (t.kind === "number" ? t.value : t.kind === "unknown" ? "?" : t.symbol)).join(" ")).toBe("1 + 2 = 2 + ?");
    for (const a of turnaround) expect(a.skills, a.id).toEqual(["equality.relation"]); // never operations.properties (contract 2.4)
  });

  it("give Mystery Stone one item per fact up to 10, the box in every operand place, with + and −", () => {
    expect(anySlot).toHaveLength(45); // 1 + 2 + ... + 9 facts x + y = s
    const shapes = new Set(anySlot.map((a) => sentenceText(abstractSentence(a)).replace(/\d+/g, "n")));
    expect(shapes).toEqual(new Set(["n + ? = n", "? + n = n", "n − ? = n", "n = n + ?", "n = ? + n", "n = n − ?", "? − n = n", "n = ? − n"]));
    for (const a of anySlot) expect(a.skills, a.id).toEqual(["equality.unknown_position"]);
  });

  it("play an unknown first number of a take-away only as the sentence, and every other item on the seesaw too", () => {
    for (const a of anySlot) {
      const side = a[a.missing];
      const minuend = typeof side !== "number" && side.op === "-" && a.unknown === "left";
      expect(tiersFor(a), a.id).toEqual(minuend ? ["abstract"] : ["concrete", "pictorial", "abstract"]);
      expect(tiersFor(a), a.id).toContain(a.cpa);
    }
    expect(anySlot.filter((a) => a.cpa === "abstract").length).toBeGreaterThan(0);
    for (const a of turnaround) expect(tiersFor(a), a.id).toContain(a.cpa);
  });

  it("order each kind easiest first: the range band never steps back down", () => {
    for (const list of [turnaround, anySlot]) {
      for (let i = 1; i < list.length; i++) expect(rangeBand(list[i]), list[i].id).toBeGreaterThanOrEqual(rangeBand(list[i - 1]));
      expect(rangeBand(list[0])).toBe(5);
    }
  });

  it("use their ids to name the parts and where the box is", () => {
    expect(turnaround[0].id).toBe("balance_equation:turnaround-1+2-rr");
    expect(anySlot[0].id).toBe("balance_equation:any_slot-1+1=2-lr");
  });
});

/** Every sentence of a line (split after . ! ?). */
const sentences = (line: string) => line.split(/(?<=[.!?])\s+/).filter((s) => s.trim() !== "");
/** Matches `n` said as a whole number (String.raw keeps `\b` a word boundary). */
const saysNumber = (n: number) => new RegExp(String.raw`\b${n}\b`);

describe("the operand kinds' copy", () => {
  const levels = (a: Balance): CpaLevel[] => [...tiersFor(a)];
  const spoken = (a: Balance): string[] => [
    ...levels(a).flatMap((level) => [storyFor(a, level).ask, praiseFor(a, true, level), praiseFor(a, false, level)]),
    ...Object.values(hintsFor(a)).flatMap((h) => [h.speech, h.caption, ...(h.workedExample?.steps ?? [])]),
  ];
  const newCorrections = ["properties.turnaround-unknown", "equality.wrong-operation"].map((tag) => CORRECTIONS[tag]);

  it("keeps every sentence to 14 words, with none of the banned words", () => {
    for (const line of [...variants.flatMap(spoken), ...newCorrections.flatMap((c) => [c.speech, c.caption])]) {
      for (const sentence of sentences(line)) expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(14);
      for (const banned of BANNED_CHILD_WORDS) expect(line.toLowerCase(), line).not.toMatch(new RegExp(String.raw`\b${banned}\b`));
    }
  });

  it("asks and praises in Pixel's words, naming both sides with the box filled", () => {
    const swap = turnaround.find((a) => a.id === "balance_equation:turnaround-3+5-rr"); // 3 + 5 = 5 + ?
    if (!swap) throw new Error("balance_equation:turnaround-3+5-rr is gone");
    expect(storyFor(swap).ask).toBe("A puzzle for us! Both sides use the same numbers. Add stones until the seesaw balances.");
    expect(praiseFor(swap, true)).toBe("Nice thinking! 3 + 5 and 5 + 3 are both 8. The seesaw balances!");
    const take = anySlot.find((a) => /^\d+ − \? = \d+$/.test(sentenceText(abstractSentence(a))));
    if (!take || typeof take.left === "number") throw new Error("no a − ? = c item");
    expect(storyFor(take).ask).toBe("A puzzle for us! Take stones off the full pan until the seesaw balances.");
    expect(storyFor(take, "pictorial").ask).toBe("Make both sides even! Take dots off the pan until it is even.");
    expect(praiseFor(take, true)).toBe(`Nice thinking! ${take.left.left} − ${take.left.right} = ${take.right}. The seesaw balances!`);
    const add = anySlot.find((a) => /^\d+ = \? \+ \d+$/.test(sentenceText(abstractSentence(a)))); // c = ? + b
    if (!add || typeof add.right === "number") throw new Error("no c = ? + b item");
    expect(storyFor(add).ask).toBe("A puzzle for us! Some stones are missing from a pan. Add them until the seesaw balances.");
    expect(praiseFor(add, false)).toBe(`You kept trying! ${add.left} = ${add.right.left} + ${add.right.right}. The seesaw balances!`);
    const minuend = anySlot.find((a) => a.cpa === "abstract");
    if (!minuend) throw new Error("no sentence-only item");
    // played only as the sentence, so its copy is the sentence's at every level
    expect(storyFor(minuend, "concrete")).toEqual(storyFor(minuend, "abstract"));
    expect(praiseFor(minuend, true, "concrete")).toBe(praiseFor(minuend, true, "abstract"));
  });

  it("keeps the legacy copy of a whole missing side unchanged", () => {
    const legacy = balanceEquationItems()[0] as Balance;
    expect(storyFor(legacy).ask).toBe("A puzzle for us! Put stones on the empty side until the seesaw is level.");
    expect(hintsFor(legacy).nudge.speech).toBe("Make both sides weigh the same.");
  });

  it("does not say the box's number before the worked rung, unless the board already shows it", () => {
    let checked = 0;
    for (const a of variants) {
      const key = answerKey(a);
      // Swap Sides always shows the box's number on the other side, so its early rungs never name it at
      // all; Mystery Stone's may only when the number is printed anyway ("4 + ? = 8").
      const printed = a.variant === "any_slot" && sentenceText(abstractSentence(a)).split(" ").includes(String(key));
      const h = hintsFor(a);
      for (const step of ["nudge", "strategy", "narrowed"] as const) {
        if (printed) continue;
        checked += 1;
        expect(`${h[step].speech} ${h[step].caption}`, `${a.id} ${step}`).not.toMatch(saysNumber(key));
      }
      expect(h.worked.workedExample?.steps.at(-1), a.id).toBe("Now you try.");
      expect(h.narrowed.highlight, a.id).toEqual({ kind: "pulse-snap", snapId: `balance-${a.missing}` });
    }
    expect(checked).toBeGreaterThan(3 * turnaround.length); // the check ran on every Swap Sides rung and on Mystery Stone's
  });

  it("maps every tag the two kinds declare to a correction", () => {
    for (const tag of [...PRODUCIBLE_BALANCE["balance_equation:turnaround"], ...PRODUCIBLE_BALANCE["balance_equation:any_slot"]]) expect(CORRECTIONS[tag], tag).toBeDefined();
  });
});
