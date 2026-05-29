import { describe, it, expect, beforeEach } from "vitest";
import { getRenderer, registerRenderer, clearRenderers } from "./registry";
import type { RendererProps } from "./kernel";

const Dummy = (_props: RendererProps) => null;

describe("renderer registry", () => {
  beforeEach(() => clearRenderers());

  it("returns the registered renderer for a type", () => {
    registerRenderer("ten_frame_build", Dummy);
    expect(getRenderer("ten_frame_build")).toBe(Dummy);
  });

  it("returns null for an unregistered type", () => {
    expect(getRenderer("balance_equation")).toBeNull();
  });

  it("last registration wins", () => {
    const Other = (_p: RendererProps) => null;
    registerRenderer("make_ten", Dummy);
    registerRenderer("make_ten", Other);
    expect(getRenderer("make_ten")).toBe(Other);
  });
});
