import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  BARK_NUMBER_FRAMES,
  BUBBLING_FRAMES,
  BUTTERFLY_WING_FRAMES,
  environmentCss,
  LEAF_SWAY_FRAMES,
  loopKeyframes,
  onceKeyframes,
  SUNBEAM_PHASES,
  VINE_LAB_FRAMES,
} from "./frames";
import { JungleBackdrop, REGION_VARIANT } from "./JungleBackdrop";
import { layerOffset, layerTransform, PARALLAX_REACH } from "./parallax";
import { seeded } from "./shapes";

/** The keyframe stops of one @keyframes rule, as written. */
function stops(css: string, name: string): string[] {
  const rule = css.match(new RegExp(`@keyframes ${name} \\{(.*?)\\} \\}`))?.[1] ?? "";
  return [...rule.matchAll(/([\d.]+%) \{/g)].map((m) => m[1]);
}

describe("the spec's frame cycles", () => {
  it("keep the spec's frame counts: 6 leaf, 4 sunbeam, 8 wing, 4 bubbling, 5 bark, 4 vine lab", () => {
    expect(LEAF_SWAY_FRAMES).toHaveLength(6);
    expect(SUNBEAM_PHASES).toHaveLength(4);
    expect(BUTTERFLY_WING_FRAMES).toHaveLength(8);
    expect(BUBBLING_FRAMES).toHaveLength(4);
    expect(BARK_NUMBER_FRAMES).toHaveLength(5);
    expect(VINE_LAB_FRAMES).toHaveLength(4);
  });

  it("follows the spec's story in each cycle", () => {
    // Leaves: left, more left, maximum left, back toward centre, right, centre.
    const [f1, f2, f3, f4, f5, f6] = LEAF_SWAY_FRAMES;
    expect(f1).toBeLessThan(0);
    expect(f2).toBeLessThan(f1);
    expect(f3).toBe(Math.min(...LEAF_SWAY_FRAMES));
    expect(f4).toBeGreaterThan(f3);
    expect(f5).toBeGreaterThan(0);
    expect(f6).toBe(0);
    // Sunbeams: the third phase is the peak, the fourth returns toward normal.
    expect(SUNBEAM_PHASES[2]).toBe(Math.max(...SUNBEAM_PHASES));
    expect(SUNBEAM_PHASES[3]).toBeLessThan(SUNBEAM_PHASES[2]);
    // Wings: spread, closing to shut at frame 4, spread again at frame 7.
    expect(BUTTERFLY_WING_FRAMES[0]).toBe(1);
    expect(BUTTERFLY_WING_FRAMES[3]).toBe(Math.min(...BUTTERFLY_WING_FRAMES));
    expect(BUTTERFLY_WING_FRAMES[6]).toBe(1);
    // Bark numbers: nothing, then 1, then 1 and a faint 2, then 1, 2, 3 all carved.
    expect(BARK_NUMBER_FRAMES[0]).toEqual([0, 0, 0]);
    expect(BARK_NUMBER_FRAMES[4]).toEqual([1, 1, 1]);
    expect(VINE_LAB_FRAMES[3]).toEqual([1, 1]);
  });

  it("writes one keyframe stop per frame, closing loops on frame 1", () => {
    const css = environmentCss();
    expect(stops(css, "jg-leaf-sway")).toEqual(["0%", "16.67%", "33.33%", "50%", "66.67%", "83.33%", "100%"]);
    expect(stops(css, "jg-sunbeam")).toEqual(["0%", "25%", "50%", "75%", "100%"]);
    expect(stops(css, "jg-wing")).toHaveLength(9);
    expect(stops(css, "jg-bark-1")).toEqual(["0%", "25%", "50%", "75%", "100%"]);
    expect(loopKeyframes("x", ["a: 1;", "a: 2;"])).toBe("@keyframes x { 0% { a: 1; } 50% { a: 2; } 100% { a: 1; } }");
    expect(onceKeyframes("y", ["a: 1;", "a: 2;"])).toBe("@keyframes y { 0% { a: 1; } 100% { a: 2; } }");
  });

  it("stops every environment animation on a still screen", () => {
    const css = environmentCss();
    for (const cls of ["jg-sway", "jg-beam", "jg-wing", "jg-flight", "jg-bubble", "jg-mote", "jg-ripple", "jg-flow", "jg-twinkle"]) {
      expect(css, cls).toMatch(new RegExp(`\\[data-still="true"\\] \\.${cls}[,\\s]`));
    }
  });
});

describe("parallax", () => {
  it("moves near layers more than far ones, opposite the camera, and never past the reach", () => {
    expect(layerOffset(0, 1, 1)).toEqual({ x: -0, y: -0 });
    expect(layerOffset(1, 1, 0).x).toBe(-PARALLAX_REACH.x);
    expect(Math.abs(layerOffset(0.25, 1, 0).x)).toBeLessThan(Math.abs(layerOffset(0.75, 1, 0).x));
    expect(layerOffset(1, 5, -5)).toEqual({ x: -PARALLAX_REACH.x, y: PARALLAX_REACH.y });
  });
});

describe("JungleBackdrop", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-calm");
    document.documentElement.removeAttribute("data-reduce-motion");
  });

  it("draws the spec's layers, far to near, and is hidden from screen readers", () => {
    render(<JungleBackdrop />);
    const backdrop = screen.getByTestId("jungle-backdrop");
    expect(backdrop).toHaveAttribute("aria-hidden", "true");
    const depths = [...backdrop.querySelectorAll("[data-depth]")].map((el) => Number(el.getAttribute("data-depth")));
    expect(depths.length).toBeGreaterThanOrEqual(6);
    expect(depths[0]).toBe(Math.min(...depths));
    expect(depths[depths.length - 1]).toBe(1);
    expect(backdrop.querySelectorAll(".jg-sway").length).toBeGreaterThan(10);
    expect(backdrop.querySelectorAll(".jg-beam")).toHaveLength(5);
    expect(backdrop.querySelectorAll(".jg-wing")).toHaveLength(6);
    expect(backdrop.querySelectorAll(".jg-mote").length).toBeGreaterThan(10);
    expect(backdrop).toHaveAttribute("data-still", "false");
  });

  it("has a scene for each map region", () => {
    expect(REGION_VARIANT).toEqual({ number_meadow: "grove", fact_forest: "pond", place_valley: "cliffs", balance_bay: "river" });
    for (const variant of ["grove", "pond", "cliffs", "river"] as const) {
      const { unmount } = render(<JungleBackdrop variant={variant} />);
      expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-variant", variant);
      unmount();
    }
  });

  it("holds still under reduced motion, from the prop or the in-app switch", () => {
    const { unmount } = render(<JungleBackdrop reducedMotion />);
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-still", "true");
    unmount();
    document.documentElement.setAttribute("data-reduce-motion", "true");
    render(<JungleBackdrop />);
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-still", "true");
  });

  it("calm mode holds still, leaves out the butterflies and motes, and shows Zen", () => {
    render(<JungleBackdrop calm />);
    const backdrop = screen.getByTestId("jungle-backdrop");
    expect(backdrop).toHaveAttribute("data-still", "true");
    expect(backdrop.querySelectorAll(".jg-wing")).toHaveLength(0);
    expect(backdrop.querySelectorAll(".jg-mote")).toHaveLength(0);
    expect(screen.getByTestId("calm-zen").querySelector('[data-animal="zen"]')).not.toBeNull();
  });

  it("moves the camera by sliding each layer box, not by a property every jungle element inherits", () => {
    render(<JungleBackdrop focus={{ x: 1, y: 0.5 }} />);
    const backdrop = screen.getByTestId("jungle-backdrop");
    expect(backdrop.style.getPropertyValue("--jg-cam-x")).toBe("");
    const layers = [...backdrop.querySelectorAll<HTMLElement>("[data-depth]")];
    for (const layer of layers) {
      // Each depth is its own box with its own SVG, so a swaying leaf repaints only its layer.
      expect(layer.tagName).toBe("DIV");
      expect(layer.querySelector(":scope > svg")).not.toBeNull();
      expect(layer.style.transform).toBe(layerTransform(Number(layer.dataset.depth), 1, 0));
    }
    expect(layerTransform(1, 1, 0)).toBe(`translate(${-PARALLAX_REACH.x}px, 0px)`);
  });

  it("keeps the camera centred when still", () => {
    render(<JungleBackdrop calm focus={{ x: 1, y: 1 }} />);
    for (const layer of screen.getByTestId("jungle-backdrop").querySelectorAll<HTMLElement>("[data-depth]")) {
      expect(layer.style.transform).toBe(layerTransform(Number(layer.dataset.depth), 0, 0));
    }
  });

  it("scatters things the same way on every load", () => {
    const a = seeded(7);
    const b = seeded(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
