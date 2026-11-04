import { describe, it, expect, vi } from "vitest";
import type { Activity } from "../core/types";
import { narrationLineId } from "./lineId";

// The map and session hook modules are empty until their packages add lines; here each returns one
// line, to show that whatever they return is listed for narration under its own kind.
vi.mock("../worldmap/mapLines", () => ({ mapLines: () => [{ text: "Banana Grove. Math, counting.", speaker: "newton" }] }));
vi.mock("../shell/sessionLines", () => ({
  sessionLines: () => [{ text: "Shall we try an easier way?", speaker: "beaker" }],
  hostedAskLines: () => [{ text: "Put 6 bananas on the raft!", speaker: "beaker" }],
}));

const { allNarrationLines } = await import("./lines");

describe("allNarrationLines: the map and session hooks", () => {
  it("lists the Jungle map's own lines in their speaker's voice, tagged map", () => {
    const line = allNarrationLines([]).find((l) => l.id === narrationLineId("Banana Grove. Math, counting.", "newton"));
    expect(line).toMatchObject({ text: "Banana Grove. Math, counting.", speaker: "newton", kinds: ["map"] });
  });

  it("lists the learning session's own lines in their speaker's voice, tagged session", () => {
    const line = allNarrationLines([]).find((l) => l.id === narrationLineId("Shall we try an easier way?", "beaker"));
    expect(line).toMatchObject({ text: "Shall we try an easier way?", speaker: "beaker", kinds: ["session"] });
  });

  it("lists a warm-up's ask on its host's board in the guide's voice, tagged hosted", () => {
    const line = allNarrationLines([]).find((l) => l.id === narrationLineId("Put 6 bananas on the raft!", "beaker"));
    expect(line).toMatchObject({ text: "Put 6 bananas on the raft!", speaker: "beaker", kinds: ["hosted"] });
  });
});

describe("allNarrationLines: only the tiers an item can be played at", () => {
  const base = { skills: ["number_sense.cardinality"], cpa: "concrete" as const, promptAudio: "a" };
  const texts = (items: Activity[]) => new Set(allNarrationLines(items).map((l) => l.text));
  const ABSTRACT_ASK = "Can you help me? What number goes in the box?";

  it("lists a ten-frame item's lines at all three tiers, the pad's hints included", () => {
    const said = texts([{ ...base, id: "t", type: "ten_frame_build", target: 7, frames: 1 }]);
    expect(said.has(ABSTRACT_ASK)).toBe(true);
    expect([...said].some((t) => t.startsWith("Read the number sentence again."))).toBe(true);
  });

  it("leaves out the abstract tier of a kind that stops at pictorial: no sentence ask, praise or pad hints", () => {
    const said = texts([{ ...base, id: "s", type: "ten_frame_build", variant: "scatter", scatterSeed: 1, target: 7, frames: 1 }]);
    expect(said.has(ABSTRACT_ASK)).toBe(false);
    expect([...said].some((t) => t.includes("You found the missing number"))).toBe(false);
    expect([...said].some((t) => t.startsWith("Read the number sentence again."))).toBe(false);
    expect([...said].some((t) => t.includes("dots in the ten-frame") || t.includes("dot in the ten-frame"))).toBe(true); // pictorial ask kept
  });
});
