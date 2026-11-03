import { describe, it, expect } from "vitest";
import { ALL_KINDS, kindKey, type KindKey } from "../core/kind";
import type { Activity } from "../core/types";
import { KIND_META, PRODUCIBLE_TAGS, producibleTags } from "./kinds";
import { CONTENT, validateContent } from "./index";

/** The 13 Wave 1a kinds (contract wave-0-1a §2.4), declared in F0.4 and built by the family packages. */
const WAVE_1A: readonly string[] = [
  "ten_frame_build:scatter",
  "ten_frame_build:fill_to",
  "ten_frame_build:join",
  "number_line_jump:count_on_from",
  "number_line_jump:decades",
  "number_line_jump:count_back",
  "make_ten:spill",
  "make_ten:hidden",
  "base_ten_compose:bundle",
  "balance_equation:turnaround",
  "balance_equation:any_slot",
  "compare_quantity:numerals",
  "fact_recall:within_5",
];

const itemsOf = (kind: string) => CONTENT.filter((item) => kindKey(item) === kind);

describe("KIND_META and PRODUCIBLE_TAGS", () => {
  it("have one entry per kind, in kind order", () => {
    expect(Object.keys(KIND_META)).toEqual([...ALL_KINDS]);
    expect(Object.keys(PRODUCIBLE_TAGS)).toEqual([...ALL_KINDS]);
  });

  it("name every kind once, each catalogue row at most once", () => {
    const rows = Object.values(KIND_META).flatMap((m) => (m.row === undefined ? [] : [m.row]));
    expect(new Set(rows).size).toBe(rows.length);
    for (const row of rows) expect(row).toBeGreaterThanOrEqual(1);
    for (const row of rows) expect(row).toBeLessThanOrEqual(84);
    for (const kind of ALL_KINDS) expect(KIND_META[kind].name.trim().length, kind).toBeGreaterThan(0);
  });
});

describe("pending kinds", () => {
  // A ratchet, not an exact list: each family package clears its own kinds' flags as they ship, so
  // this must stay green while some 1a kinds are pending and others are not. INT asserts the end
  // state (no kind pending but the owner-approved deferrals).
  it("are only ever Wave 1a kinds, and no legacy kind is pending", () => {
    for (const kind of ALL_KINDS) {
      if (KIND_META[kind].pending) expect(WAVE_1A, kind).toContain(kind);
      if (!WAVE_1A.includes(kind)) expect(KIND_META[kind].pending, kind).toBeUndefined();
    }
  });

  it("list every Wave 1a kind as a declared kind", () => {
    for (const kind of WAVE_1A) expect(ALL_KINDS, kind).toContain(kind);
  });

  it("have no items and list no tags; every shipped kind has items and tags", () => {
    for (const kind of ALL_KINDS) {
      if (KIND_META[kind].pending) {
        expect(itemsOf(kind), kind).toHaveLength(0);
        expect(PRODUCIBLE_TAGS[kind], kind).toEqual([]);
      } else {
        expect(itemsOf(kind).length, kind).toBeGreaterThan(0);
        expect(PRODUCIBLE_TAGS[kind].length, kind).toBeGreaterThan(0);
      }
    }
  });

  // A probe per kind: one of its type's default items, relabelled with the kind's variant word. The
  // pending check runs straight after the schema, so the probe reaches it whatever else the kind's
  // items need; a shipped kind's probe may still fail later checks (its own tags, a chain layout),
  // but never for being pending.
  const probe = (kind: KindKey): Activity => {
    const [type, variant] = kind.split(":") as [Activity["type"], string];
    const model = CONTENT.find((item) => item.type === type && item.variant === undefined);
    if (model === undefined) throw new Error(`no default ${type} item to model a probe on`);
    return { ...model, id: `${kind}-probe`, variant: variant === "default" ? undefined : variant } as Activity;
  };

  it("stop an item of a pending kind from loading, and only of a pending kind", () => {
    const pendingNamed = (kind: KindKey) => new RegExp(`${kind} item, but that kind is still pending`);
    for (const kind of ALL_KINDS) {
      if (KIND_META[kind].pending) expect(() => validateContent([probe(kind)]), kind).toThrow(pendingNamed(kind));
      else expect(() => validateContent([probe(kind)]), kind).not.toThrow(pendingNamed(kind));
    }
  });

  it("a type's default kind is never pending, so its probe loads", () => {
    for (const kind of ALL_KINDS.filter((k) => k.endsWith(":default"))) {
      expect(() => validateContent([probe(kind)]), kind).not.toThrow();
    }
  });
});

describe("producibleTags", () => {
  it("is the item's kind's list, and every CONTENT item declares exactly it", () => {
    for (const item of CONTENT) {
      expect(producibleTags(item)).toBe(PRODUCIBLE_TAGS[kindKey(item)]);
      expect(item.misconceptionTags, item.id).toEqual(producibleTags(item));
    }
  });
});
