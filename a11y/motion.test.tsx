import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useReducedMotion } from "./motion";

/**
 * Build a minimal MediaQueryList stub. `matchesReduce` decides what the
 * `(prefers-reduced-motion: reduce)` query resolves to.
 */
function stubMatchMedia(matchesReduce: boolean) {
  window.matchMedia = vi.fn((query: string) => {
    const isReduceQuery = query.includes("reduce");
    return {
      matches: isReduceQuery ? matchesReduce : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useReducedMotion", () => {
  it("returns true when prefers-reduced-motion is reduce", () => {
    stubMatchMedia(true);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
  });

  it("returns false when prefers-reduced-motion is not set", () => {
    stubMatchMedia(false);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});
