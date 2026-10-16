import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PALETTE } from "./palette";

describe("jungle palette", () => {
  it("has exactly Tyler's colours", () => {
    expect(PALETTE).toEqual({
      purple: "#B79CED",
      orange: "#F5A04A",
      sky: "#8FD3F4",
      lemon: "#FFF07A",
      mint: "#A8E6CF",
      coral: "#FF8A80",
      lavender: "#D9C8F5",
      peach: "#FFD3B0",
      aqua: "#7FE0D8",
      lightRed: "#FF9E9E",
      teal: "#1F9E9A",
      turquoise: "#3CC8C0",
      golden: "#FFC93C",
      ink: "#2B2340",
      canopy: "#2E7D5B",
      bark: "#7A5233",
    });
  });

  it("is mirrored one for one as --color-jg-* tokens in the Tailwind theme", () => {
    const css = readFileSync(join(__dirname, "..", "src", "index.css"), "utf8");
    for (const [name, hex] of Object.entries(PALETTE)) {
      const match = css.match(new RegExp(`--color-jg-${name}:\\s*(#[0-9a-fA-F]{6})`));
      expect(match?.[1]?.toUpperCase(), name).toBe(hex);
    }
  });
});
