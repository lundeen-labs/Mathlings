/**
 * The drawn part of the journey map: the dirt trail through the four stations. The jungle itself is
 * the illustrated backdrop behind the map. Decorative only; the stations themselves are buttons laid
 * over it. (The vine-lab and carved-number trees were removed on 2026-10-17: Tyler found they did not
 * match the rest of the scenery.)
 */

import { PALETTE } from "../game/palette";
import type { JourneyLayout, Trail } from "./journey";

const INK = PALETTE.ink;

export function JourneyScene({ layout, trail }: { layout: JourneyLayout; trail: Trail }) {
  const stops = Object.values(layout.stops).map((i) => layout.controls[i]);
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-testid="journey-scene"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}
    >
      {/* the trail */}
      <path d={trail.d} fill="none" stroke={INK} strokeWidth={32} strokeLinecap="round" strokeLinejoin="round" />
      <path d={trail.d} fill="none" stroke={PALETTE.peach} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
      <path d={trail.d} fill="none" stroke={PALETTE.orange} strokeWidth={5} strokeLinecap="round" strokeDasharray="1 20" opacity={0.55} />
      {stops.map((p) => (
        <g key={`${p.x},${p.y}`}>
          <ellipse cx={p.x} cy={p.y + 2} rx={30} ry={11} fill={PALETTE.lemon} stroke={INK} strokeWidth={2.5} />
          <ellipse cx={p.x - 6} cy={p.y - 1} rx={12} ry={3.5} fill="#FFFFFF" opacity={0.7} />
        </g>
      ))}
    </svg>
  );
}
