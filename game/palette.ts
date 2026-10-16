/**
 * The jungle palette, taken from Tyler's colour preferences by age
 * (`_ideas/BrainBuddies/color-preferences-by-age.txt`). K-2 spans ages 5 to 8, so the base is the
 * ages 3-5 list (purple through lightRed) with three ages 6-9 accents (teal, turquoise, golden),
 * plus ink for text and two jungle structure colours (canopy foliage, bark wood).
 *
 * The same values are mirrored as `--color-jg-<name>` tokens in the Tailwind `@theme` in
 * `src/index.css`; `palette.test.ts` keeps the two in step.
 *
 * Colour never carries meaning on its own in this game: every state these colours dress is also
 * told by shape, pose, label or icon.
 */
export const PALETTE = {
  /** Soft Purple */
  purple: "#B79CED",
  /** Warm Orange */
  orange: "#F5A04A",
  /** Sky Blue */
  sky: "#8FD3F4",
  /** Lemon Yellow */
  lemon: "#FFF07A",
  /** Mint Green */
  mint: "#A8E6CF",
  /** Coral Pink */
  coral: "#FF8A80",
  /** Lavender */
  lavender: "#D9C8F5",
  /** Peach */
  peach: "#FFD3B0",
  /** Aqua */
  aqua: "#7FE0D8",
  /** Light Red */
  lightRed: "#FF9E9E",
  /** Teal (ages 6-9 accent) */
  teal: "#1F9E9A",
  /** Turquoise (ages 6-9 accent) */
  turquoise: "#3CC8C0",
  /** Golden Yellow (ages 6-9 accent) */
  golden: "#FFC93C",
  /** Text ink: dark enough for WCAG AA on every pastel above */
  ink: "#2B2340",
  /** Deep jungle green for foliage */
  canopy: "#2E7D5B",
  /** Trunks and wood */
  bark: "#7A5233",
} as const;

export type PaletteName = keyof typeof PALETTE;
