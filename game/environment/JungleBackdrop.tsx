/**
 * `<JungleBackdrop>`: the jungle from Tyler's spec ("Core Jungle Environment") as a layered vector
 * scene behind every screen. Back to front: the filtered light of the sky, far tree crowns,
 * sunbeams through the canopy (4-phase intensity), mossy trunks and hanging vines, the region's
 * own set pieces, the canopy of leaves overhead (6-frame sway), the near plants and flowers,
 * floating motes with soft glows, and butterflies (8-frame wing flap).
 *
 * Each layer slides with its depth when the camera moves (parallax). Reduced motion or calm mode
 * holds everything still in its resting pose; calm mode also leaves out the butterflies and motes
 * and shows Zen the Sloth hanging from the canopy.
 *
 * Purely decorative (`aria-hidden`): nothing a child needs is carried by the backdrop.
 */

import { type CSSProperties, type ReactNode, useMemo, useRef } from "react";
import { Character } from "../characters";
import { usePoseOnly } from "../characters/motionGate";
import { PALETTE } from "../palette";
import { environmentCss } from "./frames";
import { useParallaxCamera } from "./parallax";
import { BananaPlant, Bamboo, Butterfly, Fern, Flower, HangingLeaf, INK, LilyPad, outline, Rock } from "./props";
import { seeded } from "./shapes";

/** The scenes: the journey map's open jungle, and one per map station. */
export type JungleVariant = "journey" | "grove" | "pond" | "cliffs" | "river";

/** The backdrop each map region plays in (region ids are the stable catalog ids). */
export const REGION_VARIANT: Record<string, JungleVariant> = {
  number_meadow: "grove",
  fact_forest: "pond",
  place_valley: "cliffs",
  balance_bay: "river",
};

export interface JungleBackdropProps {
  variant?: JungleVariant;
  /** Calm mode: fewer things on screen, everything still, and Zen the Sloth hangs from the canopy. */
  calm?: boolean;
  reducedMotion?: boolean;
  /** Where the camera looks, each coordinate in [0, 1] across the screen. Without it, the pointer leads. */
  focus?: { x: number; y: number } | null;
  /** `fixed` fills the window behind the page; `fill` fills the nearest positioned parent. */
  mode?: "fixed" | "fill";
}

export const W = 1600;
export const H = 1000;

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** The light glow behind the canopy, tinted per scene. */
const GLOW: Record<JungleVariant, string> = {
  journey: PALETTE.lemon,
  grove: PALETTE.golden,
  pond: PALETTE.aqua,
  cliffs: PALETTE.lavender,
  river: PALETTE.sky,
};

const LAYER_BOX: CSSProperties = { position: "absolute", inset: 0 };
const LAYER_SVG: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

/**
 * One depth of the jungle, drawn as its own `<svg>` in its own compositor layer. Moving the camera
 * only slides these boxes (no repaint), and a leaf swaying in one layer repaints that layer alone
 * instead of the whole jungle. The SVG overflows its box so a slid layer never shows a bare edge.
 */
function Layer({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <div className="jg-layer" style={LAYER_BOX} data-depth={depth}>
      <svg style={LAYER_SVG} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true">
        {children}
      </svg>
    </div>
  );
}

function FarForest() {
  const crowns = useMemo(() => {
    const rand = seeded(7);
    const out: { x: number; y: number; r: number }[] = [];
    for (let x = -60; x < W + 80; x += 78) out.push({ x: x + rand() * 30, y: 640 + rand() * 90, r: 70 + rand() * 60 });
    return out;
  }, []);
  return (
    <g>
      {crowns.map((c, i) => (
        <rect key={`t${c.x}`} x={c.x - 9} y={c.y} width={18} height={H - c.y} fill={PALETTE.teal} opacity={0.14 + (i % 3) * 0.03} />
      ))}
      {crowns.map((c) => (
        <circle key={`c${c.x}`} cx={c.x} cy={c.y} r={c.r} fill={PALETTE.mint} opacity={0.62} />
      ))}
      {crowns.map((c) => (
        <circle key={`d${c.x}`} cx={c.x + 24} cy={c.y + 70} r={c.r * 0.9} fill={PALETTE.turquoise} opacity={0.2} />
      ))}
    </g>
  );
}

function Sunbeams() {
  const beams = [
    { x: 640, w: 60, run: 330 },
    { x: 760, w: 90, run: 380 },
    { x: 905, w: 54, run: 300 },
    { x: 1010, w: 80, run: 420 },
    { x: 1160, w: 44, run: 360 },
  ];
  return (
    <g>
      {beams.map((b, i) => (
        <path
          key={b.x}
          className="jg-beam"
          style={delay(i * -1700)}
          d={`M ${b.x},-20 L ${b.x + b.w},-20 L ${b.x + b.w - b.run},${H} L ${b.x - b.run - b.w * 1.6},${H} Z`}
          fill="url(#jg-beam)"
          opacity={0.42}
        />
      ))}
    </g>
  );
}

/** Moss clumps on a trunk: a side (-1 left edge, 1 right edge, as a share of the half width), a height and a size. */
const MOSS = [
  { dx: -1, y: 400, r: 22, fill: PALETTE.mint },
  { dx: -0.75, y: 428, r: 16, fill: PALETTE.turquoise },
  { dx: -1.05, y: 446, r: 15, fill: PALETTE.mint },
  { dx: 1, y: 640, r: 24, fill: PALETTE.turquoise },
  { dx: 0.72, y: 668, r: 15, fill: PALETTE.mint },
  { dx: -0.9, y: 860, r: 26, fill: PALETTE.mint },
  { dx: -0.5, y: 884, r: 18, fill: PALETTE.turquoise },
  { dx: 0.95, y: 230, r: 17, fill: PALETTE.mint },
];

function Trunk({ x, w, tone = 1, flip = false }: { x: number; w: number; tone?: number; flip?: boolean }) {
  const h = w / 2;
  const s = flip ? -1 : 1;
  const clip = `jg-trunk-${Math.round(x)}`;
  const d = `M ${-h},-20 C ${-h + 14},300 ${-h - 12},700 ${-h + 6},${H - 40} Q ${-h - 30},${H + 6} ${-h - 50},${H + 20} L ${h + 50},${H + 20} Q ${h + 26},${H + 6} ${h + 4},${H - 40} C ${h - 10},700 ${h + 12},300 ${h},-20 Z`;
  return (
    <g transform={`translate(${x} 0) scale(${s} 1)`} opacity={tone}>
      <clipPath id={clip}>
        <path d={d} />
      </clipPath>
      <path
        d={`M ${-h},-20 C ${-h + 14},300 ${-h - 12},700 ${-h + 6},${H - 40} Q ${-h - 30},${H + 6} ${-h - 50},${H + 20} L ${h + 50},${H + 20} Q ${h + 26},${H + 6} ${h + 4},${H - 40} C ${h - 10},700 ${h + 12},300 ${h},-20 Z`}
        fill={PALETTE.bark}
        {...outline}
      />
      <path d={`M ${-h * 0.4},40 C ${-h * 0.3},300 ${-h * 0.55},620 ${-h * 0.35},900`} fill="none" stroke={INK} strokeWidth={3} opacity={0.22} strokeLinecap="round" />
      <path d={`M ${h * 0.35},120 C ${h * 0.45},380 ${h * 0.2},700 ${h * 0.4},960`} fill="none" stroke={INK} strokeWidth={3} opacity={0.18} strokeLinecap="round" />
      <path d={`M ${-h * 0.62},90 C ${-h * 0.58},260 ${-h * 0.7},420 ${-h * 0.6},560`} fill="none" stroke={PALETTE.peach} strokeWidth={5} opacity={0.35} strokeLinecap="round" />
      <g clipPath={`url(#${clip})`}>
        {MOSS.map((m) => (
          <circle key={`${m.y}${m.dx}`} cx={m.dx * h} cy={m.y} r={m.r} fill={m.fill} stroke={INK} strokeWidth={2.5} />
        ))}
      </g>
    </g>
  );
}

function Vine({ x, len, swayDelay }: { x: number; len: number; swayDelay: number }) {
  const leaves = Math.floor(len / 58);
  return (
    <g transform={`translate(${x} -10)`}>
      <g className="jg-sway jg-sway-top" style={delay(swayDelay)}>
        <path d={`M 0,0 C 18,${len * 0.3} -16,${len * 0.66} 4,${len}`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <path d={`M 0,0 C 18,${len * 0.3} -16,${len * 0.66} 4,${len}`} fill="none" stroke={PALETTE.canopy} strokeWidth={4.5} strokeLinecap="round" />
        {Array.from({ length: leaves }, (_, i) => {
          const t = (i + 1) / (leaves + 1);
          const side = i % 2 === 0 ? 1 : -1;
          const vx = 18 * 3 * t * (1 - t) * (1 - t) - 16 * 3 * t * t * (1 - t) + 4 * t * t * t;
          return (
            <HangingLeaf
              key={t}
              x={vx}
              y={len * t}
              len={34}
              w={18}
              deg={side * -55}
              fill={i % 3 === 0 ? PALETTE.teal : PALETTE.canopy}
              veins={false}
              outlined
            />
          );
        })}
      </g>
    </g>
  );
}

function Canopy() {
  const leaves = useMemo(() => {
    const rand = seeded(23);
    const fills = [PALETTE.canopy, PALETTE.teal, PALETTE.canopy, PALETTE.turquoise];
    const out: { x: number; len: number; w: number; deg: number; fill: string }[] = [];
    for (let x = -80; x < W + 100; x += 92) {
      const edge = Math.min(x + 80, W + 80 - x) / (W / 2);
      out.push({
        x: x + rand() * 40,
        len: 150 + (1 - edge) * 130 + rand() * 50,
        w: 70 + rand() * 30,
        deg: (rand() - 0.5) * 110,
        fill: fills[Math.floor(rand() * fills.length)],
      });
    }
    return out;
  }, []);
  return (
    <g>
      <path d={`M -40,-40 L ${W + 40},-40 L ${W + 40},70 Q ${W * 0.75},120 ${W / 2},60 Q ${W * 0.25},120 -40,70 Z`} fill={PALETTE.canopy} {...outline} />
      {leaves.map((l, i) => (
        <g key={l.x} transform={`translate(${l.x} ${40 + (i % 2) * 18})`}>
          <g className="jg-sway jg-sway-top" style={delay((i % 6) * -1000)}>
            <HangingLeaf x={0} y={0} len={l.len} w={l.w} deg={l.deg} fill={l.fill} outlined />
          </g>
        </g>
      ))}
    </g>
  );
}

function NearPlants({ calm }: { calm: boolean }) {
  return (
    <g>
      <path d={`M -40,${H - 70} Q ${W * 0.25},${H - 120} ${W / 2},${H - 80} Q ${W * 0.75},${H - 40} ${W + 40},${H - 90} L ${W + 40},${H + 40} L -40,${H + 40} Z`} fill={PALETTE.mint} {...outline} />
      <path d={`M -40,${H - 30} Q ${W * 0.3},${H - 60} ${W * 0.6},${H - 30} Q ${W * 0.85},${H - 10} ${W + 40},${H - 40} L ${W + 40},${H + 40} L -40,${H + 40} Z`} fill={PALETTE.turquoise} opacity={0.45} />
      {/* bottom left */}
      <g className="jg-sway jg-sway-base" style={delay(-800)}>
        <Fern x={60} y={H + 10} len={300} bend={140} fill={PALETTE.canopy} />
        <Fern x={130} y={H + 10} len={240} bend={-90} fill={PALETTE.teal} />
      </g>
      <g transform={`translate(230 ${H + 10}) rotate(180)`}>
        <g className="jg-sway jg-sway-top" style={delay(-2200)}>
          <HangingLeaf x={0} y={0} len={230} w={110} deg={24} fill={PALETTE.canopy} outlined />
          <HangingLeaf x={10} y={0} len={180} w={90} deg={-30} fill={PALETTE.turquoise} outlined />
        </g>
      </g>
      {!calm && <Flower x={300} y={H - 70} r={26} petal={PALETTE.coral} />}
      {!calm && <Flower x={180} y={H - 150} r={20} petal={PALETTE.purple} />}
      {/* bottom right */}
      <g className="jg-sway jg-sway-base" style={delay(-3100)}>
        <Fern x={W - 60} y={H + 10} len={310} bend={-150} fill={PALETTE.canopy} />
        <Fern x={W - 150} y={H + 10} len={230} bend={100} fill={PALETTE.teal} />
      </g>
      <g transform={`translate(${W - 250} ${H + 10}) rotate(180)`}>
        <g className="jg-sway jg-sway-top" style={delay(-4300)}>
          <HangingLeaf x={0} y={0} len={220} w={104} deg={-22} fill={PALETTE.teal} outlined />
          <HangingLeaf x={-12} y={0} len={170} w={84} deg={32} fill={PALETTE.canopy} outlined />
        </g>
      </g>
      {!calm && <Flower x={W - 320} y={H - 64} r={24} petal={PALETTE.lightRed} />}
      {!calm && <Flower x={W - 190} y={H - 160} r={19} petal={PALETTE.orange} />}
    </g>
  );
}

function SceneProps({ variant }: { variant: JungleVariant }) {
  switch (variant) {
    case "grove":
      return (
        <g>
          <BananaPlant x={330} y={H - 70} scale={1.05} />
          <BananaPlant x={W - 340} y={H - 60} scale={0.95} flip />
          <BananaPlant x={W - 520} y={H - 90} scale={0.62} />
        </g>
      );
    case "pond":
      return (
        <g>
          <path d={`M -40,${H - 210} Q ${W / 2},${H - 260} ${W + 40},${H - 200} L ${W + 40},${H + 40} L -40,${H + 40} Z`} fill={PALETTE.sky} {...outline} />
          <path d={`M -40,${H - 170} Q ${W / 2},${H - 215} ${W + 40},${H - 160}`} fill="none" stroke={PALETTE.aqua} strokeWidth={10} opacity={0.7} />
          {[260, 760, 1240].map((x, i) => (
            <ellipse key={x} className="jg-ripple" style={delay(i * -1100)} cx={x} cy={H - 120} rx={90} ry={22} fill="none" stroke="#FFFFFF" strokeWidth={4} />
          ))}
          <LilyPad x={380} y={H - 150} rx={80} fill={PALETTE.teal} flower={PALETTE.coral} />
          <LilyPad x={640} y={H - 110} rx={64} fill={PALETTE.canopy} />
          <LilyPad x={1040} y={H - 140} rx={74} fill={PALETTE.turquoise} flower={PALETTE.lavender} />
          <LilyPad x={1300} y={H - 96} rx={58} fill={PALETTE.teal} />
        </g>
      );
    case "cliffs":
      return (
        <g>
          <path d={`M -40,${H} L -40,380 L 60,320 L 150,400 L 230,360 L 300,520 L 340,${H} Z`} fill={PALETTE.lavender} {...outline} />
          <path d={`M -40,${H} L -40,560 L 90,500 L 200,600 L 260,${H} Z`} fill={PALETTE.purple} {...outline} />
          <path d={`M ${W + 40},${H} L ${W + 40},360 L ${W - 70},300 L ${W - 170},390 L ${W - 260},350 L ${W - 330},520 L ${W - 360},${H} Z`} fill={PALETTE.lavender} {...outline} />
          <path d={`M ${W + 40},${H} L ${W + 40},540 L ${W - 110},500 L ${W - 220},620 L ${W - 270},${H} Z`} fill={PALETTE.purple} {...outline} />
          <path d={"M 60,340 L 100,420 M 1530,330 L 1500,410"} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.6} />
          <Bamboo x={400} y={H - 60} height={460} />
          <Bamboo x={440} y={H - 70} height={360} fill={PALETTE.turquoise} />
          <Bamboo x={W - 420} y={H - 60} height={420} />
          <Bamboo x={W - 460} y={H - 50} height={330} fill={PALETTE.turquoise} />
        </g>
      );
    case "river":
      return (
        <g>
          <path d={`M -40,${H - 230} Q ${W * 0.3},${H - 270} ${W * 0.55},${H - 225} Q ${W * 0.8},${H - 185} ${W + 40},${H - 235} L ${W + 40},${H + 40} L -40,${H + 40} Z`} fill={PALETTE.sky} {...outline} />
          <g className="jg-flow">
            {Array.from({ length: 16 }, (_, i) => (
              <path
                key={i}
                d={`M ${i * 120},${H - 160 + (i % 3) * 30} q 30,-12 60,0 q 30,12 60,0`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={5}
                strokeLinecap="round"
                opacity={0.75}
              />
            ))}
          </g>
          <Rock x={240} y={H - 120} w={120} h={60} />
          <Rock x={300} y={H - 100} w={70} h={36} fill={PALETTE.peach} />
          <Rock x={W - 300} y={H - 130} w={130} h={66} />
          <Rock x={W - 210} y={H - 106} w={60} h={30} fill={PALETTE.peach} />
          <g transform={`translate(${W / 2} ${H - 150}) rotate(-4)`}>
            <rect x={-170} y={-18} width={340} height={36} rx={18} fill={PALETTE.bark} {...outline} />
            <ellipse cx={170} cy={0} rx={12} ry={18} fill={PALETTE.peach} {...outline} />
            <path d="M -140,-6 L 120,-8" stroke={INK} strokeWidth={2.5} opacity={0.3} />
          </g>
        </g>
      );
    default:
      return null;
  }
}

function Motes() {
  const motes = useMemo(() => {
    const rand = seeded(41);
    return Array.from({ length: 22 }, (_, i) => ({
      x: 260 + rand() * (W - 520),
      y: 220 + rand() * 560,
      r: 2.6 + rand() * 3.4,
      fill: i % 3 === 0 ? "#FFFFFF" : PALETTE.lemon,
      delay: Math.round(-rand() * 9000),
    }));
  }, []);
  return (
    <g>
      {motes.map((m) => (
        <g key={`${m.x}${m.y}`} className="jg-mote" style={delay(m.delay)}>
          <circle cx={m.x} cy={m.y} r={m.r * 3.2} fill="url(#jg-mote-glow)" />
          <circle cx={m.x} cy={m.y} r={m.r} fill={m.fill} opacity={0.85} />
        </g>
      ))}
    </g>
  );
}

export function JungleBackdrop({ variant = "journey", calm = false, reducedMotion = false, focus = null, mode = "fixed" }: JungleBackdropProps) {
  const still = usePoseOnly(reducedMotion, calm);
  const ref = useRef<HTMLDivElement | null>(null);
  useParallaxCamera(ref, still, focus);
  const glow = GLOW[variant];

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-testid="jungle-backdrop"
      data-variant={variant}
      data-still={still ? "true" : "false"}
      data-calm={calm ? "true" : "false"}
      style={{
        position: mode === "fixed" ? "fixed" : "absolute",
        inset: 0,
        zIndex: 0,
        overflow: "hidden",
        pointerEvents: "none",
        background: PALETTE.mint,
      }}
    >
      <style>{environmentCss()}</style>
      <svg style={{ ...LAYER_BOX, ...LAYER_SVG }} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true">
        <defs>
          <linearGradient id="jg-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={PALETTE.lemon} stopOpacity={0.55} />
            <stop offset="0.45" stopColor={PALETTE.peach} stopOpacity={0.5} />
            <stop offset="1" stopColor={PALETTE.mint} stopOpacity={0.95} />
          </linearGradient>
          <radialGradient id="jg-glow" cx="0.55" cy="0.08" r="0.65">
            <stop offset="0" stopColor={glow} stopOpacity={0.85} />
            <stop offset="0.5" stopColor={glow} stopOpacity={0.25} />
            <stop offset="1" stopColor={glow} stopOpacity={0} />
          </radialGradient>
          <linearGradient id="jg-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={PALETTE.lemon} stopOpacity={0.95} />
            <stop offset="0.7" stopColor={PALETTE.lemon} stopOpacity={0.25} />
            <stop offset="1" stopColor={PALETTE.lemon} stopOpacity={0} />
          </linearGradient>
          <radialGradient id="jg-mote-glow">
            <stop offset="0" stopColor={PALETTE.lemon} stopOpacity={0.7} />
            <stop offset="1" stopColor={PALETTE.lemon} stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect x={0} y={0} width={W} height={H} fill="#FFFFFF" />
        <rect x={0} y={0} width={W} height={H} fill="url(#jg-sky)" />
        <rect x={0} y={0} width={W} height={H} fill="url(#jg-glow)" />
      </svg>
      <Layer depth={0.15}>
        <FarForest />
      </Layer>
      <Layer depth={0.25}>
        <Sunbeams />
      </Layer>
      <Layer depth={0.45}>
        <Trunk x={250} w={58} tone={0.55} />
        <Trunk x={W - 260} w={52} tone={0.55} flip />
        <Trunk x={70} w={96} />
        <Trunk x={W - 60} w={104} flip />
        <Vine x={190} len={430} swayDelay={-500} />
        <Vine x={360} len={300} swayDelay={-2600} />
        <Vine x={W - 200} len={470} swayDelay={-1400} />
        <Vine x={W - 380} len={280} swayDelay={-3900} />
      </Layer>
      <Layer depth={0.6}>
        <SceneProps variant={variant} />
      </Layer>
      {!calm && (
        <Layer depth={0.5}>
          <Motes />
        </Layer>
      )}
      {!calm && (
        <Layer depth={0.55}>
          <Butterfly x={470} y={330} scale={0.9} wing={PALETTE.coral} spot={PALETTE.lemon} />
          <Butterfly x={1120} y={250} scale={0.75} wing={PALETTE.purple} spot={PALETTE.aqua} flightDelay={-6000} flapDelay={-300} />
          <Butterfly x={1260} y={560} scale={0.6} wing={PALETTE.orange} spot={PALETTE.lavender} flightDelay={-11000} flapDelay={-150} />
        </Layer>
      )}
      <Layer depth={0.75}>
        <Canopy />
      </Layer>
      <Layer depth={1}>
        <NearPlants calm={calm} />
      </Layer>
      {calm && <div style={{ ...LAYER_BOX, background: "rgba(255, 255, 255, 0.22)" }} />}
      {calm && (
        <div data-testid="calm-zen" style={{ position: "absolute", top: 0, right: "7%" }}>
          <Character animal="zen" state="idle" size={132} calm />
        </div>
      )}
    </div>
  );
}
