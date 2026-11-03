/**
 * The id freeze. An activity id is the key every saved record is filed under: the attempt log, the
 * Elo item difficulties, the solved sets behind mastery and the spaced-review fact slots. Renaming or
 * dropping an item's id would silently orphan a child's history, and nothing else checks it.
 *
 * `__fixtures__/ids-617a3f8.json` lists every id CONTENT held at commit 617a3f8 (597 items), checked
 * against that commit's own Godot export when it was written. New items may be added; none of these
 * may change or disappear.
 */
import { describe, it, expect } from "vitest";
import { CONTENT } from "./index";
import type { Activity } from "../core/types";
import frozen from "./__fixtures__/ids-617a3f8.json";

/** The prefix each activity type's ids carry. */
const PREFIX: Record<Activity["type"], string> = {
  ten_frame_build: "ten_frame_build:",
  number_line_jump: "number_line_jump:",
  make_ten: "make_ten:",
  base_ten_compose: "base_ten:",
  balance_equation: "balance:",
  compare_quantity: "compare:",
  fact_recall: "fact:",
};

describe("activity id freeze", () => {
  it("the fixture is the 617a3f8 list: 597 distinct ids", () => {
    expect(frozen.commit).toBe("617a3f8");
    expect(frozen.ids).toHaveLength(597);
    expect(frozen.count).toBe(frozen.ids.length);
    expect(new Set(frozen.ids).size).toBe(frozen.ids.length);
  });

  it("CONTENT still holds every frozen id (new ids may be added, none renamed or removed)", () => {
    const live = new Set(CONTENT.map((a) => a.id));
    expect(frozen.ids.filter((id) => !live.has(id))).toEqual([]);
  });

  it("a frozen id still names an item of the same activity type (its prefix)", () => {
    const byId = new Map(CONTENT.map((a) => [a.id, a]));
    const moved = frozen.ids.filter((id) => {
      const item = byId.get(id);
      return item === undefined || !id.startsWith(PREFIX[item.type]);
    });
    expect(moved).toEqual([]);
  });
});
