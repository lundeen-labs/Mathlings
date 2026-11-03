import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, render, screen } from "@testing-library/react";
import { Character } from "../game/characters";
import type { AnimalId } from "../game/characters/types";
import { fallbackMouth, mouthAt, parseCues, speakingNow, startMouth, stopMouth } from "./mouth";

describe("lip-sync cues", () => {
  it("parse from the compact manifest form, in time order", () => {
    expect(parseCues("X0,B40,D120,A300")).toEqual([
      { shape: "X", at: 0 },
      { shape: "B", at: 40 },
      { shape: "D", at: 120 },
      { shape: "A", at: 300 },
    ]);
  });

  it("give the shape of the last cue that has started", () => {
    const cues = parseCues("X0,B40,D120,A300");
    expect(mouthAt(cues, 0)).toBe("X");
    expect(mouthAt(cues, 39)).toBe("X");
    expect(mouthAt(cues, 40)).toBe("B");
    expect(mouthAt(cues, 200)).toBe("D");
    expect(mouthAt(cues, 5000)).toBe("A");
  });

  it("talk on a steady rhythm for a device voice, which has no cues", () => {
    expect([0, 110, 220, 330, 440].map(fallbackMouth)).toEqual(["C", "D", "B", "A", "C"]);
  });
});

describe("a speaking character", () => {
  it("shows its mouth frames while it speaks, and its normal frames again after", () => {
    render(<Character animal="beaker" state="idle" size={100} />);
    const ch = () => screen.getByTestId("character");
    expect(ch()).not.toHaveAttribute("data-speaking");

    let ms = 130;
    act(() => startMouth("beaker", parseCues("X0,B40,D120"), () => ms));
    expect(speakingNow()).toBe("beaker");
    expect(ch()).toHaveAttribute("data-speaking", "true");
    expect(ch()).toHaveAttribute("data-frame", "mouth_D");

    act(() => stopMouth());
    expect(ch()).not.toHaveAttribute("data-speaking");
    ms = 0;
  });

  it("leaves every other animal's face alone", () => {
    render(<Character animal="rhythm" state="idle" size={100} />);
    act(() => startMouth("beaker", parseCues("X0,D10"), () => 50));
    expect(screen.getByTestId("character")).not.toHaveAttribute("data-speaking");
    act(() => stopMouth());
  });
});

describe("the voices", () => {
  it("give every animal of the cast its own voice", () => {
    const voices = JSON.parse(readFileSync(resolve(process.cwd(), "scripts/narration/voices.json"), "utf8")) as Record<string, { voice: string }>;
    const cast: AnimalId[] = ["newton", "beaker", "rhythm", "atlas", "pixel", "palette", "zen", "echo", "sage", "journey"];
    for (const a of cast) expect(voices[a]?.voice, a).toMatch(/^[ab][fm]_/);
    const pairs = new Set(cast.map((a) => `${voices[a].voice}`));
    expect(pairs.size).toBe(cast.length);
  });
});
