import { PALETTE } from "../palette";

/** Outline width in the 100-unit piece drawings, the same weight as the other pieces in `game/art.tsx`. */
const OUT = 5;

/**
 * A little bird, the counter of Nest Story (`ten_frame_build:story`), seen from the side in the 100-unit
 * piece box: a round body with a folded wing, a round head with one big eye and a short pointed beak,
 * a fanned tail and two thin legs. The beak, the tail and the wing tell it apart from the round
 * coconut and the little frog by shape, not only by colour. A locked piece keeps the shape with a pale
 * body and a dashed outline, as the banana and coconut do.
 *
 * A static placeholder drawn for Wave 1b's foundation (contract wave-1b.md §3.1 F5); the TenFrame
 * package (Q1) owns this file afterwards and may redraw it.
 */
export function Bird({ locked }: { locked: boolean }) {
  const body = locked ? "#FDE7D6" : PALETTE.coral;
  const wing = locked ? "#F6D2BF" : PALETTE.orange;
  const dash = locked ? "9 6" : undefined;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* the fanned tail, behind the body */}
      <path d="M 22 54 L 4 40 L 6 58 L 2 70 L 22 64 Z" fill={wing} stroke={PALETTE.ink} strokeWidth={OUT * 0.8} strokeDasharray={dash} />
      {/* legs */}
      <path d="M 44 84 L 42 96 M 56 84 L 58 96" stroke={PALETTE.ink} strokeWidth={3.5} />
      {/* body */}
      <ellipse cx={46} cy={62} rx={30} ry={24} fill={body} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      {/* the folded wing */}
      <path d="M 30 56 C 38 46, 58 50, 62 64 C 52 74, 36 72, 30 56 Z" fill={wing} stroke={PALETTE.ink} strokeWidth={OUT * 0.7} strokeDasharray={dash} />
      {/* head */}
      <circle cx={70} cy={34} r={18} fill={body} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      {/* the short pointed beak */}
      <path d="M 86 30 L 99 36 L 86 42 Z" fill={locked ? "#FFF3C4" : PALETTE.golden} stroke={PALETTE.ink} strokeWidth={OUT * 0.7} strokeDasharray={dash} />
      <g opacity={locked ? 0.55 : 1}>
        <circle cx={74} cy={31} r={6} fill="#FFFFFF" />
        <circle cx={75} cy={31} r={3.2} fill={PALETTE.ink} />
        <circle cx={66} cy={42} r={3.5} fill={PALETTE.lightRed} opacity={0.8} />
      </g>
    </g>
  );
}
