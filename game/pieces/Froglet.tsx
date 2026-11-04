import { PALETTE } from "../palette";

/** Outline width in the 100-unit piece drawings, the same weight as the other pieces in `game/art.tsx`. */
const OUT = 5;

/**
 * A little frog, the counter of Hop On the Log (`ten_frame_build:join`), drawn in the 100-unit piece
 * box: a round body on two folded back legs, two front feet, two eye bumps on top, big eyes and a
 * smile. Rhythm himself is the number line's marker (`frog`); these are the frogs a child counts. The
 * eye bumps and feet tell it apart from the round coconut by shape, not only by colour. A locked piece
 * (the frogs already on the log) keeps the shape with a pale body and a dashed outline, as the banana
 * and coconut do.
 */
export function Froglet({ locked }: { locked: boolean }) {
  const skin = locked ? "#D8F3E6" : PALETTE.mint;
  const leg = locked ? "#C6EAD8" : PALETTE.turquoise;
  const dash = locked ? "9 6" : undefined;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* folded back legs, behind the body */}
      <ellipse cx={22} cy={76} rx={16} ry={11} fill={leg} stroke={PALETTE.ink} strokeWidth={OUT * 0.8} strokeDasharray={dash} />
      <ellipse cx={78} cy={76} rx={16} ry={11} fill={leg} stroke={PALETTE.ink} strokeWidth={OUT * 0.8} strokeDasharray={dash} />
      {/* body */}
      <ellipse cx={50} cy={62} rx={36} ry={27} fill={skin} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      {/* eye bumps */}
      <circle cx={32} cy={35} r={14} fill={skin} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      <circle cx={68} cy={35} r={14} fill={skin} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      <g opacity={locked ? 0.55 : 1}>
        <circle cx={32} cy={35} r={8} fill="#FFFFFF" />
        <circle cx={68} cy={35} r={8} fill="#FFFFFF" />
        <circle cx={33} cy={36} r={4} fill={PALETTE.ink} />
        <circle cx={67} cy={36} r={4} fill={PALETTE.ink} />
        {/* smile, cheeks and a spot on the back */}
        <path d="M 36 60 Q 50 71 64 60" fill="none" stroke={PALETTE.ink} strokeWidth={3.5} />
        <circle cx={27} cy={58} r={4} fill={PALETTE.coral} opacity={0.7} />
        <circle cx={73} cy={58} r={4} fill={PALETTE.coral} opacity={0.7} />
        {/* two front feet */}
        <path d="M 38 86 l -4 6 M 38 86 l 1 7 M 38 86 l 5 5" stroke={PALETTE.ink} strokeWidth={3} />
        <path d="M 62 86 l 4 6 M 62 86 l -1 7 M 62 86 l -5 5" stroke={PALETTE.ink} strokeWidth={3} />
      </g>
    </g>
  );
}
