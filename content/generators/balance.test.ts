import { describe, it, expect } from "vitest";
import { balanceEquationItems, balanceVariants } from "./balance";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";
import type { ActivityOf, CpaLevel, Expr } from "../../core/types";
import { checkId, checkKind } from "../index";
import { ITEM_FLOOR } from "../kinds";
import { CORRECTIONS } from "../misconceptions";
import { hintsFor } from "../hintLibrary";
import { diagnoseBalance, PRODUCIBLE_BALANCE } from "../../player/diagnosers/balance";
import { diagnose } from "../../player/diagnose";
import { answerKey, slotValue, type Answer } from "../../player/kernel";
import { praiseFor, storyFor } from "../../game/story";
import { WEIGH_ON_DONE } from "../../game/stories/balance";
import { kindKey, rangeBand, tiersFor } from "../../core/kind";
import { abstractSentence, sentenceText } from "../../manipulatives/abstractSentence";
import { BANNED_CHILD_WORDS } from "../../story/terms";
import { balanceSentence } from "../../manipulatives/sentences/balance";
import { text } from "../../manipulatives/sentences/testHelpers";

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

  it("play Mystery Stone's first facts on the seesaw: sentence-only shapes from a total of 6, after that total's board shapes", () => {
    const total = (a: Balance) => Math.max(slotValue(a, "left"), answerKey(a), ...[a.left, a.right].flatMap((e) => (typeof e === "number" ? [e] : [e.left, e.right])));
    const sentenceOnly = (a: Balance) => !tiersFor(a).includes("concrete");
    for (const a of anySlot) if (sentenceOnly(a)) expect(total(a), a.id).toBeGreaterThanOrEqual(6);
    for (let i = 1; i < anySlot.length; i++) {
      const [prev, next] = [anySlot[i - 1], anySlot[i]];
      if (total(prev) === total(next) && sentenceOnly(prev)) expect(sentenceOnly(next), `${prev.id} before ${next.id}`).toBe(true);
    }
    expect(anySlot.slice(0, 10).every((a) => !sentenceOnly(a))).toBe(true); // the totals up to 5: ten facts, all on the board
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
  /** Every correction a child can meet on these two kinds: one per tag they declare. */
  const kindCorrections = [...new Set([...PRODUCIBLE_BALANCE["balance_equation:turnaround"], ...PRODUCIBLE_BALANCE["balance_equation:any_slot"]])].map(
    (tag) => CORRECTIONS[tag],
  );
  /** Words in a caption, as the architecture's caption rule counts them (a dash or a sign is no word). */
  const words = (line: string) => line.replace(/[—–]/g, " ").split(/\s+/).filter((w) => /\w/.test(w)).length;

  it("keeps every sentence to 14 words, with none of the banned words", () => {
    expect(kindCorrections.map((c) => c.tag).sort()).toEqual(
      ["equality.off-by-one", "equality.total-in-box", "equality.wrong-operation", "properties.turnaround-unknown"],
    );
    for (const line of [...variants.flatMap(spoken), ...kindCorrections.flatMap((c) => [c.speech, c.caption])]) {
      for (const sentence of sentences(line)) expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(14);
      for (const banned of BANNED_CHILD_WORDS) expect(line.toLowerCase(), line).not.toMatch(new RegExp(String.raw`\b${banned}\b`));
    }
  });

  it("keeps every hint and correction caption to 4-10 words", () => {
    const captions = [...variants.flatMap((a) => Object.values(hintsFor(a)).map((h) => h.caption)), ...kindCorrections.map((c) => c.caption)];
    for (const caption of new Set(captions)) {
      expect(words(caption), caption).toBeGreaterThanOrEqual(4);
      expect(words(caption), caption).toBeLessThanOrEqual(10);
    }
  });

  it("talks about the sides in its corrections, never a box or a number to type (a correction is shown only on the boards)", () => {
    // The boards draw the missing number as "?" and no box; the take-away board's basket is the only box-like thing on it.
    for (const c of kindCorrections) expect(`${c.speech} ${c.caption}`.toLowerCase(), c.tag).not.toMatch(/\bbox\b|\btry your number\b|\btype\b|\bput your number\b/);
    // the "= means the answer goes here" reading of an operand box drops to the stones, as the whole-side one does
    expect(CORRECTIONS["equality.total-in-box"].cpaHint).toBe(CORRECTIONS["equality.operator-on-equals"].cpaHint);
  });

  it("asks and praises in Pixel's words, naming both sides with the box filled", () => {
    const swap = turnaround.find((a) => a.id === "balance_equation:turnaround-3+5-rr"); // 3 + 5 = 5 + ?
    if (!swap) throw new Error("balance_equation:turnaround-3+5-rr is gone");
    expect(storyFor(swap).ask).toBe("A puzzle for us! Both sides use the same numbers. Add the stones you think are missing. Then press Done to see if it balances!");
    expect(praiseFor(swap, true)).toBe("Nice thinking! 3 + 5 and 5 + 3 are both 8. The seesaw balances!");
    const take = anySlot.find((a) => /^\d+ − \? = \d+$/.test(sentenceText(abstractSentence(a))));
    if (!take || typeof take.left === "number") throw new Error("no a − ? = c item");
    expect(storyFor(take).ask).toBe("A puzzle for us! Take off the stones you think are too many. Then press Done to see if it balances!");
    expect(storyFor(take, "pictorial").ask).toBe("Take off the dots you think are too many. Then press Done to see if it balances!");
    expect(praiseFor(take, true)).toBe(`Nice thinking! ${take.left.left} − ${take.left.right} = ${take.right}. The seesaw balances!`);
    const add = anySlot.find((a) => /^\d+ = \? \+ \d+$/.test(sentenceText(abstractSentence(a)))); // c = ? + b
    if (!add || typeof add.right === "number") throw new Error("no c = ? + b item");
    expect(storyFor(add).ask).toBe("A puzzle for us! Some stones are missing from a pan. Put on the ones you think are missing. Then press Done to see if it balances!");
    expect(praiseFor(add, false)).toBe(`You kept trying! ${add.left} = ${add.right.left} + ${add.right.right}. The seesaw balances!`);
    // Fix-verify, 2026-11-05: the seesaw of these two kinds rests on blocks until Done, so no ask on a
    // board says to add or take stones "until it balances": the child puts on what they think, then presses Done.
    for (const item of [...turnaround, ...anySlot]) {
      for (const tier of tiersFor(item).filter((t) => t !== "abstract")) {
        const ask = storyFor(item, tier).ask;
        expect(ask, `${item.id} ${tier}`).not.toMatch(/until the (seesaw|drawing) balances|make the drawing balance/i);
        expect(ask, `${item.id} ${tier}`).toContain(WEIGH_ON_DONE);
      }
    }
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

  it("rings the side on every rung that says it glows", () => {
    let glowing = 0;
    for (const a of variants) {
      for (const h of Object.values(hintsFor(a))) {
        const said = [h.speech, h.caption, ...(h.workedExample?.steps ?? [])].join(" ");
        if (!/\bglow/i.test(said)) continue;
        glowing += 1;
        expect(h.highlight, `${a.id} ${h.step}`).toEqual({ kind: "pulse-snap", snapId: `balance-${a.missing}` });
      }
    }
    expect(glowing).toBeGreaterThan(variants.length); // every narrowed rung, and the worked rungs that say it too
  });

  it("maps every tag the two kinds declare to a correction", () => {
    for (const tag of [...PRODUCIBLE_BALANCE["balance_equation:turnaround"], ...PRODUCIBLE_BALANCE["balance_equation:any_slot"]]) expect(CORRECTIONS[tag], tag).toBeDefined();
  });
});

// ---- the diagnoser on the two kinds (the default kind's table is player/diagnosers/balance.test.ts) ----

const probe = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };
const operand = (
  left: Expr,
  right: Expr,
  missing: "left" | "right",
  unknown: "left" | "right",
  variant: "turnaround" | "any_slot" = "any_slot",
): Balance => ({ ...probe, id: `balance_equation:${variant}-probe`, type: "balance_equation", variant, left, right, missing, unknown });

interface Row {
  name: string;
  activity: Balance;
  answer: Answer;
  expected: string | undefined;
}

// Swap Sides: 3 + 5 = 5 + ? (the box is 3)
const swap = operand({ left: 3, op: "+", right: 5 }, { left: 5, op: "+", right: 3 }, "right", "right", "turnaround");
// Mystery Stone, with + and −, the box in each operand place
const plusRight = operand({ left: 3, op: "+", right: 5 }, 8, "left", "right"); // 3 + ? = 8, box 5
const plusLeft = operand(8, { left: 3, op: "+", right: 5 }, "right", "left"); // 8 = ? + 5, box 3
const takeRight = operand({ left: 8, op: "-", right: 3 }, 5, "left", "right"); // 8 − ? = 5, box 3
const takeLeft = operand({ left: 8, op: "-", right: 3 }, 5, "left", "left"); // ? − 3 = 5, box 8
const rows: Row[] = [
  { name: "swap sides: the number beside the box put in again (5)", activity: swap, answer: { kind: "count", value: 5 }, expected: "properties.turnaround-unknown" },
  { name: "swap sides: the sum, what a whole side makes, in the box (8)", activity: swap, answer: { kind: "count", value: 8 }, expected: "equality.total-in-box" },
  { name: "swap sides: one off (2)", activity: swap, answer: { kind: "count", value: 2 }, expected: "equality.off-by-one" },
  { name: "swap sides: unclassifiable (7)", activity: swap, answer: { kind: "count", value: 7 }, expected: undefined },
  {
    name: "swap sides: the number beside the box wins over the off-by-one it also is (2 + 3 = 3 + ?, answered 3)",
    activity: { ...swap, left: { left: 2, op: "+", right: 3 }, right: { left: 3, op: "+", right: 2 } },
    answer: { kind: "count", value: 3 },
    expected: "properties.turnaround-unknown",
  },
  { name: "mystery 3 + ? = 8: added the two numbers shown (11)", activity: plusRight, answer: { kind: "count", value: 11 }, expected: "equality.wrong-operation" },
  { name: "mystery 3 + ? = 8: the total in the box (8)", activity: plusRight, answer: { kind: "count", value: 8 }, expected: "equality.total-in-box" },
  { name: "mystery 3 + ? = 8: one off (4)", activity: plusRight, answer: { kind: "count", value: 4 }, expected: "equality.off-by-one" },
  { name: "mystery 3 + ? = 8: unclassifiable (1)", activity: plusRight, answer: { kind: "count", value: 1 }, expected: undefined },
  { name: "mystery 8 = ? + 5: added the two numbers shown (13)", activity: plusLeft, answer: { kind: "count", value: 13 }, expected: "equality.wrong-operation" },
  { name: "mystery 8 − ? = 5: added instead of taking away (13)", activity: takeRight, answer: { kind: "count", value: 13 }, expected: "equality.wrong-operation" },
  { name: "mystery 8 − ? = 5: the total in the box (5 taken off)", activity: takeRight, answer: { kind: "count", value: 5 }, expected: "equality.total-in-box" },
  { name: "mystery ? − 3 = 5: took away instead of putting back (2)", activity: takeLeft, answer: { kind: "count", value: 2 }, expected: "equality.wrong-operation" },
  { name: "mystery ? − 3 = 5: one off (7)", activity: takeLeft, answer: { kind: "count", value: 7 }, expected: "equality.off-by-one" },
  { name: "mystery: a non-count answer gets no tag", activity: plusRight, answer: { kind: "partition", parts: [3, 5] }, expected: undefined },
];

describe("diagnosing Swap Sides and Mystery Stone", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseBalance(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
      if (row.expected) expect(PRODUCIBLE_BALANCE[kindKey(row.activity)], row.name).toContain(row.expected);
    });
  }

  it("reaches every tag the two kinds declare (each one has a row above), and never the whole-side tag", () => {
    for (const kind of ["balance_equation:turnaround", "balance_equation:any_slot"] as const) {
      const reached = new Set(rows.filter((r) => kindKey(r.activity) === kind).map((r) => r.expected));
      for (const tag of PRODUCIBLE_BALANCE[kind]) expect(reached.has(tag), `${kind} ${tag}`).toBe(true);
      expect(PRODUCIBLE_BALANCE[kind], kind).not.toContain("equality.operator-on-equals");
    }
  });
});

describe("the two kinds' number sentences", () => {
  it("box the unknown operand, not the whole side", () => {
    const sum = { left: 3, op: "+", right: 5 } as const;
    const swapped = { left: 5, op: "+", right: 3 } as const;
    expect(text(balanceSentence(operand(sum, swapped, "right", "right", "turnaround")).tokens)).toBe("3 + 5 = 5 + ?");
    expect(text(balanceSentence(operand(sum, swapped, "left", "left", "turnaround")).tokens)).toBe("? + 5 = 5 + 3");
    expect(text(balanceSentence(operand(sum, 8, "left", "right")).tokens)).toBe("3 + ? = 8");
    expect(text(balanceSentence(operand(8, sum, "right", "left")).tokens)).toBe("8 = ? + 5");
    expect(text(balanceSentence(operand({ left: 8, op: "-", right: 3 }, 5, "left", "right")).tokens)).toBe("8 - ? = 5");
    expect(text(balanceSentence(operand({ left: 8, op: "-", right: 3 }, 5, "left", "left")).tokens)).toBe("? - 3 = 5");
  });

  it("set their own counting strategy only where the generic rule does not fit, each one counting to the box", () => {
    const sum = { left: 3, op: "+", right: 5 } as const;
    expect(balanceSentence(operand(sum, { left: 5, op: "+", right: 3 }, "right", "right", "turnaround")).strategy).toBe(
      "Both sides have the same two numbers, in a new order.",
    );
    expect(balanceSentence(operand(sum, 8, "left", "left")).strategy).toBe("Start at 5 and count on until you reach 8."); // ? + 5 = 8: 3
    expect(balanceSentence(operand({ left: 8, op: "-", right: 3 }, 5, "left", "left")).strategy).toBe("Start at 5 and count on 3."); // ? − 3 = 5: 8
    // the generic rule fits "3 + ? = 8" and "8 − ? = 5", and the default kind's sentences
    expect(balanceSentence(operand(sum, 8, "left", "right")).strategy).toBeUndefined();
    expect(balanceSentence(operand({ left: 8, op: "-", right: 3 }, 5, "left", "right")).strategy).toBeUndefined();
    expect(balanceSentence(balanceEquationItems()[0] as Balance).strategy).toBeUndefined();
  });
});
