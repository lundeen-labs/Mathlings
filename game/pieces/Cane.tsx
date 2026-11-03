import { PALETTE } from "../palette";

/** Outline width in the 100-unit piece drawings, the same weight as the other pieces in `game/art.tsx`. */
const OUT = 5;

/**
 * A loose bamboo stick, the one of Bamboo Bundler (`base_ten_compose:bundle`), drawn in the 100-unit
 * piece box: one upright cane with a single node ring and a leaf at the top. Ten of them tie into a
 * bundle, the ten-segment `bamboo` stick, so it is drawn in the same mint and teal; its single node
 * and upright shape tell it apart from the round nut (the usual one) and from the ten itself. A locked
 * pre-fill keeps the shape with a pale fill and a dashed outline, as the nut and stone do.
 *
 * Placeholder drawing: the base-ten package owns this file and replaces it with the finished art.
 */
export function Cane({ locked }: { locked: boolean }) {
  const dash = locked ? "9 6" : undefined;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <rect
        x={38}
        y={10}
        width={24}
        height={84}
        rx={10}
        fill={locked ? "#DDF5EA" : PALETTE.mint}
        stroke={PALETTE.ink}
        strokeWidth={OUT}
        strokeDasharray={dash}
      />
      {/* one node ring: a single stick, not the ten-segment bundle */}
      <line x1={40} y1={52} x2={60} y2={52} stroke={PALETTE.teal} strokeWidth={5} opacity={locked ? 0.4 : 1} />
      {/* a highlight down one side for roundness */}
      <rect x={43} y={16} width={4.5} height={72} rx={2.2} fill="#FFFFFF" opacity={0.55} />
      {/* a leaf at the top */}
      <path
        d="M 50 12 q 26 -12 34 2 q -18 10 -34 -2 z"
        fill={locked ? "#B9D9C8" : PALETTE.canopy}
        stroke={PALETTE.ink}
        strokeWidth={OUT * 0.5}
      />
    </g>
  );
}
