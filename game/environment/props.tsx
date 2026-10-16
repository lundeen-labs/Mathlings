/**
 * The jungle's set pieces, drawn in the characters' style (one ink outline, flat palette fills,
 * a glossy highlight): butterflies, sparkles, banana plants, lily pads, bamboo, rocks, and the two
 * animal props the spec names for the map, Newton's carved bark numbers and Beaker's vine lab.
 * Every moving part only carries a class from `frames.ts`; its resting look is the drawing itself.
 */

import type { CSSProperties } from "react";
import { PALETTE } from "../palette";
import { bananaLeafPath, fernFrond, leafPath, leafVeins, sparklePath } from "./shapes";

export const INK = PALETTE.ink;
const WHITE = "#FFFFFF";
export const outline = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const thinLine = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** One butterfly (Journey's little cousins): wings flap through the spec's 8-frame cycle. */
export function Butterfly({
  x,
  y,
  scale = 1,
  wing,
  spot,
  flightDelay = 0,
  flapDelay = 0,
}: {
  x: number;
  y: number;
  scale?: number;
  wing: string;
  spot: string;
  flightDelay?: number;
  flapDelay?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="jg-flight" style={delay(flightDelay)}>
        <g className="jg-wing jg-wing-l" style={delay(flapDelay)}>
          <path d="M 0,-2 C -16,-26 -40,-22 -36,-4 C -34,6 -14,6 0,0 Z" fill={wing} {...thinLine} />
          <path d="M 0,1 C -12,6 -28,16 -22,26 C -16,32 -4,20 0,4 Z" fill={wing} {...thinLine} />
          <circle cx={-22} cy={-10} r={5} fill={spot} />
        </g>
        <g className="jg-wing jg-wing-r" style={delay(flapDelay)}>
          <path d="M 0,-2 C 16,-26 40,-22 36,-4 C 34,6 14,6 0,0 Z" fill={wing} {...thinLine} />
          <path d="M 0,1 C 12,6 28,16 22,26 C 16,32 4,20 0,4 Z" fill={wing} {...thinLine} />
          <circle cx={22} cy={-10} r={5} fill={spot} />
        </g>
        <ellipse cx={0} cy={4} rx={3.6} ry={13} fill={INK} />
        <path d="M -1,-8 Q -6,-18 -9,-20 M 1,-8 Q 6,-18 9,-20" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      </g>
    </g>
  );
}

/** A twinkling four-point sparkle. */
export function Sparkle({ x, y, r, fill = WHITE, twinkleDelay = 0 }: { x: number; y: number; r: number; fill?: string; twinkleDelay?: number }) {
  return <path className="jg-twinkle" style={delay(twinkleDelay)} d={sparklePath(x, y, r)} fill={fill} />;
}

/** A leaf hanging from (x, y), rotated `deg` from straight down. */
export function HangingLeaf({ x, y, len, w, deg, fill, veins = true, outlined = false }: {
  x: number; y: number; len: number; w: number; deg: number; fill: string; veins?: boolean; outlined?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${deg})`}>
      <path d={leafPath(len, w)} fill={fill} {...(outlined ? outline : {})} />
      {veins && <path d={leafVeins(len, w)} fill="none" stroke={PALETTE.mint} strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />}
    </g>
  );
}

/** A fern growing up from (x, y). */
export function Fern({ x, y, len, bend, fill, deg = 0 }: { x: number; y: number; len: number; bend: number; fill: string; deg?: number }) {
  const frond = fernFrond(len, bend);
  return (
    <g transform={`translate(${x} ${y}) rotate(${deg})`}>
      <path d={frond.stem} fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <path d={frond.stem} fill="none" stroke={fill} strokeWidth={3.5} strokeLinecap="round" />
      {frond.leaflets.map((d) => (
        <path key={d} d={d} fill={fill} {...thinLine} />
      ))}
    </g>
  );
}

/** A hibiscus-style flower: five round petals and a lemon heart. */
export function Flower({ x, y, r, petal, heart = PALETTE.lemon }: { x: number; y: number; r: number; petal: string; heart?: string }) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <g transform={`translate(${x} ${y})`}>
      {petals.map((a) => (
        <ellipse key={a} cx={0} cy={-r * 0.62} rx={r * 0.5} ry={r * 0.62} fill={petal} {...thinLine} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.3} fill={heart} {...thinLine} />
      <circle cx={-r * 0.08} cy={-r * 0.1} r={r * 0.09} fill={WHITE} opacity={0.8} />
    </g>
  );
}

/** A banana plant standing on (x, y): a pseudo-stem, a crown of torn leaves and a bunch of bananas. */
export function BananaPlant({ x, y, scale = 1, flip = false }: { x: number; y: number; scale?: number; flip?: boolean }) {
  const leaves = [
    { deg: 150, len: 230, fill: PALETTE.canopy },
    { deg: -150, len: 240, fill: PALETTE.teal },
    { deg: 120, len: 210, fill: PALETTE.turquoise },
    { deg: -118, len: 200, fill: PALETTE.canopy },
    { deg: 178, len: 190, fill: PALETTE.teal },
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <path d="M -16,0 C -14,-120 -10,-220 -6,-300 L 10,-300 C 12,-220 16,-120 18,0 Z" fill={PALETTE.mint} {...outline} />
      <path d="M -4,-20 C -3,-120 -1,-220 0,-290" fill="none" stroke={PALETTE.teal} strokeWidth={4} opacity={0.5} />
      {leaves.map((l, i) => (
        <g key={l.deg} transform={`translate(2 -300) rotate(${l.deg})`}>
          <g className="jg-sway jg-sway-top" style={delay(i * 700)}>
            <path d={bananaLeafPath(l.len, 74)} fill={l.fill} {...outline} />
            <path d={`M 0,6 L 0,${l.len - 14}`} fill="none" stroke={PALETTE.mint} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
          </g>
        </g>
      ))}
      <g transform="translate(4 -268)">
        <path d="M 0,0 Q 18,26 14,64" fill="none" stroke={PALETTE.canopy} strokeWidth={6} strokeLinecap="round" />
        {[0, 1, 2].map((row) =>
          [-1, 0, 1].map((col) => (
            <path
              key={`${row}${col}`}
              d={`M ${col * 12},${14 + row * 16} q -18,6 -20,22 q 12,-4 22,-14 z`}
              fill={PALETTE.lemon}
              {...thinLine}
            />
          )),
        )}
        <path d="M 14,64 q -10,4 -8,22 q 10,0 16,-12 q -2,-10 -8,-10 z" fill={PALETTE.purple} {...thinLine} />
      </g>
    </g>
  );
}

/** A lily pad with its notch, floating at (x, y). */
export function LilyPad({ x, y, rx, fill, flower }: { x: number; y: number; rx: number; fill: string; flower?: string }) {
  const ry = rx * 0.34;
  const a = (deg: number) => ({ x: Math.round(rx * Math.cos((deg * Math.PI) / 180) * 10) / 10, y: Math.round(ry * Math.sin((deg * Math.PI) / 180) * 10) / 10 });
  const p1 = a(-18);
  const p2 = a(18);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M 0,0 L ${p1.x},${p1.y} A ${rx} ${ry} 0 1 0 ${p2.x},${p2.y} Z`} fill={fill} {...thinLine} />
      <path d={`M ${-rx * 0.5},0 L ${rx * 0.5},0 M 0,${-ry * 0.6} L ${-rx * 0.3},${ry * 0.5}`} stroke={PALETTE.mint} strokeWidth={2} opacity={0.7} />
      {flower && (
        <g transform={`translate(${-rx * 0.25} ${-ry * 0.3})`}>
          {[-50, -20, 20, 50, 0].map((a) => (
            <ellipse key={a} cx={0} cy={-12} rx={6} ry={13} fill={flower} {...thinLine} transform={`rotate(${a})`} />
          ))}
          <circle cy={-4} r={4} fill={PALETTE.lemon} />
        </g>
      )}
    </g>
  );
}

/** A bamboo stalk from (x, y) up `height`, with node rings and a couple of leaves. */
export function Bamboo({ x, y, height, fill = PALETTE.mint }: { x: number; y: number; height: number; fill?: string }) {
  const seg = 64;
  const nodes = Math.floor(height / seg);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-11} y={-height} width={22} height={height} rx={8} fill={fill} {...outline} />
      <rect x={-5} y={-height + 8} width={5} height={height - 16} rx={2.5} fill={WHITE} opacity={0.45} />
      {Array.from({ length: nodes }, (_, i) => (
        <path key={i} d={`M -12,${-seg * (i + 1)} L 12,${-seg * (i + 1)}`} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
      ))}
      {Array.from({ length: Math.max(0, nodes - 1) }, (_, i) =>
        i % 2 === 0 ? (
          <g key={`l${i}`} transform={`translate(${i % 4 === 0 ? 10 : -10} ${-seg * (i + 1)}) rotate(${i % 4 === 0 ? -120 : 120})`}>
            <path className="jg-sway jg-sway-top" style={delay(i * 500)} d={leafPath(54, 18)} fill={PALETTE.teal} {...thinLine} />
          </g>
        ) : null,
      )}
    </g>
  );
}

/** A rounded jungle rock. */
export function Rock({ x, y, w, h, fill = PALETTE.lavender }: { x: number; y: number; w: number; h: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M ${-w / 2},0 C ${-w / 2},${-h * 0.9} ${-w * 0.2},${-h} 0,${-h} C ${w * 0.3},${-h} ${w / 2},${-h * 0.7} ${w / 2},0 Z`} fill={fill} {...outline} />
      <path d={`M ${-w * 0.28},${-h * 0.62} Q ${-w * 0.1},${-h * 0.85} ${w * 0.12},${-h * 0.82}`} fill="none" stroke={WHITE} strokeWidth={4} strokeLinecap="round" opacity={0.6} />
    </g>
  );
}

/**
 * Newton's math station prop: an ancient tree trunk where the numbers 1, 2 and 3 appear carved in
 * the bark, one after another (the spec's 5-frame "Carved Bark Numbers Appearing").
 */
export function CarvedBarkTree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-prop="carved-bark-numbers">
      <path d="M -46,0 C -40,-40 -36,-150 -40,-240 L 40,-240 C 36,-150 40,-40 52,0 Q 0,10 -46,0 Z" fill={PALETTE.bark} {...outline} />
      <path d="M -60,2 Q -40,-12 -30,-30 M 62,2 Q 44,-12 34,-30" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d="M -24,-30 Q -20,-120 -26,-220 M 22,-20 Q 26,-110 20,-200" fill="none" stroke={INK} strokeWidth={2.5} opacity={0.3} strokeLinecap="round" />
      <ellipse cx={0} cy={-150} rx={30} ry={78} fill={PALETTE.peach} opacity={0.55} />
      {["1", "2", "3"].map((n, i) => (
        <text
          key={n}
          className={`jg-bark-${i + 1}`}
          x={0}
          y={-188 + i * 46}
          textAnchor="middle"
          fontSize={40}
          fontWeight={900}
          fill={PALETTE.bark}
          stroke={INK}
          strokeWidth={1.5}
          fontFamily="Atkinson Hyperlegible, system-ui, sans-serif"
        >
          {n}
        </text>
      ))}
      <path d="M -40,-240 C -70,-250 -90,-280 -80,-300 M 40,-240 C 70,-250 96,-270 92,-296" fill="none" stroke={PALETTE.bark} strokeWidth={14} strokeLinecap="round" />
      {[-110, -60, 0, 60, 110].map((dx, i) => (
        <circle key={dx} cx={dx * 0.9} cy={-300 - (i % 2) * 26} r={46 - (i % 2) * 6} fill={i % 2 ? PALETTE.teal : PALETTE.canopy} {...outline} />
      ))}
      <path d="M -36,-60 q 10,-14 20,0 q -10,10 -20,0 z M 18,-110 q 10,-14 20,0 q -10,10 -20,0 z" fill={PALETTE.mint} {...thinLine} />
    </g>
  );
}

/**
 * Beaker's vine laboratory: vines hanging from a branch, glass beakers and test tubes tied on,
 * a magnifying glass, and liquid that bubbles in the spec's 4-frame cycle. The lab sets itself up
 * in 4 frames the first time it is shown.
 */
export function VineLab({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const beakers = [
    { x: -70, drop: 120, liquid: PALETTE.aqua, w: 30 },
    { x: 0, drop: 170, liquid: PALETTE.coral, w: 36 },
    { x: 70, drop: 110, liquid: PALETTE.purple, w: 28 },
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-prop="vine-lab">
      <path d="M -120,0 Q 0,22 120,-4" fill="none" stroke={PALETTE.bark} strokeWidth={16} strokeLinecap="round" />
      <path d="M -120,0 Q 0,22 120,-4" fill="none" stroke={INK} strokeWidth={2} opacity={0.4} />
      {beakers.map((b, i) => (
        <g key={b.x}>
          <g className="jg-sway jg-sway-top" style={delay(i * 900)}>
            <path d={`M ${b.x},10 Q ${b.x + 8},${b.drop * 0.5} ${b.x},${b.drop}`} fill="none" stroke={PALETTE.canopy} strokeWidth={5} strokeLinecap="round" />
            <g className="jg-lab-1">
              <path
                d={`M ${b.x - b.w / 2 + 4},${b.drop} L ${b.x + b.w / 2 - 4},${b.drop} L ${b.x + b.w / 2 - 4},${b.drop + 14} L ${b.x + b.w / 2 + 6},${b.drop + 48} Q ${b.x},${b.drop + 58} ${b.x - b.w / 2 - 6},${b.drop + 48} L ${b.x - b.w / 2 + 4},${b.drop + 14} Z`}
                fill={WHITE}
                fillOpacity={0.75}
                {...thinLine}
              />
              <path
                d={`M ${b.x - b.w / 2 + 1},${b.drop + 28} L ${b.x + b.w / 2 - 1},${b.drop + 28} L ${b.x + b.w / 2 + 4},${b.drop + 46} Q ${b.x},${b.drop + 55} ${b.x - b.w / 2 - 4},${b.drop + 46} Z`}
                fill={b.liquid}
              />
              {[-6, 3, 9].map((dx, j) => (
                <circle key={dx} className="jg-bubble" style={delay(i * 300 + j * 500)} cx={b.x + dx} cy={b.drop + 22 - j * 6} r={3.4 - j * 0.6} fill={WHITE} stroke={INK} strokeWidth={1} />
              ))}
            </g>
          </g>
        </g>
      ))}
      <g className="jg-lab-2">
        <path d="M -40,6 L -40,70" stroke={PALETTE.canopy} strokeWidth={4} />
        <rect x={-48} y={70} width={16} height={48} rx={8} fill={WHITE} fillOpacity={0.75} {...thinLine} />
        <rect x={-46} y={96} width={12} height={20} rx={6} fill={PALETTE.golden} />
        <path d="M 40,4 L 40,60" stroke={PALETTE.canopy} strokeWidth={4} />
        <circle cx={40} cy={78} r={16} fill={PALETTE.sky} fillOpacity={0.5} stroke={INK} strokeWidth={4} />
        <path d="M 51,90 L 64,106" stroke={PALETTE.bark} strokeWidth={8} strokeLinecap="round" />
        <path d="M 33,72 q 4,-6 10,-6" stroke={WHITE} strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}
