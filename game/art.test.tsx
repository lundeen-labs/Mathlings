import { describe, it, expect } from "vitest";
import type React from "react";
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
    for (const skin of ["firefly", "froglet", "cane", "bird"] as const) {
      const { container } = render(<PropIcon skin={skin} />);
      expect(container.querySelector(`[data-prop="${skin}"] svg`), skin).not.toBeNull();
    }
  });
});

describe("PieceArt — Wave 1b's pieces and looks", () => {
  const WAVE_1B_SKINS = ["bird", "feather", "leaf", "mango", "pineapple", "basket", "sack", "box"] as const;
  const html = (el: React.ReactElement) => render(el).container.innerHTML;

  it("draws the bird and every object and container as its own picture, hidden from screen readers", () => {
    const drawn = new Map<string, string>();
    for (const skin of WAVE_1B_SKINS) {
      const { container } = render(<PieceArt skin={skin} w={44} h={44} />);
      const svg = container.querySelector("svg");
      expect(svg, skin).not.toBeNull();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(container.querySelectorAll("ellipse, circle, path, rect").length, skin).toBeGreaterThan(3);
      drawn.set(skin, container.innerHTML);
    }
    expect(new Set(drawn.values()).size).toBe(WAVE_1B_SKINS.length); // no two share a drawing
    for (const reused of ["coconut", "nut", "stone", "banana"] as const) {
      expect([...drawn.values()], reused).not.toContain(html(<PieceArt skin={reused} w={44} h={44} />));
    }
  });

  it("draws a locked bird, object or container with a dashed outline, and an unlocked one without", () => {
    for (const skin of WAVE_1B_SKINS) {
      expect(dashed(skin, true), `${skin} locked`).toBeGreaterThan(0);
      expect(dashed(skin, false), `${skin} unlocked`).toBe(0);
    }
  });

  it("draws a reflected piece upside down, see-through, under a ripple line", () => {
    const { container } = render(<PieceArt skin="froglet" w={44} h={44} reflected />);
    const look = container.querySelector<HTMLElement>('[data-look="reflected"]');
    expect(look).not.toBeNull();
    const flipped = look!.firstElementChild as HTMLElement;
    expect(flipped.style.transform).toBe("scaleY(-1)");
    expect(Number(flipped.style.opacity)).toBeLessThan(1);
    expect(flipped.innerHTML).toBe(html(<PieceArt skin="froglet" w={44} h={44} />)); // the same frog, flipped
    expect(look!.querySelectorAll(":scope > svg path")).toHaveLength(1); // the ripple
    expect(look!.querySelector(":scope > svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws a plain piece as an empty box its own size, whatever its skin", () => {
    for (const skin of ["basket", "sack", "box", "mango", "coconut"] as const) {
      const { container } = render(<PieceArt skin={skin} w={60} h={40} plain />);
      const box = container.querySelector('[data-look="plain"]');
      expect(box, skin).not.toBeNull();
      expect(box).toHaveAttribute("width", "57");
      expect(box).toHaveAttribute("height", "37");
      expect(container.querySelectorAll("path, circle, ellipse, line").length, skin).toBe(0); // no detail at all
    }
    expect(html(<PieceArt skin="basket" w={60} h={40} plain />)).toBe(html(<PieceArt skin="box" w={60} h={40} plain />));
  });

  it("draws every Wave 1a piece exactly as before when no look is asked", () => {
    for (const skin of ["banana", "froglet", "stone", "dot", "plain"] as const) {
      expect(html(<PieceArt skin={skin} w={44} h={44} reflected={false} plain={false} />), skin).toBe(html(<PieceArt skin={skin} w={44} h={44} />));
    }
  });
});
