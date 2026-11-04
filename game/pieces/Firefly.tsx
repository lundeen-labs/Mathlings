import { PALETTE } from "../palette";

/** Outline width in the 100-unit piece drawings, the same weight as the other pieces in `game/art.tsx`. */
const OUT = 5;
/** The firefly's back and wing cases: a dusk purple-brown, dark enough to carry the ink outline's shape. */
const BODY = "#6B5A86";

/**
 * A firefly, the counter of Firefly Count (`ten_frame_build:scatter`), seen from above in the 100-unit
 * piece box: an orange head shield with two eyes and two antennae, a long dark body under two
 * see-through wings, and the glowing lantern at its tail with a soft glow round it. Its shape (the long
 * body, the wings, the antennae) tells it apart from every other counter, not only its colour. A locked
 * piece keeps the shape with an unlit, pale lantern and a dashed outline, as the banana and coconut do.
 */
export function Firefly({ locked }: { locked: boolean }) {
  const dash = locked ? "9 6" : undefined;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* the glow round the lantern */}
      {!locked && <circle cx={50} cy={72} r={30} fill={PALETTE.lemon} opacity={0.5} />}
      {/* antennae */}
      <path d="M 45 16 C 41 8, 35 5, 29 7" fill="none" stroke={PALETTE.ink} strokeWidth={3.5} />
      <path d="M 55 16 C 59 8, 65 5, 71 7" fill="none" stroke={PALETTE.ink} strokeWidth={3.5} />
      {/* the lantern at the tail */}
      <ellipse
        cx={50}
        cy={72}
        rx={16}
        ry={19}
        fill={locked ? "#FFF8C4" : PALETTE.lemon}
        stroke={PALETTE.ink}
        strokeWidth={OUT}
        strokeDasharray={dash}
      />
      <ellipse cx={50} cy={76} rx={9} ry={10} fill={PALETTE.golden} opacity={locked ? 0.3 : 0.95} />
      {/* the body, under the wings */}
      <ellipse cx={50} cy={44} rx={14} ry={20} fill={BODY} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      {/* see-through wings, spread a little */}
      <g opacity={locked ? 0.45 : 0.85}>
        <ellipse cx={36} cy={46} rx={11} ry={21} transform="rotate(18 36 46)" fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth={OUT * 0.6} />
        <ellipse cx={64} cy={46} rx={11} ry={21} transform="rotate(-18 64 46)" fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth={OUT * 0.6} />
      </g>
      {/* the head shield and the eyes */}
      <ellipse cx={50} cy={22} rx={13} ry={10} fill={locked ? "#FBE3C6" : PALETTE.orange} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      <circle cx={45} cy={21} r={3.4} fill="#FFFFFF" />
      <circle cx={55} cy={21} r={3.4} fill="#FFFFFF" />
      <circle cx={45.6} cy={21.6} r={1.6} fill={PALETTE.ink} />
      <circle cx={55.6} cy={21.6} r={1.6} fill={PALETTE.ink} />
    </g>
  );
}
