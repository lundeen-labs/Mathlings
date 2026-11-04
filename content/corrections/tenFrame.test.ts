import { describe, it, expect } from "vitest";
import { TEN_FRAME_CORRECTIONS } from "./tenFrame";
import { PRODUCIBLE_TEN_FRAME } from "../../player/diagnosers/tenFrame";
import { CORRECTIONS } from "../misconceptions";
import { BANNED_CHILD_WORDS } from "../../story/terms";

/** The Wave 1a tags this family added (the two legacy tags' copy is frozen). */
const NEW_TAGS = ["count.double-counted", "count.skipped", "onemore.no-change", "onemore.wrong-direction", "join.repeated-start"];

const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter((s) => s.trim() !== "");

describe("TEN_FRAME_CORRECTIONS", () => {
  it("has a correction for every tag any ten-frame kind can emit, and reaches CORRECTIONS", () => {
    for (const tags of Object.values(PRODUCIBLE_TEN_FRAME)) {
      for (const tag of tags) {
        expect(TEN_FRAME_CORRECTIONS[tag], tag).toBeDefined();
        expect(CORRECTIONS[tag], tag).toBe(TEN_FRAME_CORRECTIONS[tag]);
      }
    }
  });

  it("keys each correction by its own tag, with words to say, words to show and an icon", () => {
    for (const [tag, c] of Object.entries(TEN_FRAME_CORRECTIONS)) {
      expect(c.tag).toBe(tag);
      expect(c.speech.trim().length, tag).toBeGreaterThan(0);
      expect(c.caption.trim().length, tag).toBeGreaterThan(0);
      expect(c.icon.trim().length, tag).toBeGreaterThan(0);
    }
  });

  it("writes the new corrections short and kind: 14 words a sentence at most, no banned words", () => {
    for (const tag of NEW_TAGS) {
      const c = TEN_FRAME_CORRECTIONS[tag];
      for (const text of [c.speech, c.caption]) {
        for (const s of sentences(text)) expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(14);
        for (const w of BANNED_CHILD_WORDS) expect(text.toLowerCase(), text).not.toMatch(new RegExp(String.raw`\b${w}\b`));
      }
    }
  });

  it("names what is true on the story board and on the dots alike: no bananas, fireflies or frogs", () => {
    for (const tag of NEW_TAGS) {
      const c = TEN_FRAME_CORRECTIONS[tag];
      expect(`${c.speech} ${c.caption}`, tag).not.toMatch(/banana|firefl|frog|jar|basket|log\b|dot/i);
    }
  });

  it("tells Firefly Count's miscount to count every one again, true whatever the jar holds", () => {
    // The jar is optional and the diagnoser sees only the numeral: some fireflies may still be outside, so the
    // words never send the child to the jar's spaces, and never ask for a tap that would move a firefly.
    for (const tag of ["count.double-counted", "count.skipped"]) {
      const { speech, caption } = TEN_FRAME_CORRECTIONS[tag];
      expect(speech, tag).toMatch(/\bCount (every|each) one\b/);
      expect(`${speech} ${caption}`, tag).not.toMatch(/\bspaces?\b|\bfull\b|\btap\b|left out/i);
    }
  });

  it("drops to the concrete board only for the one reversal (one more and one less swapped)", () => {
    expect(TEN_FRAME_CORRECTIONS["onemore.wrong-direction"].cpaHint).toBe("drop-to-concrete");
    for (const tag of ["count.double-counted", "count.skipped", "onemore.no-change", "join.repeated-start"]) {
      expect(TEN_FRAME_CORRECTIONS[tag].cpaHint, tag).toBe("stay");
    }
  });
});
