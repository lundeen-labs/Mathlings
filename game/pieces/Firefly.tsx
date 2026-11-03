import { PALETTE } from "../palette";

/** Outline width in the 100-unit piece drawings, the same weight as the other pieces in `game/art.tsx`. */
const OUT = 5;

/**
 * A firefly, the counter of Firefly Count (`ten_frame_build:scatter`): a round glowing tail under a
 * dark head with two antennae and two see-through wings, drawn in the 100-unit piece box. Its shape
 * (wings and antennae) tells it apart from every other counter, not only its colour. A locked
 * pre-fill keeps the shape with a pale tail and a dashed outline, as the banana and coconut do.
 *
 * Placeholder drawing: the ten-frame package owns this file and replaces it with the finished art.
 */
export function Firefly({ locked }: { locked: boolean }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* antennae */}
      <path d="M 44 26 C 40 14, 32 10, 26 12" fill="none" stroke={PALETTE.ink} strokeWidth={3.5} />
      <path d="M 56 26 C 60 14, 68 10, 74 12" fill="none" stroke={PALETTE.ink} strokeWidth={3.5} />
      {/* wings, behind the body */}
      <g opacity={locked ? 0.45 : 0.8}>
        <ellipse cx={30} cy={44} rx={18} ry={11} transform="rotate(-25 30 44)" fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth={OUT * 0.6} />
        <ellipse cx={70} cy={44} rx={18} ry={11} transform="rotate(25 70 44)" fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth={OUT * 0.6} />
      </g>
      {/* the glowing tail */}
      <ellipse
        cx={50}
        cy={66}
        rx={20}
        ry={24}
        fill={locked ? "#FFF8C4" : PALETTE.lemon}
        stroke={PALETTE.ink}
        strokeWidth={OUT}
        strokeDasharray={locked ? "9 6" : undefined}
      />
      <ellipse cx={50} cy={70} rx={11} ry={13} fill={PALETTE.golden} opacity={locked ? 0.35 : 0.9} />
      {/* head */}
      <circle cx={50} cy={34} r={12} fill={PALETTE.ink} stroke={PALETTE.ink} strokeWidth={OUT * 0.6} />
      <circle cx={45} cy={32} r={2.6} fill="#FFFFFF" />
      <circle cx={55} cy={32} r={2.6} fill="#FFFFFF" />
    </g>
  );
}
