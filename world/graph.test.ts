// The World graph matches the design: 14 lands, 19 two-way paths, 38 arrows, the per-land arrow counts,
// one subject per land, and every land reachable from the Jungle.
import { describe, expect, it } from "vitest";
import { HOME_LAND, opposite, signpostsOf, subjectOf, WORLD_LANDS, WORLD_PATHS } from "./graph";

describe("world graph", () => {
  it("has 14 lands on distinct grid cells", () => {
    expect(WORLD_LANDS).toHaveLength(14); // world-design §1
    const cells = new Set(WORLD_LANDS.map((l) => `${l.col},${l.row}`)); // one land per cell
    expect(cells.size).toBe(14); // no two lands share a cell
  });

  it("splits the lands 8 math, 3 reading, 3 science", () => {
    const count = (s: string) => WORLD_LANDS.filter((l) => l.subject === s).length; // lands of one subject
    expect([count("math"), count("reading"), count("science")]).toEqual([8, 3, 3]); // world-design §1 table
  });

  it("has 19 paths between known lands, making 38 arrows", () => {
    const ids = new Set(WORLD_LANDS.map((l) => l.id)); // every land id
    expect(WORLD_PATHS).toHaveLength(19); // world-design §2 path table
    for (const p of WORLD_PATHS) expect(ids.has(p.from) && ids.has(p.to), `${p.from}->${p.to}`).toBe(true); // both ends exist
    const arrows = WORLD_LANDS.reduce((n, l) => n + signpostsOf(l.id).length, 0); // arrows over all lands
    expect(arrows).toBe(38); // each path shows at both ends
  });

  it("gives each land the arrow count in the design table", () => {
    const want: Record<string, number> = { jungle: 4, reef: 4, sky: 4, mountains: 3, savanna: 2, desert: 2, polar: 1, waterfall: 4, orchard: 3, town: 2, grove: 3, canyon: 2, wetlands: 3, space: 1 }; // world-design §2
    for (const [id, n] of Object.entries(want)) expect(signpostsOf(id), id).toHaveLength(n); // per-land count
  });

  it("points each arrow back the opposite way at the other end", () => {
    for (const p of WORLD_PATHS) {
      const back = signpostsOf(p.to).find((s) => s.to === p.from); // the reverse arrow
      expect(back?.dir).toBe(opposite(p.dir)); // points the opposite way
    }
  });

  it("reaches every land from the Jungle", () => {
    const seen = new Set([HOME_LAND]); // lands reached so far
    const queue = [HOME_LAND]; // lands still to walk out of
    while (queue.length) for (const s of signpostsOf(queue.shift() as string)) if (!seen.has(s.to)) (seen.add(s.to), queue.push(s.to)); // breadth-first walk
    expect(seen.size).toBe(14); // the whole world is one continent
  });

  it("starts the Jungle's arrows with one per subject neighbour", () => {
    const subjects = signpostsOf("jungle").map((s) => subjectOf(s.to)); // where the Jungle's arrows lead
    expect(new Set(subjects)).toEqual(new Set(["math", "reading", "science"])); // world-design §2: one arrow to each subject
  });
});
