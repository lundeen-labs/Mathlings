import { describe, it, expect } from "vitest";
import type { Activity, ActivityOf, CpaLevel } from "../core/types";
import { gradeAnswer, JUDGE_KINDS, keyAnswer, type Answer } from "../player/kernel";
import { answerSpace } from "../player/answerSpace";
import { HEAVIER, TRUE_FALSE } from "../player/wave1bSamples";
import { moveEntityToSnap, type Scene } from "../interaction/scene";
import { buildTenFrameScene, keyAndMiss as tenFrameKey, solveTo as solveTenFrame } from "./tenFrameScene";
import { buildMakeTenScene, keyAndMiss as makeTenKey, solveTo as solveMakeTen } from "./makeTenScene";
import { buildNumberLineScene, keyAndMiss as numberLineKey, solveTo as solveNumberLine } from "./numberLineScene";
import {
  buildBaseTenScene,
  keyAndMiss as baseTenKey,
  solveTo as solveBaseTen,
  TENS_ZONE,
  ONES_ZONE,
} from "./baseTenScene";
import { buildBalanceScene, keyAndMiss as balanceKey, solveTo as solveBalance } from "./balanceScene";
import { answerFromEntry, answeredOnPad, correctEntry, isSpatialActivity } from "../manipulatives/abstractSentence";
import { CONTENT } from "../content";
import { kindKey, type KindKey, tiersFor } from "../core/kind";
import type { SceneTier } from "./tier";

/**
 * The CPA round trip: for every spatial activity type at every tier, a correct
 * interaction produces an Answer `gradeAnswer` marks correct, and a wrong one an
 * Answer it marks wrong. Concrete and pictorial play the scene (moves → deriveAnswer);
 * abstract types the number on the pad (entry → answerFromEntry). One table, so a
 * tier can never drift from the grader.
 *
 * Each family's scene module exports how its board is solved (`solveTo`) and which values to try
 * (`keyAndMiss`), so a family that adds a kind teaches this test about it in its own file.
 */

const base = { skills: ["s"], promptAudio: "a" };

interface Case {
  name: string;
  activity: Activity;
  /** Play the scene to the given value (concrete / pictorial). */
  play: (scene: Scene, value: number) => void;
  build: (a: Activity, tier: SceneTier) => Scene;
  right: number;
  wrong: number;
}

const tf7: ActivityOf<"ten_frame_build"> = { ...base, id: "tf7", type: "ten_frame_build", target: 7, frames: 1, cpa: "concrete" };
const tf13: ActivityOf<"ten_frame_build"> = { ...base, id: "tf13", type: "ten_frame_build", target: 13, frames: 2, cpa: "concrete" };
const mt6: ActivityOf<"make_ten"> = { ...base, id: "mt6", type: "make_ten", addend: 6, cpa: "concrete" };
const nl: ActivityOf<"number_line_jump"> = { ...base, id: "nl", type: "number_line_jump", start: 3, target: 7, step: 4, cpa: "pictorial" };
const nlb: ActivityOf<"number_line_jump"> = { ...base, id: "nlb", type: "number_line_jump", start: 8, target: 5, step: -3, cpa: "pictorial" };
const bt: ActivityOf<"base_ten_compose"> = { ...base, id: "bt", type: "base_ten_compose", value: 34, cpa: "concrete" };
const br: ActivityOf<"balance_equation"> = {
  ...base,
  id: "br",
  type: "balance_equation",
  left: { left: 3, op: "+", right: 4 },
  right: 7,
  missing: "right",
  cpa: "pictorial",
};
const bl: ActivityOf<"balance_equation"> = {
  ...base,
  id: "bl",
  type: "balance_equation",
  left: { left: 2, op: "+", right: 3 },
  right: 5,
  missing: "left",
  cpa: "pictorial",
};

const cases: Case[] = [
  {
    name: "ten_frame_build 7",
    activity: tf7,
    build: buildTenFrameScene,
    play: (s, v) => solveTenFrame(s, tf7, v),
    right: 7,
    wrong: 6,
  },
  {
    name: "ten_frame_build 13 (two frames)",
    activity: tf13,
    build: buildTenFrameScene,
    play: (s, v) => solveTenFrame(s, tf13, v),
    right: 13,
    wrong: 3,
  },
  {
    name: "make_ten 6",
    activity: mt6,
    build: buildMakeTenScene,
    play: (s, v) => solveMakeTen(s, mt6, v),
    right: 4,
    wrong: 3, // one short of ten
  },
  {
    name: "number_line_jump 3 → 7",
    activity: nl,
    build: buildNumberLineScene,
    play: (s, v) => solveNumberLine(s, nl, v),
    right: 7,
    wrong: 8,
  },
  {
    name: "number_line_jump 8 → 5 (back)",
    activity: nlb,
    build: buildNumberLineScene,
    play: (s, v) => solveNumberLine(s, nlb, v),
    right: 5,
    wrong: 2,
  },
  {
    name: "base_ten_compose 34",
    activity: bt,
    build: buildBaseTenScene,
    play: (s, v) => solveBaseTen(s, bt, v),
    right: 34,
    wrong: 43,
  },
  {
    name: "balance_equation 3 + 4 = ?",
    activity: br,
    build: buildBalanceScene,
    play: (s, v) => solveBalance(s, br, v),
    right: 7,
    wrong: 6,
  },
  {
    name: "balance_equation ? = 5",
    activity: bl,
    build: buildBalanceScene,
    play: (s, v) => solveBalance(s, bl, v),
    right: 5,
    wrong: 4,
  },
];

function answerAt(c: Case, tier: CpaLevel, value: number): Answer {
  if (tier === "abstract") return answerFromEntry(c.activity, value);
  const scene = c.build(c.activity, tier);
  c.play(scene, value);
  return scene.deriveAnswer(scene);
}

describe("CPA round trip: every spatial activity × every tier grades through gradeAnswer", () => {
  for (const c of cases) {
    for (const tier of ["concrete", "pictorial", "abstract"] as const) {
      it(`${c.name} @ ${tier}: right is correct, wrong is not`, () => {
        expect(gradeAnswer(c.activity, answerAt(c, tier, c.right)).correct).toBe(true);
        expect(gradeAnswer(c.activity, answerAt(c, tier, c.wrong)).correct).toBe(false);
      });
    }
  }

  it("every tier yields the SAME Answer for the same value, so diagnosis is tier-blind", () => {
    for (const c of cases) {
      for (const v of [c.right, c.wrong]) {
        const concrete = answerAt(c, "concrete", v);
        expect(answerAt(c, "pictorial", v)).toEqual(concrete);
        expect(answerAt(c, "abstract", v)).toEqual(concrete);
        expect(gradeAnswer(c.activity, answerAt(c, "abstract", v))).toEqual(gradeAnswer(c.activity, concrete));
      }
    }
  });

  it("pictorial base ten regroups ten squares into a stick in the tens zone, value conserved", () => {
    const a: Activity = { ...base, id: "bt20", type: "base_ten_compose", value: 20, cpa: "pictorial" };
    const scene = buildBaseTenScene(a, "pictorial");
    const rods = [...scene.entities.values()].filter((e) => e.kind === "rod");
    const units = [...scene.entities.values()].filter((e) => e.kind === "unit");
    moveEntityToSnap(scene, rods[0].id, TENS_ZONE);
    for (const u of units) moveEntityToSnap(scene, u.id, ONES_ZONE);
    const answer = scene.deriveAnswer(scene);
    expect(answer).toEqual({ kind: "compose", tens: 2, ones: 0 });
    expect(gradeAnswer(a, answer).correct).toBe(true);
    // The regrouped ten wears the pictorial stick body, not a concrete tower.
    const tens = scene.snaps.find((s) => s.id === TENS_ZONE)!.occupants.map((id) => scene.entities.get(id)!);
    const widths = new Set(tens.map((e) => (e.shape.type === "rect" ? e.shape.w : 0)));
    expect(widths.size).toBe(1);
    expect([...widths][0]).toBe(rods[0].shape.type === "rect" ? rods[0].shape.w : -1);
  });
});

describe("every shipped spatial item (CONTENT) at the two scene tiers", () => {
  /** Build + play an item's scene at a tier to `value`, returning the derived Answer. */
  function play(a: Activity, tier: SceneTier, value: number): Answer {
    switch (a.type) {
      case "ten_frame_build": {
        const s = buildTenFrameScene(a, tier);
        solveTenFrame(s, a, value);
        return s.deriveAnswer(s);
      }
      case "make_ten": {
        const s = buildMakeTenScene(a, tier);
        solveMakeTen(s, a, value);
        return s.deriveAnswer(s);
      }
      case "number_line_jump": {
        const s = buildNumberLineScene(a, tier);
        solveNumberLine(s, a, value);
        return s.deriveAnswer(s);
      }
      case "base_ten_compose": {
        const s = buildBaseTenScene(a, tier);
        solveBaseTen(s, a, value);
        return s.deriveAnswer(s);
      }
      case "balance_equation": {
        const s = buildBalanceScene(a, tier);
        solveBalance(s, a, value);
        return s.deriveAnswer(s);
      }
      default:
        throw new Error(`not a spatial activity: ${a.type}`);
    }
  }

  /** The key, and a neighbouring value the same board can hold. */
  function keyAndMiss(a: Activity): [number, number] {
    switch (a.type) {
      case "ten_frame_build":
        return tenFrameKey(a);
      case "make_ten":
        return makeTenKey(a);
      case "number_line_jump":
        return numberLineKey(a);
      case "base_ten_compose":
        return baseTenKey(a);
      case "balance_equation":
        return balanceKey(a);
      default:
        throw new Error(`not a spatial activity: ${a.type}`);
    }
  }

  /**
   * The kinds whose board is never solved to a key: the judge kinds, answered only by their verdict
   * (see the judge-kind contract below). An explicit list, held equal to the kernel's `JUDGE_KINDS`.
   */
  const NOT_SOLVED_ON_THE_BOARD: readonly KindKey[] = ["balance_equation:true_false", "balance_equation:heavier"];

  it("skips exactly the judge kinds", () => {
    expect(NOT_SOLVED_ON_THE_BOARD).toEqual(JUDGE_KINDS);
  });

  for (const tier of ["concrete", "pictorial"] as const) {
    // Only the items that can be drawn at this tier: an unknown minuend ("? − 3 = 5") is played only
    // as the sentence (`tiersFor`), so it has no board to solve.
    const spatial = CONTENT.filter(isSpatialActivity)
      .filter((a) => tiersFor(a).includes(tier))
      .filter((a) => !NOT_SOLVED_ON_THE_BOARD.includes(kindKey(a)));
    it(`@ ${tier}: the key grades correct and a neighbour does not, for all ${spatial.length} items`, () => {
      expect(spatial.length).toBeGreaterThan(0);
      for (const a of spatial) {
        const [key, miss] = keyAndMiss(a);
        const solved = play(a, tier, key);
        expect(gradeAnswer(a, solved).correct, `${a.id} key ${key}`).toBe(true);
        expect(solved.kind, `${a.id}: the board commits the key's shape`).toBe(keyAnswer(a).kind);
        expect(gradeAnswer(a, play(a, tier, miss)).correct, `${a.id} miss ${miss}`).toBe(false);
      }
    });
  }

  // The sentence tier: every item answered on the pad (`answeredOnPad`: not a judge card's verdict
  // buttons), the key typed in the box.
  const padded = CONTENT.filter(answeredOnPad).filter((a) => tiersFor(a).includes("abstract"));
  it(`@ abstract: the key typed on the pad grades correct in the board's shape and a neighbour does not, for all ${padded.length} items`, () => {
    expect(padded.length).toBeGreaterThan(0);
    for (const a of padded) {
      const key = correctEntry(a);
      const typed = answerFromEntry(a, key);
      expect(gradeAnswer(a, typed).correct, `${a.id} key ${key}`).toBe(true);
      expect(typed.kind, `${a.id}: the pad commits the key's shape`).toBe(keyAnswer(a).kind);
      expect(gradeAnswer(a, answerFromEntry(a, key + 1)).correct, `${a.id} miss ${key + 1}`).toBe(false);
    }
  });
});

/**
 * The judge-kind contract (contract wave-1b.md §3.1 F4 (3)): Fair Seesaw? and Which Is Heavier? are
 * answered only by their verdict, a `choice`, so nothing a board builds is ever graded right on its own.
 * Synthetic items now; the shipped items join through CONTENT once their package lands them. That their
 * renderer shows no Done button is the package's own test.
 */
describe("the judge kinds are graded only by their verdict", () => {
  const judges = [
    TRUE_FALSE,
    HEAVIER,
    { ...HEAVIER, id: "balance_equation:heavier-same", right: 3 },
    ...CONTENT.filter((a) => JUDGE_KINDS.includes(kindKey(a))),
  ];

  it("every non-choice answer is wrong, whatever its value", () => {
    for (const item of judges) {
      const others = answerSpace(item).filter((a) => a.kind !== "choice");
      expect(others.length, item.id).toBeGreaterThan(0);
      for (const a of others) expect(gradeAnswer(item, a).correct, `${item.id} ${JSON.stringify(a)}`).toBe(false);
    }
  });

  it("exactly one verdict is right, and it is the key answer", () => {
    for (const item of judges) {
      const right = (["a", "b", "equal"] as const).filter((value) => gradeAnswer(item, { kind: "choice", value }).correct);
      expect(right.length, item.id).toBe(1);
      expect(keyAnswer(item), item.id).toEqual({ kind: "choice", value: right[0] });
    }
  });
});
