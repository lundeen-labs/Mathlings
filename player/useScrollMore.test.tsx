import { describe, it, expect } from "vitest";
import { act, fireEvent, renderHook } from "@testing-library/react";
import { useScrollMore } from "./useScrollMore";

/** A box that is `box` px tall around `content` px of content, scrolled `top` px (happy-dom lays nothing out). */
function boxOf(box: number, content: number, top = 0): HTMLDivElement {
  const el = document.createElement("div");
  let scrolled = top;
  Object.defineProperty(el, "clientHeight", { configurable: true, get: () => box });
  Object.defineProperty(el, "scrollHeight", { configurable: true, get: () => content });
  Object.defineProperty(el, "scrollTop", { configurable: true, get: () => scrolled, set: (v: number) => { scrolled = v; } });
  document.body.append(el);
  return el;
}

describe("useScrollMore — whether Newton's docked words scroll, and whether more is below", () => {
  it("words that fit neither scroll nor have more below", () => {
    const { result } = renderHook(() => useScrollMore(boxOf(120, 120), true, "a"));
    expect(result.current).toEqual({ scrolls: false, more: false });
  });

  it("a pixel past the box is layout rounding, not a scroll", () => {
    const { result } = renderHook(() => useScrollMore(boxOf(120, 121), true, "a"));
    expect(result.current.scrolls).toBe(false);
  });

  it("taller words scroll, with more below until they are scrolled to the end", () => {
    const el = boxOf(120, 200);
    const { result } = renderHook(() => useScrollMore(el, true, "a"));
    expect(result.current).toEqual({ scrolls: true, more: true });
    act(() => {
      el.scrollTop = 80; // to the end: 80 + 120 = 200
      fireEvent.scroll(el);
    });
    expect(result.current).toEqual({ scrolls: true, more: false });
    act(() => {
      el.scrollTop = 30; // back up: more below again
      fireEvent.scroll(el);
    });
    expect(result.current.more).toBe(true);
  });

  it("reads nothing while not docked, and nothing with no box", () => {
    const el = boxOf(120, 200);
    const { result, rerender } = renderHook(({ active, box }) => useScrollMore(box, active, "a"), {
      initialProps: { active: false, box: el as HTMLDivElement | null },
    });
    expect(result.current).toEqual({ scrolls: false, more: false });
    rerender({ active: true, box: el });
    expect(result.current.scrolls).toBe(true);
    rerender({ active: true, box: null }); // the bubble tucked: the box is gone
    expect(result.current).toEqual({ scrolls: false, more: false });
  });

  it("reads the box again when its words change", () => {
    let content = 100;
    const el = document.createElement("div");
    Object.defineProperty(el, "clientHeight", { configurable: true, get: () => 120 });
    Object.defineProperty(el, "scrollHeight", { configurable: true, get: () => content });
    document.body.append(el);
    const { result, rerender } = renderHook(({ key }) => useScrollMore(el, true, key), { initialProps: { key: "miss 1" } });
    expect(result.current.scrolls).toBe(false);
    content = 260; // the next rung brings Zen's breath
    rerender({ key: "miss 3" });
    expect(result.current).toEqual({ scrolls: true, more: true });
  });
});
