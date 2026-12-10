import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Activity } from "../core/types";

// The sprite and the sound facade are recorders: these tests pin how narration holds and releases the music's
// duck, waits for an effect, and keeps a line the browser blocked before the first tap.
const sprite = vi.hoisted(() => ({
  play: vi.fn(),
  handlers: [] as { onEnd?: () => void; onBlocked?: () => void }[],
  duration: vi.fn((): number | null => 1500),
}));
vi.mock("./sprite", () => ({
  spriteStatus: () => "ready",
  loadNarrationSprite: vi.fn(async () => true),
  playSpriteLine: (id: string, handlers: { onEnd?: () => void; onBlocked?: () => void } = {}) => {
    sprite.handlers.push(handlers);
    return sprite.play(id);
  },
  stopSprite: vi.fn(),
  spriteLineDurationMs: () => sprite.duration(),
  spriteMouthCues: () => null,
  spritePositionMs: () => 0,
}));
const sound = vi.hoisted(() => ({
  holds: [] as { expected: number | undefined; device: boolean; released: number }[],
  wait: 0,
  releaseAll: vi.fn(),
}));
vi.mock("./sound", () => ({
  beforeSpeech: () => sound.wait,
  holdVoice: (expected?: number, opts: { deviceVoice?: boolean } = {}) => {
    const hold = { expected, device: opts.deviceVoice === true, released: 0 };
    sound.holds.push(hold);
    return () => {
      hold.released += 1;
    };
  },
  releaseAllVoice: sound.releaseAll,
  soundVoiceOut: () => null,
}));

import { getActivityPromptText, speakText, stopSpeaking } from "./narration";

describe("Narration Prompt Parser", () => {
  it("translates ten_frame_build correctly", () => {
    const act: Activity = {
      id: "t1",
      type: "ten_frame_build",
      target: 8,
      frames: 1,
      skills: ["number_sense.count"],
      cpa: "concrete",
      promptAudio: "build.8",
    };
    expect(getActivityPromptText(act)).toBe("Put 8 dots on the ten-frame.");
  });

  it("translates make_ten correctly", () => {
    const act: Activity = {
      id: "m1",
      type: "make_ten",
      addend: 4,
      skills: ["fluency.make_ten"],
      cpa: "concrete",
      promptAudio: "make_ten.4",
    };
    expect(getActivityPromptText(act)).toBe("4 is on the frame. How many more dots make ten?");
  });

  it("translates compare_quantity correctly", () => {
    const act: Activity = {
      id: "c1",
      type: "compare_quantity",
      a: 5,
      b: 3,
      skills: ["number_sense.compare"],
      cpa: "concrete",
      promptAudio: "compare.5.3",
    };
    expect(getActivityPromptText(act)).toBe("Which side has more? Or are they the same?");
  });

  it("translates base_ten_compose correctly", () => {
    const act: Activity = {
      id: "b1",
      type: "base_ten_compose",
      value: 35,
      skills: ["place_value.two_digit"],
      cpa: "concrete",
      promptAudio: "compose.35",
    };
    expect(getActivityPromptText(act)).toBe("Make the number 35 using tens and ones.");
  });

  it("translates number_line_jump correctly", () => {
    const act: Activity = {
      id: "n1",
      type: "number_line_jump",
      start: 0,
      target: 6,
      skills: ["number_sense.count"],
      cpa: "pictorial",
      promptAudio: "jump.0.6",
    };
    expect(getActivityPromptText(act)).toBe("Help the mascot jump to 6 on the number line.");
  });

  it("translates fact_recall addition and subtraction correctly", () => {
    const actAdd: Activity = {
      id: "f1",
      type: "fact_recall",
      fact: [3, "+", 4],
      skills: ["fluency.add_within_20"],
      cpa: "abstract",
      promptAudio: "fact.3.add.4",
    };
    expect(getActivityPromptText(actAdd)).toBe("What is 3 plus 4?");

    const actSub: Activity = {
      id: "f2",
      type: "fact_recall",
      fact: [9, "-", 5],
      skills: ["fluency.add_within_20"],
      cpa: "abstract",
      promptAudio: "fact.9.sub.5",
    };
    expect(getActivityPromptText(actSub)).toBe("What is 9 minus 5?");
  });

  it("translates balance_equation correctly", () => {
    const act: Activity = {
      id: "bal1",
      type: "balance_equation",
      left: { left: 2, op: "+", right: 3 },
      right: 5,
      missing: "right",
      skills: ["equality.relation"],
      cpa: "pictorial",
      promptAudio: "balance.2.3",
    };
    expect(getActivityPromptText(act)).toBe("Make both sides of the scale equal.");
  });
});

describe("narration and the music's duck", () => {
  beforeEach(() => {
    sprite.play.mockReset().mockReturnValue(true);
    sprite.handlers.length = 0;
    sprite.duration.mockReset().mockReturnValue(1500);
    sound.holds.length = 0;
    sound.wait = 0;
    sound.releaseAll.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    stopSpeaking();
  });

  it("ducks from the moment a line is asked for, bounds it by the clip's length, and lifts it when the clip ends", async () => {
    await speakText("Count the stones.", "beaker");
    expect(sound.holds).toHaveLength(2); // asked for (unknown length), then the clip's known length
    expect(sound.holds[0]).toMatchObject({ expected: undefined, released: 1 });
    expect(sound.holds[1]).toMatchObject({ expected: 1500, released: 0 });
    sprite.handlers[0].onEnd?.();
    expect(sound.holds[1].released).toBe(1);
  });

  it("releases the old line's duck when a new line takes over, and stopSpeaking releases every hold", async () => {
    await speakText("One.", "beaker");
    await speakText("Two.", "beaker");
    expect(sound.holds[1].released).toBe(1); // the first clip's hold
    stopSpeaking();
    expect(sound.holds.every((h) => h.released >= 1)).toBe(true);
    expect(sound.releaseAll).toHaveBeenCalled();
  });

  it("waits for an effect's main energy before it plays (the praise after the correct-answer sound)", async () => {
    vi.useFakeTimers();
    sound.wait = 300;
    const done = speakText("You counted on!", "beaker");
    expect(sprite.play).not.toHaveBeenCalled();
    expect(sound.holds).toHaveLength(1); // ducked already
    await vi.advanceTimersByTimeAsync(299);
    expect(sprite.play).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2);
    await done;
    expect(sprite.play).toHaveBeenCalledTimes(1);
  });

  it("keeps a line the browser blocked before the first tap and says it once, right after that tap", async () => {
    await speakText("Welcome back!", "newton");
    sprite.handlers[0].onBlocked?.(); // play() was rejected: no tap yet
    expect(sound.holds.every((h) => h.released >= 1)).toBe(true); // nothing is heard, so nothing ducks
    sprite.play.mockClear();
    document.dispatchEvent(new Event("pointerup"));
    expect(sprite.play).toHaveBeenCalledTimes(1); // said inside the gesture
    document.dispatchEvent(new Event("click"));
    expect(sprite.play).toHaveBeenCalledTimes(1); // once only
  });

  it("drops a blocked line when something else was said first", async () => {
    await speakText("Welcome back!", "newton");
    sprite.handlers[0].onBlocked?.();
    await speakText("Tap a place to play!", "newton");
    sprite.play.mockClear();
    document.dispatchEvent(new Event("pointerup"));
    expect(sprite.play).not.toHaveBeenCalled();
  });

  it("replays a line said in pieces whole, through its own replay", async () => {
    const replay = vi.fn();
    await speakText("Welcome back,", "newton", { replay });
    sprite.handlers[0].onBlocked?.();
    document.dispatchEvent(new Event("keydown"));
    expect(replay).toHaveBeenCalledTimes(1);
  });
});
