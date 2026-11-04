import { describe, it, expect } from "vitest";
import { tenFramePraise, tenFrameStory } from "./tenFrame";
import { praiseFor, storyFor } from "../story";
import { CONTENT } from "../../content";
import { kindKey, tiersFor } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import { BANNED_CHILD_WORDS } from "../../story/terms";

type TenFrame = ActivityOf<"ten_frame_build">;
const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };
const scatter: TenFrame = { ...base, id: "s", type: "ten_frame_build", variant: "scatter", target: 7, frames: 1, scatterSeed: 71 };
const more: TenFrame = { ...base, id: "m", type: "ten_frame_build", variant: "fill_to", prefill: 4, target: 5, frames: 1 };
const less: TenFrame = { ...more, id: "l", prefill: 1, target: 0 };
const join: TenFrame = { ...base, id: "j", type: "ten_frame_build", variant: "join", prefill: 4, target: 7, frames: 1 };
const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter((s) => s.trim() !== "");

describe("Firefly Count's story", () => {
  it("asks how many in Beaker's voice, at dusk, and never says the count", () => {
    expect(tenFrameStory(scatter, "concrete")).toEqual({
      ask: "Ooh, fireflies at dusk! Tap each one into my jar as you count. How many are there?",
      icon: "✨",
      prop: "firefly",
      pieces: "fireflies",
    });
    expect(tenFrameStory(scatter, "pictorial").ask).toBe("Let's draw it! Put the dots in the ten-frame as you count. How many are there?");
    for (const item of CONTENT.filter((c) => kindKey(c) === "ten_frame_build:scatter")) {
      for (const level of tiersFor(item)) expect(storyFor(item, level).ask, item.id).not.toMatch(/\d/);
    }
  });

  it("praises the counting with the real count", () => {
    expect(praiseFor(scatter, true)).toBe("Wow! You counted 7 fireflies, one at a time!");
    expect(praiseFor(scatter, false, "pictorial")).toBe("You kept trying! You counted 7 dots, one at a time!");
  });
});

describe("One More Banana's story", () => {
  it("asks in Sage's watchful voice for the target, never which way to go", () => {
    expect(tenFrameStory(more, "concrete").ask).toBe("Look closely. My basket has 4 bananas. Can you make it 5?");
    expect(tenFrameStory({ ...more, prefill: 1, target: 2 }, "concrete").ask).toBe("Look closely. My basket has 1 banana. Can you make it 2?");
    expect(tenFrameStory(more, "pictorial").ask).toBe("Look closely. There are 4 dots. Make it 5.");
    expect(tenFrameStory({ ...more, prefill: 1, target: 2 }, "pictorial").ask).toBe("Look closely. There is 1 dot. Make it 2.");
    for (const level of ["concrete", "pictorial"] as const) expect(tenFrameStory(more, level).ask).not.toMatch(/one more|one less|add|take/i);
  });

  it("praises the step with one more or one less", () => {
    expect(praiseFor(more, true)).toBe("You looked closely! You added one banana. One more than 4 is 5!");
    expect(praiseFor({ ...more, prefill: 6, target: 5 }, true, "pictorial")).toBe("You looked closely! You took one dot away. One less than 6 is 5!");
    expect(tenFramePraise(less, "", "concrete")).toBe("You took one banana away. One less than 1 is 0!");
    expect(praiseFor(more, true, "abstract")).toBe("You looked closely! You found the missing number: 4 + 1 = 5!");
  });
});

describe("Hop On the Log's story", () => {
  it("asks in Zen's slow voice: the frogs already there, and how many hop on", () => {
    expect(tenFrameStory(join, "concrete")).toEqual({
      ask: "Slowly now. 4 little frogs rest on my log. Help 3 more hop on.",
      icon: "🐸",
      prop: "froglet",
      pieces: "frogs",
    });
    expect(tenFrameStory({ ...join, prefill: 1, target: 2 }, "concrete").ask).toBe("Slowly now. 1 little frog rests on my log. Help 1 more hop on.");
    expect(tenFrameStory(join, "pictorial").ask).toBe("4 dots are in the ten-frame. Put in 3 more.");
    expect(tenFrameStory({ ...join, prefill: 1 }, "pictorial").ask).toBe("1 dot is in the ten-frame. Put in 6 more.");
  });

  it("praises the join with the total", () => {
    expect(praiseFor(join, true)).toBe("You took your time! 4 and 3 more make 7 frogs!");
    expect(praiseFor(join, false, "pictorial")).toBe("You kept trying! 4 and 3 more make 7 dots!");
    expect(praiseFor(join, true, "abstract")).toBe("You took your time! You found the missing number: 4 + 3 = 7!");
  });
});

describe("the Wave 1a ten-frame copy", () => {
  it("is short, kind and names the process: 14 words a sentence at most, no banned or ability words", () => {
    const wave1a = CONTENT.filter((c) => ["ten_frame_build:scatter", "ten_frame_build:fill_to", "ten_frame_build:join"].includes(kindKey(c)));
    expect(wave1a.length).toBeGreaterThan(0);
    for (const item of wave1a) {
      for (const level of tiersFor(item)) {
        const lines = [storyFor(item, level).ask, praiseFor(item, true, level), praiseFor(item, false, level)];
        for (const line of lines) {
          for (const s of sentences(line)) expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(14);
          for (const w of BANNED_CHILD_WORDS) expect(line.toLowerCase(), line).not.toMatch(new RegExp(String.raw`\b${w}\b`));
          expect(line).not.toMatch(/genius|natural|brilliant|talented/i);
        }
      }
    }
  });

  it("keeps the basket's and the barrel's copy unchanged", () => {
    const tf: TenFrame = { ...base, id: "t", type: "ten_frame_build", target: 7, frames: 1 };
    expect(tenFrameStory(tf, "concrete").ask).toBe("Ooh, bananas! Put 7 bananas in my basket!");
    expect(tenFrameStory({ ...tf, variant: "chain", layout: "chain" }, "concrete").ask).toBe("Ooh! A barrel of monkeys! Hook 7 monkeys onto the branch!");
    expect(tenFrameStory({ ...tf, target: 14, frames: 2 }, "concrete").ask).toBe("Let's fill my crates with 14 nuts together. Ten nuts fill one crate.");
    expect(tenFramePraise(tf, "Wow! ", "pictorial")).toBe("Wow! You put in 7 dots, one at a time!");
  });
});
