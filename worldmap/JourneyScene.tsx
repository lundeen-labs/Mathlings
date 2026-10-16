/**
 * The drawn part of the journey map: the dirt trail through the four stations and the props from
 * Tyler's spec that stand along it: Newton's tree with the carved bark numbers at the start, Beaker's
 * vine lab over Banana Grove, the lily pond, the bamboo towers of Tower Cliffs and the river.
 * Decorative only; the stations themselves are buttons laid over it.
 */

import { PALETTE } from "../game/palette";
import { Bamboo, CarvedBarkTree, LilyPad, VineLab } from "../game/environment";
import type { JourneyLayout, Trail } from "./journey";

const INK = PALETTE.ink;

export function JourneyScene({ layout, trail }: { layout: JourneyLayout; trail: Trail }) {
  const { props } = layout;
  const stops = Object.values(layout.stops).map((i) => layout.controls[i]);
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-testid="journey-scene"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}
    >
      <path d={props.river.d} fill={PALETTE.sky} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <g className="jg-flow" style={{ animationDuration: "9s" }}>
        <path d={props.river.d} fill="none" stroke="#FFFFFF" strokeWidth={4} strokeDasharray="10 26" opacity={0.7} transform="translate(-14 0)" />
      </g>
      <ellipse cx={props.pond.x} cy={props.pond.y} rx={props.pond.rx} ry={props.pond.rx * 0.36} fill={PALETTE.sky} stroke={INK} strokeWidth={3} />
      <ellipse className="jg-ripple" cx={props.pond.x + 20} cy={props.pond.y + 6} rx={props.pond.rx * 0.4} ry={props.pond.rx * 0.12} fill="none" stroke="#FFFFFF" strokeWidth={3} />
      <LilyPad x={props.pond.x - props.pond.rx * 0.45} y={props.pond.y - 4} rx={30} fill={PALETTE.teal} flower={PALETTE.coral} />
      <LilyPad x={props.pond.x + props.pond.rx * 0.5} y={props.pond.y + 8} rx={24} fill={PALETTE.canopy} />
      <LilyPad x={props.pond.x + props.pond.rx * 0.05} y={props.pond.y + 18} rx={20} fill={PALETTE.turquoise} />
      <g transform={`translate(${props.bamboo.x} ${props.bamboo.y}) scale(${props.bamboo.scale})`}>
        <Bamboo x={-26} y={0} height={300} />
        <Bamboo x={0} y={0} height={380} fill={PALETTE.turquoise} />
        <Bamboo x={26} y={0} height={250} />
        <path d="M -48,0 Q 0,-14 48,0" fill="none" stroke={PALETTE.golden} strokeWidth={10} strokeLinecap="round" />
      </g>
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
      <CarvedBarkTree x={props.barkTree.x} y={props.barkTree.y} scale={props.barkTree.scale} />
      <VineLab x={props.vineLab.x} y={props.vineLab.y} scale={props.vineLab.scale} />
    </svg>
  );
}
