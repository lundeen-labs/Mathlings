import { describe, expect, it } from "vitest";
import { castInfo } from "../roster";
import { NATIVE_IDS, JUNGLE_IDS } from "../types";
import { ALL_BACKSTORIES, BACKSTORIES, backstoryOf } from "./index";

const CAST = [...JUNGLE_IDS, ...NATIVE_IDS]; // every animal of every land

describe("animal backstories", () => {
  it("gives every cast member exactly one story", () => {
    const ids = ALL_BACKSTORIES.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length); // no animal twice
    expect([...ids].sort()).toEqual([...CAST].sort()); // no animal missing, none extra
  });

  it("fills every field with short, kind sentences", () => {
    for (const b of ALL_BACKSTORIES) {
      for (const field of [b.home, b.story, b.fact, b.tryAgain, b.loves]) {
        expect(field.trim().length, `${b.id}`).toBeGreaterThan(10);
        for (const sentence of field.split(/[.!?]\s/)) {
          expect(sentence.split(/\s+/).length, `${b.id}: ${sentence}`).toBeLessThanOrEqual(22);
        }
        expect(field, `${b.id} praises ability`).not.toMatch(/\b(smartest|genius|born good|naturally gifted)\b/i);
      }
    }
  });

  it("names each animal by its roster name somewhere in its story", () => {
    for (const id of CAST) {
      const b = backstoryOf(id);
      const text = [b.home, b.story, b.tryAgain, b.loves].join(" ");
      expect(text, id).toContain(castInfo(id).name);
      expect(BACKSTORIES[id]).toBe(b);
    }
  });
});
