/**
 * The copy and the board choice of Coconut Spill (#32) and Under the Leaf (#33), over every shipped
 * item: the guide who hosts it (Zen in Hammock Hollow; Rhythm at Lily Pond for ten in all), the ask
 * at the concrete and pictorial tiers stating the item's own numbers and never the missing part, the
 * process praise naming what the child did, the pieces' skins, the abstract sentence ("8 = 5 + ?"),
 * and the writing rules (no hurry words, no ability praise).
 */

import { describe, it, expect } from "vitest"; // test runner API
import type { Activity } from "../core/types"; // Activity type for the make-ten items
import { CONTENT } from "../content"; // the shipped content to test
import { missingPart, wholeOf } from "../core/answerKey"; // answer-key helpers
import { FIRST_TRY_CHEER, praiseFor, skinFor, storyFor } from "./story"; // story copy helpers under test
import { boardThemeFor, guideFor, regionOf } from "./guides"; // guide and board theme helpers under test
import { abstractSentence, answerFromEntry, correctEntry, sentenceText } from "../manipulatives/abstractSentence"; // the pad's sentence and the Answer a typed number commits
import { gradeAnswer } from "../player/kernel"; // the grader

type MakeTen = Extract<Activity, { type: "make_ten" }>; // a make-ten item
const spill = CONTENT.filter((a): a is MakeTen => a.type === "make_ten" && a.variant === "spill"); // Coconut Spill
const hidden = CONTENT.filter((a): a is MakeTen => a.type === "make_ten" && a.variant === "hidden"); // Under the Leaf
const both = [...spill, ...hidden]; // the two kinds

/** True when `text` says the number `n` as a bare numeral. */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // not part of another number
}

/** Words the writing rules ban: hurry and timer words, and praise of the child instead of the work. */
const BANNED = /\b(hurry|quick|quickly|fast|timer|seconds|smart|clever|genius)\b/i;

describe("who hosts the two kinds", () => { // which guide hosts each kind
  it("Coconut Spill is Zen's, in Hammock Hollow, on two coconut shells", () => { // Coconut Spill is hosted by Zen on two shells
    for (const a of spill) { // check each Coconut Spill item
      expect(regionOf(a), a.id).toBe("hammock_hollow"); // by its first skill, number bonds
      expect(guideFor(a), a.id).toBe("zen"); // Zen the Sloth
      expect(boardThemeFor(a), a.id).toBe("shells"); // two coconut shells
    }
  });

  it("Under the Leaf is Zen's for wholes under ten and Rhythm's (Lily Pond) for ten in all", () => { // Under the Leaf is hosted by Zen or Rhythm by whole
    for (const a of hidden) { // check each Under the Leaf item
      const ten = wholeOf(a) === 10; // the partner-to-ten items
      expect(regionOf(a), a.id).toBe(ten ? "fact_forest" : "hammock_hollow"); // by the first skill
      expect(guideFor(a), a.id).toBe(ten ? "rhythm" : "zen"); // the host
      expect(boardThemeFor(a), a.id).toBe("leaf"); // the basket and the leaf
    }
  });

  it("the story pieces: coconuts in the shells, bananas under the leaf, dots at the pictorial tier", () => { // piece skins at each tier
    for (const a of spill) expect(skinFor(a, "counter"), a.id).toBe("coconut"); // Zen's coconuts
    for (const a of hidden) expect(skinFor(a, "counter"), a.id).toBe("banana"); // the hiding bananas
    for (const a of both) expect(skinFor(a, "counter", "pictorial"), a.id).toBe("dot"); // marks
  });
});

describe("the ask states the item's numbers and never the missing part", () => { // the ask states the numbers, never the missing part
  for (const tier of ["concrete", "pictorial"] as const) { // at each tier
    it(`@ ${tier}`, () => { // one test per tier
      for (const a of both) { // check each item of both kinds
        const { ask } = storyFor(a, tier); // what the guide says
        const c = missingPart(a); // the answer
        expect(says(ask, wholeOf(a)), `${a.id}: ${ask}`).toBe(true); // how many in all
        expect(says(ask, a.addend), `${a.id}: ${ask}`).toBe(true); // the part already shown
        if (c !== a.addend && c !== wholeOf(a)) expect(says(ask, c), `${a.id}: ${ask}`).toBe(false); // finding it is the task
        if (wholeOf(a) !== 10) expect(ask, a.id).not.toMatch(/\bten\b|(^|[^0-9])10([^0-9]|$)/i); // never implies ten
        expect(ask, a.id).not.toMatch(BANNED); // no hurry words
        expect(ask, a.id).toMatch(a.variant === "spill" ? /second shell/ : /leaf/); // names the place the pieces go, as the board draws it
        expect(ask, a.id).toMatch(tier === "pictorial" ? /dot/ : a.variant === "spill" ? /coconut/ : /banana/); // names the pieces on screen
      }
    });
  }

  it("speaks in the host's voice: Zen slow and calm, Rhythm musical", () => { // the ask opens in the host's voice
    for (const a of both) { // check each item of both kinds
      const { ask } = storyFor(a); // the concrete ask
      expect(ask.startsWith(guideFor(a) === "zen" ? "Mmm, slowly." : "Plip, plop!"), `${a.id}: ${ask}`).toBe(true); // the guide's opener
    }
  });

});

describe("praise names what the child did, with the item's own numbers", () => { // praise names what the child did
  for (const tier of ["concrete", "pictorial"] as const) { // at each tier
    it(`@ ${tier}`, () => { // one test per tier
      for (const a of both) { // check each item of both kinds
        const c = missingPart(a); // the part the child found
        const first = praiseFor(a, true, tier); // a first try
        const later = praiseFor(a, false, tier); // after a miss
        expect(first.startsWith(FIRST_TRY_CHEER[regionOf(a)]), `${a.id}: ${first}`).toBe(true); // the host's cheer names the work
        expect(later.startsWith("You kept trying!"), a.id).toBe(true); // the persistence is what gets named
        expect(first, a.id).toContain(`${a.addend} and ${c} make ${wholeOf(a)}!`); // the parts and the whole
        expect(first, a.id).toMatch(a.variant === "spill" ? /You put \d+ \w+ in the second shell/ : /You found the \d+ hiding under the leaf/); // what the child did
        expect(first, a.id).not.toMatch(BANNED); // never "smart"
        if (a.variant === "spill") expect(first, a.id).toMatch(tier === "pictorial" ? /dots?\b/ : /coconuts?\b/); // the pieces on screen
      }
    });
  }

  it("Hammock Hollow's first-try cheer is Zen's calm one", () => { // Hammock Hollow cheers calmly
    expect(FIRST_TRY_CHEER.hammock_hollow).toMatch(/^Mmm/); // slow and calm
  });
});

describe("the abstract tier writes the whole first, as the catalogue row does", () => { // the abstract tier writes the whole first
  it("whole = addend + ?, with the missing part in the box and room on the pad for it", () => { // the sentence is whole = addend + ? with room on the pad
    for (const a of both) { // check each item of both kinds
      const s = abstractSentence(a); // the sentence
      expect(sentenceText(s), a.id).toBe(`${wholeOf(a)} = ${a.addend} + ?`); // "8 = 5 + ?"
      expect(correctEntry(a), a.id).toBe(missingPart(a)); // the answer key's number
      expect(String(correctEntry(a)).length, a.id).toBeLessThanOrEqual(s.maxDigits); // it fits the pad
      expect(praiseFor(a, true, "abstract"), a.id).toContain(`${wholeOf(a)} = ${a.addend} + ${missingPart(a)}`); // the finished sentence
      for (let v = 0; v <= 99; v++) { // try every pad entry 0..99
        expect(gradeAnswer(a, answerFromEntry(a, v)).correct, `${a.id} entry ${v}`).toBe(v === missingPart(a)); // only the key grades correct on the pad
      }
    }
  });

  it("the original Make Ten keeps addend + ? = 10", () => { // the original Make Ten keeps its sentence form
    const original = CONTENT.find((a): a is MakeTen => a.type === "make_ten" && a.variant === undefined)!; // a Make Ten item
    expect(sentenceText(abstractSentence(original))).toBe(`${original.addend} + ? = 10`); // unchanged
  });
});
