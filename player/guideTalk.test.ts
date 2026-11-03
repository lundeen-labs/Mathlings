import { describe, expect, it } from "vitest";
import { READING_MS_PER_WORD, SPOKEN_TAIL_MS, TASK_BUBBLE_MAX_MS, TASK_BUBBLE_MIN_MS } from "../core/constants";
import { bubbleHoldMs } from "./guideTalk";

describe("bubbleHoldMs", () => {
  it("never closes sooner than the minimum, even for two words and no audio", () => {
    expect(bubbleHoldMs("Hi there", null)).toBe(TASK_BUBBLE_MIN_MS); // 2 words read in 800 ms: the floor wins
  });
  it("waits for the spoken line to finish plus a tail", () => {
    expect(bubbleHoldMs("Put 7 bananas in my basket!", 9000)).toBe(9000 + SPOKEN_TAIL_MS); // speech is the longer need
  });
  it("gives slow readers their time when the text is long and silent", () => {
    const text = Array.from({ length: 20 }, () => "word").join(" "); // 20 words
    expect(bubbleHoldMs(text, null)).toBe(20 * READING_MS_PER_WORD); // 8 s of reading
  });
  it("is capped so a bubble never sits over the board for long", () => {
    expect(bubbleHoldMs("short", 60000)).toBe(TASK_BUBBLE_MAX_MS); // a very long clip still closes at the cap
  });
});
