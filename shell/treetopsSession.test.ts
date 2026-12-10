// A session started at Toucan Treetops serves only Palette's pattern strips and sort bins, and plays them through
// the same loop (graded, recorded, advanced) as every other place.
import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { createSession } from "./session";
import { expectedCounts } from "../core/treetops";
import { gradeAnswer } from "../player/kernel";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("a Toucan Treetops session", () => {
  it("serves the place's own items, and a right answer moves it on", async () => {
    const s = await createSession(undefined, "toucan_treetops", undefined, true); // the grown-up's open-everything unlock, as the app runs
    try {
      const seen = new Set<string>();
      for (let n = 0; n < 6; n++) {
        const item = s.current();
        expect(item?.place).toBe("toucan_treetops");
        if (!item) break;
        seen.add(item.id);
        const answer =
          item.type === "pattern_strip"
            ? { kind: "sequence" as const, value: [...item.answer] }
            : item.type === "sort_bins"
              ? { kind: "sort" as const, bins: item.mode === "match" ? item.bins.map((b) => [b]) : item.bins.map((b) => item.items.filter((p) => p === b)), counts: expectedCounts(item) }
              : null;
        expect(answer).not.toBeNull();
        if (answer) {
          const grade = gradeAnswer(item, answer);
          expect(grade.correct, item.id).toBe(true); // the item's own answer key grades right
          await s.submit(grade);
        }
      }
      expect(seen.size).toBeGreaterThan(1); // it advanced
    } finally {
      s.close();
    }
  });
});
