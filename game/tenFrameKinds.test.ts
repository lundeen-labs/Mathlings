/**
 * Copy, skins and boards of the curriculum's ten-frame kinds (Firefly Count, One More Banana, Hop On
 * the Log, Hop Off the Log). Over every shipped item: the ask and the praise state the item's own
 * numbers (from core/answerKey.ts) and match the board drawn, Firefly Count never gives away the count,
 * Zen's two kinds speak slowly and live in Hammock Hollow, and each kind wears its own piece skin.
 */
import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types"; // the activity type
import { CONTENT } from "../content"; // every shipped item
import { frameChange, framePrefill } from "../core/answerKey"; // the answer key's opening count and change
import { pieceLabel, praiseFor, skinFor, storyFor } from "./story"; // the copy and skin lookups under test
import { boardThemeFor, regionByType } from "./guides"; // the board theme and region lookups under test

type TenFrame = Extract<Activity, { type: "ten_frame_build" }>; // the ten-frame items

/** The shipped items of one ten-frame kind (by variant). */
function itemsOf(variant: string): TenFrame[] {
  return CONTENT.filter((a): a is TenFrame => a.type === "ten_frame_build" && a.variant === variant); // that kind's items
}

/** The whole numbers a sentence says, in order ("4 frogs ... 3 more" → [4, 3]). */
function numbersIn(text: string): number[] {
  return [...text.matchAll(/\d+/g)].map((m) => Number(m[0])); // every run of digits
}

/** Hurry words and timers the writing rules ban from every line a child hears. */
const HURRY = /\b(quick|quickly|hurry|fast|timer|seconds?|before time)\b/i;

describe("Firefly Count (scatter)", () => { // groups the Firefly Count checks
  it("asks to count the scattered set without saying how many, at both tiers", () => { // proves the ask gives no number at either tier
    for (const a of itemsOf("scatter")) { // check each scatter item
      for (const tier of ["concrete", "pictorial"] as const) { // check the story tier and the dots tier
        const ask = storyFor(a, tier).ask; // what Beaker says
        expect(numbersIn(ask), a.id).toEqual([]); // the count is the task, so no number is given
        expect(ask).toMatch(tier === "concrete" ? /firefl/ : /dot/); // names what is on the board
        expect(ask).not.toMatch(HURRY); // no hurry words
      }
    }
  });

  it("praise names the counting and the count", () => { // proves the praise names the counting and the count
    for (const a of itemsOf("scatter")) { // check each scatter item
      expect(praiseFor(a, true)).toBe(`Wow! You put each firefly in the jar and counted ${a.target}!`); // Beaker's cheer, the process, the count
      expect(praiseFor(a, false, "pictorial")).toBe(`You kept trying! You moved each dot into the ten-frame and counted ${a.target}!`); // the dots tier
    }
  });

  it("fireflies are their own skin, in a jar", () => { // proves fireflies have their own skin and a jar board
    const a = itemsOf("scatter")[0]; // any item
    expect(skinFor(a, "counter")).toBe("firefly"); // a firefly piece
    expect(skinFor(a, "counter", "pictorial")).toBe("dot"); // a dot when drawn
    expect(pieceLabel("counter 3", "counter", "firefly")).toBe("firefly 3"); // the screen reader's name
    expect(boardThemeFor(a)).toBe("jar"); // the jar board
    expect(regionByType(a)).toBe("number_meadow"); // Banana Grove
  });
});

describe("One More Banana (fill_to)", () => { // groups the One More Banana checks
  it("states the bananas now and the number wanted, one apart", () => { // proves the ask gives the count now and the wanted number, one apart
    for (const a of itemsOf("fill_to")) { // check each fill-to item
      const start = framePrefill(a); // in the basket now
      expect(Math.abs(frameChange(a))).toBe(1); // one more or one less
      expect(numbersIn(storyFor(a).ask), a.id).toEqual([start, a.target]); // now, then wanted
      expect(numbersIn(storyFor(a, "pictorial").ask), a.id).toEqual([start, a.target]); // same numbers on the dots
    }
  });

  it("praise names adding one or taking one out", () => { // proves the praise says adding one or taking one out
    const more = itemsOf("fill_to").find((a) => a.start === 4 && a.target === 5)!; // 4 → 5
    const less = itemsOf("fill_to").find((a) => a.start === 4 && a.target === 3)!; // 4 → 3
    expect(praiseFor(more, true)).toBe("Wow! You added one banana. 4 and one more is 5!"); // one more
    expect(praiseFor(less, true)).toBe("Wow! You took one banana out. One less than 4 is 3!"); // one less
    expect(praiseFor(less, true, "pictorial")).toBe("Wow! You took one dot out. One less than 4 is 3!"); // dots tier
    expect(boardThemeFor(more)).toBe("basket"); // Beaker's basket
  });
});

describe("Hop On and Hop Off the Log (Zen, Hammock Hollow)", () => { // groups the Hop On and Hop Off the Log checks
  it("every ask is Zen's slow voice and states the frogs on the log and how many hop", () => { // proves the ask is Zen's slow voice and gives both numbers
    for (const variant of ["join", "separate"] as const) { // check the join kind and the separate kind
      for (const a of itemsOf(variant)) { // check each item of that kind
        const start = framePrefill(a); // frogs on the log at the start
        const n = Math.abs(frameChange(a)); // how many hop on or off
        const ask = storyFor(a).ask; // what Zen says
        expect(ask.startsWith("Mmm, slowly."), a.id).toBe(true); // Zen's calm opener
        expect(numbersIn(ask), a.id).toEqual([start, n]); // the two given numbers, never the answer
        expect(ask).toMatch(variant === "join" ? /hop on/ : /hop off into the pond/); // matches the move on the board
        expect(ask).not.toMatch(HURRY); // no hurry words
        expect(numbersIn(storyFor(a, "pictorial").ask), a.id).toEqual([start, n]); // same numbers on the dots
        expect(regionByType(a)).toBe("hammock_hollow"); // Zen's hollow
        expect(boardThemeFor(a)).toBe("log"); // Zen's log
        expect(skinFor(a, "counter")).toBe("pondfrog"); // little frogs, not Rhythm
      }
    }
  });

  it("praise names the frogs moved and the finished sum or difference", () => { // proves the praise names the frogs moved and the result
    const on = itemsOf("join").find((a) => a.start === 4 && a.target === 7)!; // 4 + 3
    const off = itemsOf("separate").find((a) => a.start === 7 && a.target === 5)!; // 7 − 2
    expect(praiseFor(on, true)).toBe("Mmm, slowly and surely! You helped 3 more frogs hop on. 4 and 3 more make 7!"); // Zen's cheer
    expect(praiseFor(off, false)).toBe("You kept trying! You helped 2 frogs hop off. 7 take away 2 leaves 5!"); // persistence lead
    expect(praiseFor(off, true, "pictorial")).toBe("Mmm, slowly and surely! You took 2 dots out. 7 take away 2 leaves 5!"); // dots tier
    expect(praiseFor(on, true, "abstract")).toBe("Mmm, slowly and surely! You found the missing number: 4 + 3 = 7!"); // the sentence tier
    // the abstract tier for the take-away item
    expect(praiseFor(off, true, "abstract")).toBe("Mmm, slowly and surely! You found the missing number: 7 − 2 = 5!");
  });

  it("names a frog piece for a screen reader", () => { // proves a frog piece gets a screen-reader name
    expect(pieceLabel("counter 2", "counter", "pondfrog")).toBe("frog 2"); // "frog 2"
  });
});
