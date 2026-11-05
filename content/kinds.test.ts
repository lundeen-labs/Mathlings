import { describe, it, expect } from "vitest";
import { ALL_KINDS, kindKey, type KindKey } from "../core/kind";
import type { Activity } from "../core/types";
import { KIND_META, PRODUCIBLE_TAGS, producibleTags } from "./kinds";
import { CONTENT, validateContent } from "./index";

/** The 8 Wave 1b kinds (contract wave-1b.md E2), declared in F3 and built by the family packages. */
const WAVE_1B: readonly string[] = [
  "ten_frame_build:separate",
  "ten_frame_build:double",
  "ten_frame_build:story",
  "number_line_jump:count_on",
  "base_ten_compose:another_way",
  "balance_equation:true_false",
  "balance_equation:heavier",
  "compare_quantity:spots",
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
  // A ratchet, not an exact list (contract wave-1b.md §2.3 item 6): each family package clears its own
  // kinds' flags as they ship, so this must stay green while some 1b kinds are pending and others are
  // not. INT-2 asserts the end state (no kind pending), as Wave 1a's integration did.
  it("are only ever Wave 1b kinds: no kind that shipped before is pending", () => {
    for (const kind of ALL_KINDS) {
      if (KIND_META[kind].pending) expect(WAVE_1B, kind).toContain(kind);
      if (!WAVE_1B.includes(kind)) expect(KIND_META[kind].pending, kind).toBeUndefined();
    }
  });

  it("list every Wave 1b kind as a declared kind", () => {
    for (const kind of WAVE_1B) expect(ALL_KINDS, kind).toContain(kind);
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
