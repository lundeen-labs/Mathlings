import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { praiseFor, storyFor } from "../game/story";
import { allNarrationLines } from "./lines";
import { narrationLineId, normalizeNarrationText } from "./lineId";

// Vitest runs from the repo root (the single shared config lives there).
const root = process.cwd();

function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(resolve(root, relativePath), "utf8")) as T;
}

describe("narrationLineId", () => {
  it("is stable: the same text always has the same id", () => {
    expect(narrationLineId("Put 7 berries in my basket.")).toBe(narrationLineId("Put 7 berries in my basket."));
  });

  it("ignores cosmetic whitespace", () => {
    expect(normalizeNarrationText("  Look   again.\n")).toBe("Look again.");
    expect(narrationLineId("  Look   again.\n")).toBe(narrationLineId("Look again."));
  });

  it("separates different text, including a one-character change", () => {
    expect(narrationLineId("Make 7.")).not.toBe(narrationLineId("Make 8."));
  });

  it("is a short, file-safe token", () => {
    expect(narrationLineId("anything")).toMatch(/^n[0-9a-f]{14}$/);
  });
});

describe("allNarrationLines", () => {
  const lines = allNarrationLines();

  it("lists each distinct line once, with an id that matches its text", () => {
    expect(lines.length).toBeGreaterThan(0);
    expect(new Set(lines.map((line) => line.id)).size).toBe(lines.length);
    for (const line of lines) {
      expect(line.text).toBe(normalizeNarrationText(line.text));
      expect(line.id).toBe(narrationLineId(line.text));
      expect(line.kinds.length).toBeGreaterThan(0);
    }
  });

  it("covers everything a child can hear for every item the session serves", () => {
    const ids = new Set(lines.map((line) => line.id));
    const heard = (text: string) => ids.has(narrationLineId(text));
    for (const item of CONTENT) {
      expect(heard(storyFor(item).ask), `ask for ${item.id}`).toBe(true);
      expect(heard(praiseFor(item, true)), `first-try praise for ${item.id}`).toBe(true);
      expect(heard(praiseFor(item, false)), `retry praise for ${item.id}`).toBe(true);
      for (const [rung, hint] of Object.entries(hintsFor(item))) {
        expect(heard(hint.speech), `${rung} hint for ${item.id}`).toBe(true);
      }
    }
    for (const correction of Object.values(CORRECTIONS)) {
      expect(heard(correction.speech), `correction ${correction.tag}`).toBe(true);
    }
  });

  it("is deterministic, so a re-run writes an identical file", () => {
    expect(allNarrationLines()).toEqual(lines);
  });

  it("tags each line with the source that speaks it", () => {
    const first = CONTENT[0];
    const byId = new Map(lines.map((line) => [line.id, line]));
    expect(byId.get(narrationLineId(storyFor(first).ask))?.kinds).toContain("ask");
    expect(byId.get(narrationLineId(praiseFor(first, false)))?.kinds).toContain("praise");
    expect(byId.get(narrationLineId(hintsFor(first).nudge.speech))?.kinds).toContain("hint");
    const [correction] = Object.values(CORRECTIONS);
    expect(byId.get(narrationLineId(correction.speech))?.kinds).toContain("correction");
  });

  it("accepts an explicit item list", () => {
    const sample = allNarrationLines([CONTENT[0]]);
    expect(sample.length).toBeGreaterThan(0);
    expect(sample.length).toBeLessThan(lines.length);
  });
});

// The pipeline guards. A change to content, story copy, hints or corrections that
// is not followed by `npm run narration:build` fails here, so the sprite can never
// silently lack a line the app can say.
describe("narration pipeline outputs", () => {
  const lines = allNarrationLines();

  it("scripts/narration/lines.json is the current line list", () => {
    const written = readJson<{ lines: unknown }>("scripts/narration/lines.json");
    expect(written.lines).toEqual(lines);
  });

  it("public/audio/narration.json has a clip for every line the app can say", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    const missing = lines.filter((line) => !Object.hasOwn(manifest, line.id));
    expect(
      missing.map((line) => line.text),
      `${missing.length} lines missing from the sprite manifest; run npm run narration:build`,
    ).toEqual([]);
  });

  it("every manifest entry is a real clip: starts inside the file, has a length, and does not overlap the next", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    const clips = Object.values(manifest).sort((a, b) => a[0] - b[0]);
    expect(clips.length).toBeGreaterThanOrEqual(lines.length);
    for (let i = 0; i < clips.length; i++) {
      const [start, duration] = clips[i];
      expect(start).toBeGreaterThanOrEqual(0);
      expect(duration).toBeGreaterThan(0);
      if (i + 1 < clips.length) expect(start + duration).toBeLessThanOrEqual(clips[i + 1][0]);
    }
  });

  it("the manifest holds no clip for text the app no longer says", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    const known = new Set(lines.map((line) => line.id));
    expect(Object.keys(manifest).filter((id) => !known.has(id))).toEqual([]);
  });
});
