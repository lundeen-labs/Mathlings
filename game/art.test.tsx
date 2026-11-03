import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { PieceArt, PropIcon } from "./art";
import type { PieceSkin } from "./story";

/** How many outlines in the drawing are dashed: the mark of a locked pre-fill. */
function dashed(skin: PieceSkin, locked: boolean): number {
  const { container } = render(<PieceArt skin={skin} w={44} h={44} locked={locked} />);
  return container.querySelectorAll("[stroke-dasharray]").length;
}

describe("PieceArt", () => {
  it("draws the firefly and the little frog as their own pieces, hidden from screen readers", () => {
    for (const skin of ["firefly", "froglet"] as const) {
      const { container } = render(<PieceArt skin={skin} w={44} h={44} />);
      const svg = container.querySelector("svg");
      expect(svg, skin).not.toBeNull();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(container.querySelectorAll("ellipse, circle, path").length, skin).toBeGreaterThan(3);
    }
  });

  it("draws Bamboo Bundler's loose stick as its own upright piece, hidden from screen readers", () => {
    const { container } = render(<PieceArt skin="cane" w={44} h={44} />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    // one cane with one node ring: drawn apart from the ten-segment bamboo ten
    expect(container.querySelectorAll("line")).toHaveLength(1);
    const bamboo = render(<PieceArt skin="bamboo" w={12} h={120} />).container;
    expect(bamboo.querySelectorAll("line").length).toBeGreaterThan(1);
  });

  it("draws a locked nut, stone, firefly, frog or cane with a dashed outline, and an unlocked one without", () => {
    for (const skin of ["nut", "stone", "firefly", "froglet", "cane", "banana", "coconut"] as const) {
      expect(dashed(skin, true), `${skin} locked`).toBeGreaterThan(0);
      expect(dashed(skin, false), `${skin} unlocked`).toBe(0);
    }
  });

  it("gives the new skins a prop icon too", () => {
    for (const skin of ["firefly", "froglet", "cane"] as const) {
      const { container } = render(<PropIcon skin={skin} />);
      expect(container.querySelector(`[data-prop="${skin}"] svg`), skin).not.toBeNull();
    }
  });
});
