// The Coral Reef's two open places play on the engine's boards in the reef's own look and words: the place's
// guide hosts, hops and cheers; shells, the sandbar and the clam seesaw replace the Jungle's pieces and boards.
import { describe, expect, it } from "vitest";
import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { SKILL_DAG } from "../mastery/dag";
import { boardThemeFor, guideFor, numberLineTheme, placeGuide } from "./guides";
import { praiseFor, skinFor, storyFor } from "./story";

const reef = CONTENT.filter((a) => a.place !== undefined); // every item outside the Jungle
const find = (id: string): Activity => {
  const item = CONTENT.find((a) => a.id === id);
  if (!item) throw new Error(`no item ${id}`);
  return item;
};

describe("the Coral Reef's items", () => {
  it("live only in Shell Beach, Kelp Forest and Coral Garden, each skill in the engine's graph and carrying items", () => {
    expect(new Set(reef.map((a) => a.place))).toEqual(new Set(["shell_beach", "kelp_forest", "coral_garden"]));
    for (const skill of ["subtraction.take_away_10", "subtraction.part_whole", "subtraction.missing_addend", "subtraction.within_20", "operations.story_problems_20", "operations.add_three", "operations.properties"]) {
      expect(SKILL_DAG[skill], skill).toBeDefined();
      expect(reef.filter((a) => a.skills.includes(skill)).length, skill).toBeGreaterThan(10);
    }
  });

  it("are hosted by the place's own guide, never a Jungle animal", () => {
    const host: Record<string, string> = { shell_beach: "shelly", kelp_forest: "otto", coral_garden: "clementine" };
    for (const item of reef) expect(guideFor(item)).toBe(host[item.place ?? ""]);
    expect(placeGuide(find("fact:7-3"))).toBeUndefined(); // a Jungle item has no place guide
    expect(guideFor(find("fact:7-3"))).toBe("rhythm"); // and keeps its Jungle host
  });

  it("play on the reef's boards with the reef's pieces", () => {
    const hop = find("reef:shell_beach:hop:8-3");
    expect(boardThemeFor(hop)).toBe("tide");
    expect(numberLineTheme(hop)).toBe("tide");
    expect(skinFor(hop, "marker")).toBe("shelly");
    expect(skinFor(find("reef:kelp_forest:hop:15-4"), "marker")).toBe("otto");
    const clam = find("reef:shell_beach:parts:8-3");
    expect(boardThemeFor(clam)).toBe("clam");
    expect(skinFor(clam, "weight")).toBe("shell");
    expect(skinFor(clam, "weight", "pictorial")).toBe("dot"); // the pictorial tier still draws plain marks
  });

  it("speak in the guide's words and cheer in its sound, naming the work", () => {
    expect(storyFor(find("reef:shell_beach:hop:8-3")).ask).toBe("Click, clack! The waves took 3 of my 8 shells. Hop me back 3. How many are left?");
    expect(storyFor(find("reef:shell_beach:parts:8-3")).ask).toBe("Click, clack! I had 8 shells. 3 are in my shell. Put the rest on the empty side to level the clam!");
    expect(storyFor(find("reef:kelp_forest:fact:13-10")).ask).toBe("Splish! There were 13 otters. 10 are still here. Count on from 10 to 13. How many swam away?");
    expect(praiseFor(find("reef:kelp_forest:hop:15-4"), true)).toBe("Splish! 15 take away 4 is 11. 11 otters stay!");
    expect(praiseFor(find("reef:shell_beach:parts:8-3"), false)).toBe("You kept trying! Both sides are 5. The clam is level!");
    for (const item of reef) expect(storyFor(item).ask, item.id).not.toMatch(/banana|monkey|frog|lily|Ribbit|coconut/i); // nothing from the Jungle
  });
});
