import { PALETTE } from "../palette";

/** Outline width in the 100-unit piece drawings, the same weight as the other pieces in `game/art.tsx`. */
const OUT = 5;

/**
 * A little frog, the counter of Hop On the Log (`ten_frame_build:join`), drawn in the 100-unit piece
 * box: a round body with two eye bumps on top, big eyes and a smile. Rhythm himself is the number
 * line's marker (`frog`); these are the frogs a child counts. The eye bumps tell it apart from the
 * round coconut by shape, not only by colour. A locked pre-fill (the frogs already on the log) keeps
 * the shape with a pale body and a dashed outline, as the banana and coconut do.
 *
 * Placeholder drawing: the ten-frame package owns this file and replaces it with the finished art.
 */
export function Froglet({ locked }: { locked: boolean }) {
  const skin = locked ? "#D8F3E6" : PALETTE.mint;
  const dash = locked ? "9 6" : undefined;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* body */}
      <ellipse cx={50} cy={64} rx={38} ry={28} fill={skin} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      {/* eye bumps */}
      <circle cx={32} cy={36} r={14} fill={skin} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      <circle cx={68} cy={36} r={14} fill={skin} stroke={PALETTE.ink} strokeWidth={OUT} strokeDasharray={dash} />
      <g opacity={locked ? 0.55 : 1}>
        <circle cx={32} cy={36} r={8} fill="#FFFFFF" />
        <circle cx={68} cy={36} r={8} fill="#FFFFFF" />
        <circle cx={33} cy={37} r={4} fill={PALETTE.ink} />
        <circle cx={67} cy={37} r={4} fill={PALETTE.ink} />
        {/* smile and a spot on the back */}
        <path d="M 34 64 Q 50 76 66 64" fill="none" stroke={PALETTE.ink} strokeWidth={3.5} />
        <circle cx={72} cy={74} r={4} fill={PALETTE.teal} />
      </g>
    </g>
  );
}
