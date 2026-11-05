/**
 * The make-ten boards of curriculum wave 1a, Coconut Spill (#32) and Under the Leaf (#33), checked
 * over every shipped item at both scene tiers: the board offers exactly the item's whole (never ten
 * unless the whole is ten), the tray holds what the catalogue row says, the scene derives exactly
 * the Answer `gradeAnswer` and `diagnose` expect, and the keyboard path reaches every space.
 */

import { describe, it, expect } from "vitest"; // vitest test API
import type { Activity } from "../core/types"; // the activity type
import { CONTENT } from "../content"; // all shipped items
import { gradeAnswer } from "../player/kernel"; // grades an answer
import { missingPart, wholeOf } from "../core/answerKey"; // answer-key helpers
import { firstOpenSnap, moveEntityToSnap, type Scene } from "../interaction/scene"; // scene helpers
import { nearestSnapInDirection } from "../interaction/backends/DomBackend"; // keyboard aim helper
import { buildMakeTenScene, LEAF_SNAP_ID, makeTenBoard, makeTenLayout } from "./makeTenScene"; // make-ten scene builders

type MakeTen = Extract<Activity, { type: "make_ten" }>; // a make-ten item
const items = CONTENT.filter((a): a is MakeTen => a.type === "make_ten"); // every shipped make-ten item
const spill = items.filter((a) => a.variant === "spill"); // Coconut Spill
const hidden = items.filter((a) => a.variant === "hidden"); // Under the Leaf

/** The pieces the child moves, in tab order. Input: a scene. Returns its draggable counters. */
function tray(s: Scene) {
  return [...s.entities.values()].filter((e) => e.draggable && e.kind === "counter").sort((a, b) => a.tabIndexOrder - b.tabIndexOrder); // the tray, in order
}

/** Put `n` tray pieces in the next open spaces, the way tap-to-place does. Mutates the scene; returns it. */
function place(s: Scene, n: number): Scene {
  const free = tray(s); // the pieces to move
  for (let i = 0; i < n; i++) { // place up to n counters
    const open = firstOpenSnap(s, free[i]); // the next space that takes a counter
    if (open !== null) moveEntityToSnap(s, free[i].id, open.id); // put the piece in it
  }
  return s; // hand back the scene
}

/** The snaps a piece can go in (cells and hidden spaces; the leaf drawing takes none). */
function spaces(s: Scene) {
  return s.snaps.filter((sn) => sn.capacity > 0); // drop targets only
}

describe("the content ships both kinds", () => { // suite: both kinds ship
  it("has Coconut Spill for wholes 3 to 9 and Under the Leaf for wholes 5 to 10", () => { // test: wholes covered per kind
    expect(spill.length).toBeGreaterThan(0); // Coconut Spill is in CONTENT
    expect(hidden.length).toBeGreaterThan(0); // Under the Leaf is in CONTENT
    expect(new Set(spill.map(wholeOf))).toEqual(new Set([3, 4, 5, 6, 7, 8, 9])); // the catalogue's wholes
    expect(new Set(hidden.map(wholeOf))).toEqual(new Set([5, 6, 7, 8, 9, 10])); // the catalogue's wholes
  });

  it("picks the board from the fields: two shells for a whole other than ten, the leaf when covered", () => { // test: board choice per item
    for (const a of spill) expect(makeTenBoard(a), a.id).toBe("shells"); // Coconut Spill
    for (const a of hidden) expect(makeTenBoard(a), a.id).toBe("leaf"); // Under the Leaf
    for (const a of items.filter((x) => x.variant === undefined)) expect(makeTenBoard(a), a.id).toBe("raft"); // Make Ten
  });
});

describe("Coconut Spill: two shells holding the whole", () => { // suite: Coconut Spill
  for (const tier of ["concrete", "pictorial"] as const) { // run for each scene tier
    it(`@ ${tier}: exactly whole spaces, addend locked in the first shell, a tray of exactly the rest`, () => { // test: spaces, locked shell, tray
      for (const a of spill) { // each spill item
        const s = buildMakeTenScene(a, tier); // the board
        expect(spaces(s), a.id).toHaveLength(wholeOf(a)); // the shells hold the whole, never ten
        const first = s.snaps.filter((sn) => sn.a11yLabel.startsWith("first shell")); // the first shell's spaces
        const second = s.snaps.filter((sn) => sn.a11yLabel.startsWith("second shell")); // the second shell's spaces
        expect(first, a.id).toHaveLength(a.addend); // the known part
        expect(second, a.id).toHaveLength(missingPart(a)); // the rest
        expect(first.every((sn) => sn.occupants.length === 1), a.id).toBe(true); // all pre-filled
        const locked = [...s.entities.values()].filter((e) => e.data?.locked === 1); // the pre-fills
        expect(locked.every((e) => !e.draggable), a.id).toBe(true); // they never move
        expect(tray(s), a.id).toHaveLength(missingPart(a)); // the spilled coconuts: exactly the rest
      }
    });

    it(`@ ${tier}: the rest grades correct, one short does not, and the first shell's number is diagnosed`, () => { // test: grading and diagnosis
      for (const a of spill) { // each spill item
        const key = missingPart(a); // the answer
        const untouched = buildMakeTenScene(a, tier); // nothing moved
        expect(untouched.deriveAnswer(untouched), a.id).toEqual({ kind: "count", value: 0 }); // the locked coconuts never count
        const right = place(buildMakeTenScene(a, tier), key); // every spilled coconut in
        expect(gradeAnswer(a, right.deriveAnswer(right)).correct, a.id).toBe(true); // correct
        const short = place(buildMakeTenScene(a, tier), key - 1); // one short
        const g = gradeAnswer(a, short.deriveAnswer(short)); // graded
        expect(g.correct, a.id).toBe(false); // wrong
        if (key - 1 !== a.addend) expect(g.misconceptionTag, a.id).toBe("maketen.off-by-one"); // a count slip
        if (a.addend < key) { // only when the addend differs from the answer
          const repeat = place(buildMakeTenScene(a, tier), a.addend); // the first shell's number again
          expect(gradeAnswer(a, repeat.deriveAnswer(repeat)).misconceptionTag, a.id).toBe("maketen.repeated-addend"); // the reversal
        }
      }
    });
  }
});

describe("Under the Leaf: a basket you can see and a leaf the rest hide under", () => { // suite: Under the Leaf
  for (const tier of ["concrete", "pictorial"] as const) { // run for each scene tier
    it(`@ ${tier}: addend locked in the basket, a hidden space per one in all, a tray of the whole`, () => { // test: basket, hidden spaces, tray
      for (const a of hidden) { // each hidden item
        const s = buildMakeTenScene(a, tier); // the board
        const basket = s.snaps.filter((sn) => sn.a11yLabel.startsWith("basket")); // the part you can see
        const under = s.snaps.filter((sn) => sn.drawnAs === LEAF_SNAP_ID); // the spaces under the leaf
        expect(basket, a.id).toHaveLength(a.addend); // exactly the known part, never a ten-frame
        expect(basket.every((sn) => sn.occupants.length === 1), a.id).toBe(true); // all pre-filled
        expect(under, a.id).toHaveLength(wholeOf(a)); // room for any guess up to the whole
        expect(tray(s), a.id).toHaveLength(wholeOf(a)); // the child must find how many, not empty the tray
        const leaf = s.snaps.find((sn) => sn.id === LEAF_SNAP_ID)!; // the leaf drawing
        expect(leaf.capacity).toBe(0); // it holds nothing itself
        expect(leaf.accepts).toEqual([]); // and takes no piece
      }
    });

    it(`@ ${tier}: the hidden number grades correct; the whole and the visible number are diagnosed`, () => { // test: grading and diagnosis
      for (const a of hidden) { // each hidden item
        const key = missingPart(a); // how many hide
        const right = place(buildMakeTenScene(a, tier), key); // that many on the leaf
        expect(gradeAnswer(a, right.deriveAnswer(right)).correct, a.id).toBe(true); // correct
        const all = place(buildMakeTenScene(a, tier), wholeOf(a)); // the whole on the leaf
        const tag = gradeAnswer(a, all.deriveAnswer(all)).misconceptionTag; // the diagnosis
        expect(tag, a.id).toBe(wholeOf(a) === 10 ? "maketen.filled-to-ten-total" : "bond.part-as-whole"); // gave the whole, not the part
        expect(a.misconceptionTags, a.id).toContain(tag); // the item declares the tag its board can produce
        if (a.addend !== key) { // only when the visible number differs from the answer
          const seen = place(buildMakeTenScene(a, tier), a.addend); // the visible number again
          expect(gradeAnswer(a, seen.deriveAnswer(seen)).misconceptionTag, a.id).toBe("maketen.repeated-addend"); // the reversal
        }
      }
    });
  }

  it("the leaf is the same size for every item with the same whole, so it never shows the answer", () => { // test: leaf size depends on the whole only
    for (const w of [5, 6, 7, 8, 9, 10]) { // each whole that ships
      const sizes = new Set(hidden.filter((a) => wholeOf(a) === w).map((a) => JSON.stringify(makeTenLayout(a).leaf && { w: makeTenLayout(a).leaf!.w, h: makeTenLayout(a).leaf!.h }))); // the leaf's size per item
      expect(sizes.size, `whole ${w}`).toBe(1); // one size per whole
    }
  });
});

describe("both kinds: geometry and the keyboard path", () => { // suite: geometry and keyboard
  const twoPart = [...spill, ...hidden]; // the two-part boards
  for (const tier of ["concrete", "pictorial"] as const) { // run for each scene tier
    it(`@ ${tier}: ArrowUp from every tray piece aims at an open space, and the keyboard can fill them all`, () => { // test: keyboard fills every space
      for (const a of twoPart) { // each two-part item
        const s = buildMakeTenScene(a, tier); // the board
        for (const piece of tray(s)) { // each tray piece
          const aim = nearestSnapInDirection(piece, s.snaps, "up"); // the space the arrow picks
          expect(aim, `${a.id} ${piece.id}`).not.toBeNull(); // there is one
          const snap = s.snaps.find((sn) => sn.id === aim)!; // that space
          expect(snap.capacity, a.id).toBe(1); // a real space, never the leaf drawing
          expect(snap.occupants, a.id).toHaveLength(0); // and open
        }
        // Pick up, aim up, drop, one piece after another (the Stage's keyboard move): every space fills.
        const room = spaces(s).filter((sn) => sn.occupants.length === 0).length; // open spaces at the start
        for (const piece of tray(s).slice(0, room)) { // drop pieces one by one
          const aim = nearestSnapInDirection(piece, s.snaps, "up"); // the arrow's aim for this piece now
          expect(aim, `${a.id} ${piece.id}`).not.toBeNull(); // still an open space above
          moveEntityToSnap(s, piece.id, aim!); // drop it there
        }
        expect(spaces(s).every((sn) => sn.occupants.length === 1), a.id).toBe(true); // nothing left empty
      }
    });

    it(`@ ${tier}: every space, piece and drawing sits inside the board's drawn bounds or the tray below them`, () => { // test: everything sits inside the drawn bounds
      for (const a of twoPart) { // each two-part item
        const s = buildMakeTenScene(a, tier); // the board
        const { bounds, parts, leaf } = makeTenLayout(a); // the drawings
        for (const sn of spaces(s)) { // each space
          const inPart = [...parts, ...(leaf ? [leaf] : [])].some((p) => sn.pos.x > p.x && sn.pos.x < p.x + p.w && sn.pos.y > p.y && sn.pos.y < p.y + p.h); // inside a shell, the basket or the leaf
          expect(inPart, `${a.id} ${sn.id}`).toBe(true); // the space lies inside a drawing
        }
        for (const e of tray(s)) expect(e.pos.y, a.id).toBeGreaterThan(bounds.y + bounds.h); // the tray is below the board
        for (const p of parts) expect(p.x + p.w, a.id).toBeLessThanOrEqual(bounds.x + bounds.w); // drawings inside the bounds
      }
    });
  }
});
