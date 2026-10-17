/**
 * The drawn part of the journey map: the dirt trail through the four stations, and the props from
 * Tyler's spec that stand along it as illustrated frame sequences: Newton's tree with the carved bark
 * numbers appearing (5 frames) at the start, and Beaker's vine laboratory setting up (4 frames) over
 * Banana Grove. The jungle itself is the illustrated backdrop behind the map. Decorative only; the
 * stations themselves are buttons laid over it.
 */

import { usePoseOnly } from "../game/characters/motionGate";
import { JUNGLE_SEQUENCES } from "../game/environment";
import { useLoopSrc, useSequenceFrame } from "../game/environment/SpriteLoop";
import { PALETTE } from "../game/palette";
import type { JourneyLayout, Trail } from "./journey";

const INK = PALETTE.ink;

/** One of the spec's one-shot prop sequences as an SVG image, resting on its finished frame. */
function PropFrames({ name, x, y, width, still }: { name: "barknumbers" | "vinelab"; x: number; y: number; width: number; still: boolean }) {
  const seq = JUNGLE_SEQUENCES[name];
  const n = useSequenceFrame(seq.frames, seq.ms, seq.loop, still, seq.frames);
  const src = useLoopSrc(name, seq.frames, n, still);
  if (!src) return null;
  return <image href={src} x={x} y={y} width={width} height={width} data-testid={`journey-${name}`} data-frame={n} />;
}

export function JourneyScene({ layout, trail, reducedMotion, calm }: { layout: JourneyLayout; trail: Trail; reducedMotion?: boolean; calm?: boolean }) {
  const { props } = layout;
  const still = usePoseOnly(reducedMotion, calm);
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
      <PropFrames name="barknumbers" x={props.barkTree.x - 40} y={props.barkTree.y - 330 * props.barkTree.scale} width={420 * props.barkTree.scale} still={still} />
      <PropFrames name="vinelab" x={props.vineLab.x - 30} y={props.vineLab.y} width={360 * props.vineLab.scale} still={still} />
    </svg>
  );
}
