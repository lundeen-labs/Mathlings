import { describe, it, expect, vi } from "vitest";
import type { PieceSkin, Story } from "../game/story";
import { concreteNoun } from "./ActivityPlayer";

/**
 * "Show me with ..." for a concrete story this test writes itself (Wave 1b's kinds have no copy until their
 * packages land it): `storyFor` is replaced for the items named `story:<prop>:<pieces>`, every other item
 * keeps its real story.
 */
vi.mock("../game/story", async (importOriginal) => {
  const real = await importOriginal<typeof import("../game/story")>();
  return {
    ...real,
    storyFor: (activity: Parameters<typeof real.storyFor>[0], level?: Parameters<typeof real.storyFor>[1]): Story => {
      const [tag, prop, pieces] = activity.id.split(":");
      if (tag !== "story") return real.storyFor(activity, level);
      return { ask: "Help me!", icon: "", prop: prop as PieceSkin, pieces: pieces ?? "" };
    },
  };
});

const item = (prop: string, pieces: string) => ({
  id: `story:${prop}:${pieces}`,
  type: "compare_quantity" as const,
  a: 3,
  b: 4,
  skills: [],
  cpa: "pictorial" as const,
  promptAudio: "p",
});

describe("concreteNoun — what 'Show me with ...' names", () => {
  it("names the story prop's things first: birds for Nest Story's bird", () => {
    expect(concreteNoun(item("bird", "birds"))).toBe("birds");
    expect(concreteNoun(item("bird", "anything"))).toBe("birds"); // the prop wins over the pieces
    expect(concreteNoun(item("coconut", "coconuts"))).toBe("coconuts");
  });

  it("falls back to the concrete story's own pieces when its prop has no noun (Wave 1b's spots and things)", () => {
    expect(concreteNoun(item("dot", "spots"))).toBe("spots");
    expect(concreteNoun(item("plain", "things"))).toBe("things");
    expect(concreteNoun(item("mango", "things"))).toBe("things"); // an object prop names nothing on its own
    expect(concreteNoun(item("plain", "fingers"))).toBe("fingers"); // Five-Finger Facts' hands, as before
  });

  it("says real things only when neither the prop nor the pieces name anything", () => {
    expect(concreteNoun(item("plain", ""))).toBe("real things");
  });
});
