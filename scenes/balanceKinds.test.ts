/**
 * The seesaw scene of Swap Sides (#42, `balance_equation:turnaround`) and Mystery Stone (#44,
 * `balance_equation:any_slot`), over every shipped item at both scene tiers: the missing pan opens
 * holding the known number of its sum as locked stones, the answer counts only the stones the child
 * adds, a locked stone never moves, the tray always has enough stones and the pan room for them, and
 * the layout spec carries the label written over the missing pan ("5 + ?", "? + 3").
 */

import { describe, it, expect } from "vitest"; // test runner functions
import type { Activity } from "../core/types"; // the activity type
import { CONTENT } from "../content"; // the shipped item list
import { balanceAnswer, balanceKnownTerm, balanceOtherSide } from "../core/answerKey"; // the numbers, defined once
import { gradeAnswer } from "../player/kernel"; // the grader
import { moveEntityToSnap, tapEntity, type Scene } from "../interaction/scene"; // the keyboard drop and the tap
import { buildBalanceScene, PAN_SNAP_ID } from "./balanceScene"; // the scene under test
import { asBalance } from "../manipulatives/balanceLayout"; // the layout spec the renderer draws from
import { correctionFor } from "../content/misconceptions"; // what Newton says after a diagnosed miss

type Seesaw = Extract<Activity, { type: "balance_equation" }>; // a seesaw item
const kinds = CONTENT.filter((a): a is Seesaw => a.type === "balance_equation" && (a.variant === "turnaround" || a.variant === "any_slot")); // the two kinds
const TIERS = ["concrete", "pictorial"] as const; // the two scene tiers

/** The pan snap of a scene (always present on a seesaw). */
function panOf(scene: Scene) {
  return scene.snaps.find((s) => s.id === PAN_SNAP_ID)!; // the one missing pan
}

/** The stones locked on the pan from the start. */
function lockedStones(scene: Scene) {
  return [...scene.entities.values()].filter((e) => e.data?.locked); // pieces marked locked
}

/** The tray's stones, the ones the child can move. */
function trayStones(scene: Scene) {
  return [...scene.entities.values()].filter((e) => e.kind === "weight" && e.draggable && !e.data?.locked); // free stones
}

describe("Swap Sides and Mystery Stone scenes", () => { // Swap Sides and Mystery Stone scene tests
  it("covers both kinds", () => { // both kinds are shipped
    expect(kinds.some((a) => a.variant === "turnaround")).toBe(true); // Swap Sides items are checked
    expect(kinds.some((a) => a.variant === "any_slot")).toBe(true); // Mystery Stone items are checked
  });

  for (const tier of TIERS) { // run each test at both scene tiers
    it(`@ ${tier}: the missing pan opens with the known number of its sum, locked`, () => { // the missing pan opens with its known stones, locked
      for (const a of kinds) { // every Swap Sides and Mystery Stone item
        const scene = buildBalanceScene(a, tier); // the board
        const locked = lockedStones(scene); // the stones already there
        expect(locked.length, a.id).toBe(balanceKnownTerm(a)); // exactly the known number of the hidden side's sum
        expect(locked.length, a.id).toBeGreaterThan(0); // every item of these kinds opens with stones on the pan
        for (const e of locked) { // each locked stone
          expect(e.kind, a.id).toBe("weight"); // a stone that weighs one on the beam
          expect(e.draggable, a.id).toBe(false); // it stays put
          expect(e.occupies, a.id).toBe(PAN_SNAP_ID); // on the missing pan
        }
        expect(panOf(scene).occupants.length, a.id).toBe(locked.length); // the pan holds them and nothing else
        expect(scene.deriveAnswer(scene), a.id).toEqual({ kind: "count", value: 0 }); // the child has added nothing yet
      }
    });

    // only the child's stones count, and the key levels the seesaw
    it(`@ ${tier}: the answer counts only the child's stones, and the key levels the seesaw`, () => {
      for (const a of kinds) { // every item of these kinds
        const scene = buildBalanceScene(a, tier); // the board
        const x = balanceAnswer(a); // how many to add
        const tray = trayStones(scene); // the free stones
        for (let i = 0; i < x; i++) moveEntityToSnap(scene, tray[i].id, PAN_SNAP_ID); // add the key, from the keyboard path
        expect(scene.deriveAnswer(scene), a.id).toEqual({ kind: "count", value: x }); // the locked stones are not counted
        expect(gradeAnswer(a, scene.deriveAnswer(scene)).correct, a.id).toBe(true); // the grader agrees
        expect(panOf(scene).occupants.length, a.id).toBe(balanceOtherSide(a)); // the pan's total now equals the known side: level
        moveEntityToSnap(scene, tray[x].id, PAN_SNAP_ID); // one too many
        expect(gradeAnswer(a, scene.deriveAnswer(scene)).correct, a.id).toBe(false); // is wrong
      }
    });

    // a locked stone never moves, and the tray and pan have room
    it(`@ ${tier}: a locked stone never moves, and the tray has enough stones with room on the pan`, () => {
      for (const a of kinds) { // every item of these kinds
        const scene = buildBalanceScene(a, tier); // the board
        const [first] = lockedStones(scene); // one locked stone
        const before = { ...first.pos }; // where it rests
        tapEntity(scene, first.id); // a tap would send a free placed stone home
        expect(first.occupies, a.id).toBe(PAN_SNAP_ID); // still on the pan
        expect(first.pos, a.id).toEqual(before); // and in the same place
        const tray = trayStones(scene); // the free stones
        expect(tray.length, a.id).toBeGreaterThanOrEqual(balanceAnswer(a) + 1); // enough for the key and one more
        expect(tray.length + balanceKnownTerm(a), a.id).toBeLessThanOrEqual(panOf(scene).capacity); // every stone fits the pan
      }
    });
  }

  it("a miss played on the board reaches its diagnosis and a correction", () => { // a played miss reaches its diagnosis and correction
    for (const a of kinds) { // every item of these kinds
      const hidden = a[a.missing] as { left: number; right: number }; // the side with the unknown
      const shown = (a.missing === "right" ? a.left : a.right) as number | { left: number; right: number }; // the full side
      const scene = buildBalanceScene(a, "concrete"); // the board
      const tray = trayStones(scene); // the free stones
      // Swap Sides: add the number in the same place on the other side (3 + 5 = 5 + 5). Mystery Stone: add the whole total.
      const wrong = a.variant === "turnaround" && typeof shown !== "number" ? (a.term === "left" ? shown.left : shown.right) : balanceOtherSide(a);
      if (wrong === balanceAnswer(a)) continue; // that miss would be right: nothing to diagnose
      for (let i = 0; i < wrong; i++) moveEntityToSnap(scene, tray[i].id, PAN_SNAP_ID); // play the miss
      const grade = gradeAnswer(a, scene.deriveAnswer(scene)); // grade it
      expect(grade.correct, a.id).toBe(false); // a miss
      const tag = a.variant === "turnaround" ? "properties.turnaround-unknown" : "bond.part-as-whole"; // copied the place / gave the whole
      expect(grade.misconceptionTag, `${a.id} (${hidden.left} ${hidden.right})`).toBe(tag); // diagnosed from the board's answer
      expect(correctionFor(tag), a.id).toBeDefined(); // and Newton has words for it
    }
  });

  it("the locked stones rest on the pan floor in rows, inside the pan's drawn area", () => { // locked stones rest on the pan floor inside its area
    for (const a of kinds) { // every item of these kinds
      const scene = buildBalanceScene(a, "concrete"); // the board
      const pan = panOf(scene); // the pan zone
      const halfW = pan.size!.w / 2; // the zone's half width
      const halfH = pan.size!.h / 2; // the zone's half height
      for (const e of lockedStones(scene)) { // each locked stone
        expect(Math.abs(e.pos.x - pan.pos.x), a.id).toBeLessThanOrEqual(halfW); // across the pan
        expect(Math.abs(e.pos.y - pan.pos.y), a.id).toBeLessThanOrEqual(halfH); // within its height
      }
      const ys = lockedStones(scene).map((e) => e.pos.y); // their heights
      expect(Math.max(...ys), a.id).toBeGreaterThan(pan.pos.y); // the first row sits in the lower half: on the floor
    }
  });

  // the layout spec for a shipped item
  it("the layout spec: known side, locked count, the label over the missing pan and the answer", () => {
    /** Returns the shipped seesaw item with this id (it must exist).\nInput: id, an item id. Changes nothing. */
    const find = (id: string) => kinds.find((a) => a.id === id)!; // a shipped item by id
    expect(asBalance(find("balance_equation:turnaround-3+5"))).toEqual({ // the layout spec for Swap Sides 3 + 5
      missing: "right", // the right pan is filled
      shownSide: "left", // the left side is known
      shownValue: 8, // 3 + 5
      shownLabel: "3 + 5", // written over the left pan
      lockedCount: 5, // 5 stones already on the right pan
      missingLabel: "5 + ?", // the box in the turned-around place
      answer: 3, // the child adds 3
    });
    expect(asBalance(find("balance_equation:any_slot-?+3=8"))).toMatchObject({ missing: "left", shownValue: 8, lockedCount: 3, missingLabel: "? + 3", answer: 5 }); // ? + 3 = 8
    expect(asBalance(find("balance_equation:any_slot-5+?=8"))).toMatchObject({ missing: "left", shownValue: 8, lockedCount: 5, missingLabel: "5 + ?", answer: 3 }); // 5 + ? = 8
    expect(asBalance(find("balance_equation:any_slot-8=?+3"))).toMatchObject({ missing: "right", shownValue: 8, lockedCount: 3, missingLabel: "? + 3", answer: 5 }); // 8 = ? + 3
  });

  it("Make It Balance is unchanged: an empty pan, no label, the whole side as the answer", () => { // Make It Balance keeps its empty pan and whole-side answer
    const fill = CONTENT.find((a): a is Seesaw => a.type === "balance_equation" && a.term === undefined)!; // an original item
    const scene = buildBalanceScene(fill, "concrete"); // its board
    expect(lockedStones(scene)).toHaveLength(0); // nothing on the pan
    expect(asBalance(fill).missingLabel).toBeNull(); // no label over the empty pan
    expect(asBalance(fill).lockedCount).toBe(0); // no locked stones
    expect(asBalance(fill).answer).toBe(asBalance(fill).shownValue); // the whole side is the answer
  });
});
