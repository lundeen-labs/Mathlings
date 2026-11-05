import { describe, it, expect } from "vitest";
import { ANIMALS } from "../game/characters";
import { MATHLINGS, REGIONS } from "./catalog";
import { FRIENDS, friendConcepts, friendshipHearts, guideForMathling, PRACTICE } from "./friends";
import { friendshipWords } from "./FriendshipMoment";

const ALL = new Set(MATHLINGS.map((m) => m.id));

describe("Jungle Friends", () => {
  it("has every one of the ten animals exactly once", () => {
    expect(FRIENDS.map((f) => f.animal).sort()).toEqual(Object.keys(ANIMALS).sort());
  });

  it("only uses the stored Mathling ids, so progress saved before the revamp still counts", () => {
    for (const f of FRIENDS) {
      expect(f.mathlingIds.length, f.animal).toBeGreaterThan(0);
      for (const id of f.mathlingIds) expect(ALL.has(id), `${f.animal}:${id}`).toBe(true);
      expect(new Set(f.mathlingIds).size, f.animal).toBe(f.mathlingIds.length);
    }
    // Every skill grows at least one friendship besides Journey's.
    for (const id of ALL) {
      expect(FRIENDS.filter((f) => f.animal !== "journey" && f.mathlingIds.includes(id)).length, id).toBeGreaterThan(0);
    }
  });

  it("each station guide grows with exactly its station's skills", () => {
    for (const region of REGIONS) {
      const friend = FRIENDS.find((f) => f.animal === region.guide);
      const skills = MATHLINGS.filter((m) => m.region === region.id).map((m) => m.id);
      expect([...(friend?.mathlingIds ?? [])].sort(), region.id).toEqual(skills.sort());
    }
  });

  it("Newton grows at the gateway checkpoints and Journey with every skill", () => {
    const newton = FRIENDS.find((f) => f.animal === "newton");
    expect([...(newton?.mathlingIds ?? [])].sort()).toEqual(MATHLINGS.filter((m) => m.gateway).map((m) => m.id).sort());
    const journey = FRIENDS.find((f) => f.animal === "journey");
    expect(journey?.mathlingIds.length).toBe(MATHLINGS.length);
  });

  it("hearts are a pure count of mastered skills: same progress, same hearts", () => {
    const beaker = FRIENDS.find((f) => f.animal === "beaker");
    if (!beaker) throw new Error("no beaker");
    expect(friendshipHearts(beaker, new Set())).toBe(0);
    expect(friendshipHearts(beaker, new Set(["tally", "howmany"]))).toBe(2);
    expect(friendshipHearts(beaker, ALL)).toBe(4);
    expect(friendshipHearts(beaker, new Set(["howmany", "tally"]))).toBe(friendshipHearts(beaker, new Set(["tally", "howmany"])));
    expect(friendConcepts(beaker)).toEqual(["Counting", "How many in all", "More & less", "Counting from any number"]); // in catalog order
  });

  it("Palette grows with the first skill of each place, Sage and Zen with their own places' skills", () => {
    const palette = FRIENDS.find((f) => f.animal === "palette");
    const firsts = REGIONS.map((r) => MATHLINGS.find((m) => m.skill === r.skills[0])?.id);
    expect([...(palette?.mathlingIds ?? [])].sort()).toEqual([...firsts].sort());
    expect(FRIENDS.find((f) => f.animal === "sage")?.mathlingIds).toEqual(["peeka", "oneup", "biggie"]); // Jaguar Rocks
    expect(FRIENDS.find((f) => f.animal === "zen")?.mathlingIds).toEqual(["hopsy", "bondi", "fable", "fivey"]); // Hammock Hollow
    // Wave 1b (contract E4, E5): Lily Pond and Seesaw River gain skills after their first, so Palette's hearts stay put.
    expect(FRIENDS.find((f) => f.animal === "rhythm")?.mathlingIds).toEqual(["tenny", "sumo", "onny", "twinny"]);
    expect(FRIENDS.find((f) => f.animal === "pixel")?.mathlingIds).toEqual(["equa", "riddle", "hefty"]);
    expect(FRIENDS.find((f) => f.animal === "palette")?.mathlingIds).toEqual(["tally", "tenny", "teenie", "equa", "peeka", "hopsy"]);
  });

  it("a mastered skill's moment belongs to its station guide, praising the practice", () => {
    const tally = MATHLINGS.find((m) => m.id === "tally");
    const howmany = MATHLINGS.find((m) => m.id === "howmany");
    if (!tally || !howmany) throw new Error("catalog changed");
    expect(guideForMathling(tally)).toBe("beaker");
    expect(friendshipWords([tally], new Set(["tally"]))).toEqual({
      headline: "Beaker is your friend now!",
      praise: "You kept practising counting until you knew it.",
    });
    expect(friendshipWords([howmany], new Set(["tally", "howmany"])).headline).toBe("You and Beaker are even closer friends!");
    for (const m of MATHLINGS) {
      expect(PRACTICE[m.id], m.id).toBeTruthy();
      expect(friendshipWords([m], ALL).praise).not.toMatch(/clever|smart|genius|best/i);
    }
  });
});
