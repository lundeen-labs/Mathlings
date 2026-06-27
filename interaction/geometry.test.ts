import { describe, it, expect } from "vitest";
import {
  dist,
  clamp,
  pointInRect,
  pointInCircle,
  add,
  sub,
  scale,
  lerp,
  closestPointOnSegment,
} from "./geometry";

describe("geometry", () => {
  it("dist is euclidean distance", () => {
    expect(dist({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(dist({ x: 1, y: 1 }, { x: 1, y: 1 })).toBe(0);
  });

  it("clamp keeps n within [lo, hi]", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
    expect(clamp(0, 0, 10)).toBe(0); // on lower boundary
    expect(clamp(10, 0, 10)).toBe(10); // on upper boundary
  });

  it("pointInRect includes the boundary", () => {
    const r = { x: 0, y: 0, w: 10, h: 10 };
    expect(pointInRect({ x: 5, y: 5 }, r)).toBe(true);
    expect(pointInRect({ x: 0, y: 0 }, r)).toBe(true); // top-left corner
    expect(pointInRect({ x: 10, y: 10 }, r)).toBe(true); // bottom-right corner
    expect(pointInRect({ x: 10, y: 5 }, r)).toBe(true); // right edge
    expect(pointInRect({ x: -0.01, y: 5 }, r)).toBe(false);
    expect(pointInRect({ x: 5, y: 10.01 }, r)).toBe(false);
  });

  it("pointInCircle includes the boundary", () => {
    const c = { x: 0, y: 0 };
    expect(pointInCircle({ x: 0, y: 0 }, c, 5)).toBe(true); // center
    expect(pointInCircle({ x: 5, y: 0 }, c, 5)).toBe(true); // exactly on edge
    expect(pointInCircle({ x: 3, y: 4 }, c, 5)).toBe(true); // on edge (dist 5)
    expect(pointInCircle({ x: 5.01, y: 0 }, c, 5)).toBe(false);
  });

  it("add / sub / scale combine vectors componentwise", () => {
    expect(add({ x: 1, y: 2 }, { x: 3, y: 4 })).toEqual({ x: 4, y: 6 });
    expect(sub({ x: 5, y: 5 }, { x: 1, y: 2 })).toEqual({ x: 4, y: 3 });
    expect(scale({ x: 2, y: -3 }, 2)).toEqual({ x: 4, y: -6 });
  });

  it("lerp interpolates between a and b", () => {
    const a = { x: 0, y: 0 };
    const b = { x: 10, y: 20 };
    expect(lerp(a, b, 0)).toEqual({ x: 0, y: 0 });
    expect(lerp(a, b, 1)).toEqual({ x: 10, y: 20 });
    expect(lerp(a, b, 0.5)).toEqual({ x: 5, y: 10 });
  });

  it("closestPointOnSegment returns the midpoint of a perpendicular drop", () => {
    const from = { x: 0, y: 0 };
    const to = { x: 10, y: 0 };
    expect(closestPointOnSegment({ x: 5, y: 4 }, from, to)).toEqual({ x: 5, y: 0 });
  });

  it("closestPointOnSegment clamps to the endpoints when projection falls beyond", () => {
    const from = { x: 0, y: 0 };
    const to = { x: 10, y: 0 };
    expect(closestPointOnSegment({ x: -5, y: 3 }, from, to)).toEqual({ x: 0, y: 0 }); // before `from`
    expect(closestPointOnSegment({ x: 50, y: 3 }, from, to)).toEqual({ x: 10, y: 0 }); // beyond `to`
  });

  it("closestPointOnSegment returns the endpoint for a degenerate (zero-length) segment", () => {
    const p = { x: 4, y: 4 };
    expect(closestPointOnSegment(p, { x: 2, y: 2 }, { x: 2, y: 2 })).toEqual({ x: 2, y: 2 });
  });
});
