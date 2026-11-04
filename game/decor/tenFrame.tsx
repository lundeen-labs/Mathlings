/**
 * The boards of the ten-frame family's Wave 1a kinds, drawn in the jungle style (ink outline, palette
 * fills) in scene coordinates, under the Stage's slots and pieces (the Stage's SVG layer is aria-hidden,
 * so all of this is decoration; what each piece is and where it sits is told by the pieces' own names):
 *   Firefly Count   a glass jar holding the ten-frame, beside a dusk meadow where the fireflies wait;
 *                   a firefly in the jar glows (a halo round its space)
 *   Hop On the Log  Zen's log under the ten spaces, and the pond the waiting frogs sit in
 * One More Banana reuses Beaker's woven basket (`game/boards.tsx`), one per ten.
 */

import { useId } from "react";
import { PALETTE } from "../palette";

const INK = PALETTE.ink;
const GLASS = "#EAF6FB";
const LOG = "#A8723F";
const LOG_LIGHT = "#C68B4C";
const WATER = "#BFE9F7";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The firefly jar: a glass box with a wooden lid, holding the ten-frame's spaces. */
export function FireflyJar({ x, y, w, h }: Box) {
  return (
    <g data-board="jar">
      <rect x={x} y={y + 4} width={w} height={h} rx={20} fill={INK} opacity={0.16} />
      <rect x={x} y={y} width={w} height={h} rx={20} fill={GLASS} stroke={INK} strokeWidth={4} />
      {/* the glass's shine */}
      <path d={`M ${x + 12} ${y + h - 18} L ${x + 12} ${y + 22}`} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.9} />
      {/* the lid, tied on with string */}
      <rect x={x + w * 0.18} y={y - 12} width={w * 0.64} height={14} rx={6} fill={PALETTE.bark} stroke={INK} strokeWidth={3} />
      <path d={`M ${x + w * 0.2} ${y + 3} H ${x + w * 0.8}`} stroke={PALETTE.peach} strokeWidth={3} strokeDasharray="5 4" />
    </g>
  );
}

/** A glow round each space a firefly sits in: what "lit" looks like (the halo shows round the pocket). */
export function FireflyGlows({ at, r }: { at: readonly { x: number; y: number }[]; r: number }) {
  return (
    <g data-board="glows">
      {at.map((p) => (
        <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={r} fill={PALETTE.golden} opacity={0.75} />
      ))}
    </g>
  );
}

/** Dusk over Banana Grove: a sky fading from purple to peach, the first stars, a moon and tall grass. */
export function DuskMeadow({ x, y, w, h }: Box) {
  const sky = `dusk-sky-${useId().replace(/[^a-zA-Z0-9]/g, "")}`; // an id url(#...) can always resolve
  const stars = [
    [0.12, 0.14],
    [0.32, 0.08],
    [0.58, 0.16],
    [0.47, 0.42],
    [0.2, 0.55],
    [0.7, 0.5],
  ];
  return (
    <g data-board="meadow">
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.purple} />
          <stop offset="0.6" stopColor={PALETTE.lavender} />
          <stop offset="1" stopColor={PALETTE.peach} />
        </linearGradient>
      </defs>
      <rect x={x} y={y + 4} width={w} height={h} rx={22} fill={INK} opacity={0.16} />
      <rect x={x} y={y} width={w} height={h} rx={22} fill={`url(#${sky})`} stroke={INK} strokeWidth={4} />
      {/* A thin crescent, so it is never counted as one more glowing firefly (wave review, 2026-11-04). */}
      <path
        data-testid="dusk-moon"
        d={`M ${x + w - 26} ${y + 14} A 14 14 0 1 0 ${x + w - 26} ${y + 42} A 18 18 0 0 1 ${x + w - 26} ${y + 14} Z`}
        fill={PALETTE.lemon}
        stroke={INK}
        strokeWidth={2}
      />
      <g fill="#FFFFFF">
        {stars.map(([sx, sy]) => (
          <circle key={`${sx}-${sy}`} cx={x + sx * w} cy={y + sy * h} r={2.2} />
        ))}
      </g>
      {/* tall grass along the bottom edge */}
      <g stroke={PALETTE.canopy} strokeWidth={3} strokeLinecap="round" fill="none">
        {Array.from({ length: Math.floor(w / 18) }, (_, i) => {
          const gx = x + 12 + i * 18;
          const lean = i % 2 === 0 ? -5 : 5;
          return <path key={gx} d={`M ${gx} ${y + h - 4} q ${lean} -10 ${lean * 1.6} -${14 + (i % 3) * 4}`} />;
        })}
      </g>
    </g>
  );
}

/** The pictorial meadow: a plain box the dots are scattered in. */
export function PlainScatterBox({ x, y, w, h }: Box) {
  return <rect x={x} y={y} width={w} height={h} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={2} strokeDasharray="8 6" />;
}

/** Zen's log, lying under the ten spaces: bark, a ring of end grain at each end, a patch of moss. */
export function FrogLog({ x, y, w, h }: Box) {
  return (
    <g data-board="log">
      <rect x={x} y={y + 5} width={w} height={h} rx={h / 2.4} fill={INK} opacity={0.16} />
      <rect x={x} y={y} width={w} height={h} rx={h / 2.4} fill={LOG} stroke={INK} strokeWidth={4} />
      <g stroke={LOG_LIGHT} strokeWidth={3} strokeLinecap="round" opacity={0.8}>
        {[0.3, 0.5, 0.7].map((f) => (
          <path key={f} d={`M ${x + 30} ${y + h * f} Q ${x + w / 2} ${y + h * f + 6} ${x + w - 30} ${y + h * f}`} fill="none" />
        ))}
      </g>
      {[x + 12, x + w - 12].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={y + h / 2} rx={10} ry={h / 2 - 6} fill={PALETTE.peach} stroke={INK} strokeWidth={3} />
          <ellipse cx={cx} cy={y + h / 2} rx={4} ry={h / 4} fill="none" stroke={LOG} strokeWidth={2} />
        </g>
      ))}
      <path d={`M ${x + w * 0.62} ${y + 2} q 14 -8 30 0 q 10 -6 20 2`} fill="none" stroke={PALETTE.canopy} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/** The pond below the log, where the frogs wait to hop on: water with a lighter band where it meets the log. */
export function FrogPond({ x, y, w, h }: Box) {
  return (
    <g data-board="pond">
      <rect x={x} y={y} width={w} height={h} rx={26} fill={WATER} stroke={INK} strokeWidth={3} />
      <path d={`M ${x + 24} ${y + 7} H ${x + w - 24}`} stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}
