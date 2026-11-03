// The child's name rules: valid names, trimming, the 20-character cap, refusing empty, symbol-only
// and blocked input; and the name slot filled or removed cleanly.
import { describe, expect, it } from "vitest";
import { checkName, nameHalves, personalise } from "./profile";

describe("checkName", () => {
  it("accepts letters of any alphabet with spaces, hyphens and apostrophes", () => {
    for (const n of ["Mia", "Jean-Luc", "O'Neil", "Zoë", "José María", "Nguyễn", "D’Andre"]) expect(checkName(n), n).toEqual({ ok: true, name: n }); // each is a valid name
  });

  it("trims the edges and collapses inner spaces", () => {
    expect(checkName("   Ana    Sofia  ")).toEqual({ ok: true, name: "Ana Sofia" }); // one clean form
  });

  it("caps the name at 20 characters", () => {
    expect(checkName("A".repeat(20)).ok).toBe(true); // exactly 20 is fine
    expect(checkName("A".repeat(21))).toEqual({ ok: false, problem: "too-long" }); // 21 is refused
  });

  it("refuses empty, symbol-only, digit and emoji input", () => {
    expect(checkName("   ")).toEqual({ ok: false, problem: "empty" }); // spaces only
    expect(checkName("--")).toEqual({ ok: false, problem: "no-letters" }); // punctuation only
    expect(checkName("Mia2")).toEqual({ ok: false, problem: "characters" }); // a digit
    expect(checkName("Mia 😀")).toEqual({ ok: false, problem: "characters" }); // an emoji
    expect(checkName("<b>")).toEqual({ ok: false, problem: "characters" }); // markup
  });

  it("refuses a blocked word, whole-word and case-blind, but not a name that only contains its letters", () => {
    expect(checkName("Shit")).toEqual({ ok: false, problem: "not-allowed" }); // a blocked word
    expect(checkName("Dickens").ok).toBe(true); // a real name containing the letters, not the word
  });
});

describe("personalise", () => {
  it("fills the slot with the name", () => {
    expect(personalise("Great job, {name}!", "Mia")).toBe("Great job, Mia!"); // the name goes in
  });

  it("removes the slot and its comma cleanly when there is no name", () => {
    expect(personalise("Great job, {name}!", null)).toBe("Great job!"); // trailing slot
    expect(personalise("{name}, look at this!", null)).toBe("Look at this!"); // leading slot, capital kept
    expect(personalise("Welcome back {name}!", null)).toBe("Welcome back!"); // slot with no comma
  });

  it("leaves a line without a slot alone", () => {
    expect(personalise("Count the bananas.", "Mia")).toBe("Count the bananas."); // unchanged
  });
});

describe("nameHalves", () => {
  it("splits a template at the slot", () => {
    expect(nameHalves("Great job, {name}!")).toEqual({ before: "Great job,", after: "!" }); // two halves
    expect(nameHalves("Count the bananas.")).toBeNull(); // no slot, no halves
  });
});
