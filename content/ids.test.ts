/**
 * The id freeze. An activity id is the key every saved record is filed under: the attempt log, the
 * Elo item difficulties, the solved sets behind mastery and the spaced-review fact slots. Renaming or
 * dropping an item's id would silently orphan a child's history, and nothing else checks it.
 *
 * Two lists, each every id CONTENT held at its commit:
 * - `__fixtures__/ids-617a3f8.json`: 617a3f8 (597 items), checked against that commit's own Godot export
 *   when it was written.
 * - `__fixtures__/ids-f95f5cd.json`: f95f5cd (1,066 items), Wave 1a as reviewed, written from an archive of
 *   that commit before Wave 1b's kinds land (contract `docs/curriculum/delivery/wave-1b.md` §3.1 F2).
 * New items may be added; none of these may change or disappear.
 */
import { describe, it, expect } from "vitest";
import { CONTENT } from "./index";
import type { Activity } from "../core/types";
import frozen617 from "./__fixtures__/ids-617a3f8.json";
import frozenF95 from "./__fixtures__/ids-f95f5cd.json";

/**
 * The prefix each activity type's ids carried before the curriculum waves. Since Wave 1a a kind's ids
 * start with the type's own name (`${type}:${variant}-…`, R-IDS), so either prefix names the type.
 */
const PREFIX: Record<Activity["type"], string> = {
  ten_frame_build: "ten_frame_build:",
  number_line_jump: "number_line_jump:",
  make_ten: "make_ten:",
  base_ten_compose: "base_ten:",
  balance_equation: "balance:",
  compare_quantity: "compare:",
  fact_recall: "fact:",
};

const FREEZES = [
  { fixture: frozen617, commit: "617a3f8", count: 597 },
  { fixture: frozenF95, commit: "f95f5cd", count: 1066 },
];

describe("activity id freeze", () => {
  for (const { fixture, commit, count } of FREEZES) {
    describe(commit, () => {
      it(`the fixture is the ${commit} list: ${count} distinct ids`, () => {
        expect(fixture.commit).toBe(commit);
        expect(fixture.ids).toHaveLength(count);
        expect(fixture.count).toBe(fixture.ids.length);
        expect(new Set(fixture.ids).size).toBe(fixture.ids.length);
      });

      it("CONTENT still holds every frozen id (new ids may be added, none renamed or removed)", () => {
        const live = new Set(CONTENT.map((a) => a.id));
        expect(fixture.ids.filter((id) => !live.has(id))).toEqual([]);
      });

      it("a frozen id still names an item of the same activity type (its prefix)", () => {
        const byId = new Map(CONTENT.map((a) => [a.id, a]));
        const moved = fixture.ids.filter((id) => {
          const item = byId.get(id);
          return item === undefined || !(id.startsWith(PREFIX[item.type]) || id.startsWith(`${item.type}:`));
        });
        expect(moved).toEqual([]);
      });
    });
  }

  it("the later freeze holds every id of the earlier one: an id frozen once stays frozen", () => {
    const later = new Set(frozenF95.ids);
    expect(frozen617.ids.filter((id) => !later.has(id))).toEqual([]);
  });
});
