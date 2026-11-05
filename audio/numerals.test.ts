import { describe, it, expect, vi, afterEach } from "vitest";

vi.mock("./narration", async (importOriginal) => {
  const real = await importOriginal<typeof import("./narration")>();
  return { ...real, speakText: vi.fn(async () => {}) };
});

import { numeralLines, numeralText, speakNumeral } from "./numerals";
import { speakText } from "./narration";
import { setMasterVolume } from "./volume";
import { CONTENT } from "../content/index";
import { kindKey } from "../core/kind";
import { guideFor } from "../game/guides";

const WORDS = ["One.", "Two.", "Three.", "Four.", "Five.", "Six.", "Seven.", "Eight.", "Nine.", "Ten."];

afterEach(() => {
  setMasterVolume(0.6); // the default the shell starts from
  vi.mocked(speakText).mockClear();
});

describe("numeralText — what a picked numeral is said as", () => {
  it("names 1 to 10 as words, and nothing else", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(numeralText)).toEqual(WORDS);
    for (const n of [0, 11, 20, -1, 2.5, Number.NaN]) expect(numeralText(n), String(n)).toBeUndefined();
  });
});

describe("speakNumeral — said like every other line, and only when sound is on", () => {
  it("says the numeral in the speaker's voice through the one speech path", () => {
    speakNumeral(7, "beaker");
    expect(speakText).toHaveBeenCalledTimes(1);
    expect(speakText).toHaveBeenCalledWith("Seven.", "beaker");
  });

  it("is silent when the grown-up has muted the sound (the master volume is 0)", () => {
    setMasterVolume(0);
    speakNumeral(3, "zen");
    expect(speakText).not.toHaveBeenCalled();
  });

  it("is silent for a numeral with no registered line", () => {
    speakNumeral(11, "beaker");
    speakNumeral(0, "beaker");
    expect(speakText).not.toHaveBeenCalled();
  });
});

describe("numeralLines — the numerals each numeral-choice guide can say", () => {
  it("lists 1 to 10 for Beaker (Firefly Count), Zen (Hop Off the Log, Nest Story) and Rhythm (Pond Reflection)", () => {
    const lines = numeralLines();
    expect([...new Set(lines.map((l) => l.speaker))]).toEqual(["beaker", "rhythm", "zen"]);
    for (const speaker of ["beaker", "rhythm", "zen"]) {
      expect(lines.filter((l) => l.speaker === speaker).map((l) => l.text), speaker).toEqual(WORDS);
    }
    expect(lines).toHaveLength(30);
  });

  it("reads the guide of every shipped numeral-choice item", () => {
    const speakers = new Set(numeralLines().map((l) => l.speaker));
    const choice = CONTENT.filter((c) => kindKey(c) === "ten_frame_build:scatter");
    expect(choice.length).toBeGreaterThan(0);
    for (const item of choice) expect(speakers.has(guideFor(item)), item.id).toBe(true);
  });
});
