/**
 * The scenery behind an activity's board, one per region, drawn from the spec's jungle environment
 * layers (canopy, mossy trunks, filtered sunbeams, swaying leaves): Banana Grove's banana palms,
 * Lily Pond's water and reeds, Tower Cliffs' bamboo-topped cliffs, Seesaw River's flowing water and
 * river stones.
 *
 * Built in three layers so nothing is squashed whatever the board's shape: a sky and ground that
 * stretch to fill the board, canopy leaves pinned to the top corners, and the region's landmarks
 * pinned to the bottom corners at a fixed size.
 *
 * Purely decorative (aria-hidden, behind the pieces, no pointer events). It stays pale where the
 * pieces and their ink captions sit, so text on the board keeps its contrast; the strong shapes
 * stay at the edges. Leaves sway only when motion is allowed.
 */

import type { CSSProperties, ReactNode } from "react";
import type { JungleRegionId } from "./guides";
import { PALETTE } from "./palette";

const LEAF_DARK = "#1F5E43";
const LEAF_MID = "#3E9A6F";

function Leaf({ x, y, r, sway, scale = 1 }: { x: number; y: number; r: number; sway: boolean; scale?: number }) {
  // A broad jungle leaf with a midrib, pinned at (x, y).
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${scale})`}>
      <g className={sway ? "leaf-sway" : undefined}>
        <path d="M 0 0 C 30 -26, 92 -22, 128 6 C 92 30, 34 34, 0 0 Z" fill={PALETTE.canopy} />
        <path d="M 0 0 C 30 -16, 80 -12, 118 6 C 82 18, 34 20, 0 0 Z" fill={LEAF_MID} />
        <path d="M 4 1 C 44 2, 84 4, 122 6" stroke={LEAF_DARK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        {[26, 52, 78].map((t) => (
          <path key={t} d={`M ${t} 3 l 14 -12 M ${t} 3 l 14 12`} stroke={LEAF_DARK} strokeWidth={1.6} opacity={0.6} />
        ))}
      </g>
    </g>
  );
}

/** A fixed-size svg pinned to a corner of the board. */
function Pinned({
  style,
  w,
  h,
  wide = false,
  children,
}: {
  style: CSSProperties;
  w: number;
  h: number;
  /** Only on boards wide enough that it stays clear of the pieces (hidden on a phone). */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      className={wide ? "hidden sm:block" : undefined}
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ position: "absolute", overflow: "visible", ...style }}
    >
      {children}
    </svg>
  );
}

function BananaPalm({ flip = false }: { flip?: boolean }) {
  return (
    <g transform={flip ? "translate(120 0) scale(-1 1)" : undefined}>
      <path d="M 40 210 C 44 160, 50 120, 46 80" stroke={PALETTE.bark} strokeWidth={13} fill="none" strokeLinecap="round" />
      <path d="M 40 210 C 44 160, 50 120, 46 80" stroke="#9A6B44" strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray="10 12" />
      <path d="M 46 80 C 70 60, 104 64, 118 84 C 96 76, 70 78, 46 80 Z" fill={LEAF_MID} stroke={LEAF_DARK} strokeWidth={2} />
      <path d="M 46 80 C 30 54, 6 52, -6 66 C 14 64, 32 70, 46 80 Z" fill={PALETTE.canopy} stroke={LEAF_DARK} strokeWidth={2} />
      <path d="M 46 80 C 56 48, 82 34, 98 40 C 78 48, 62 62, 46 80 Z" fill={PALETTE.canopy} stroke={LEAF_DARK} strokeWidth={2} />
      {/* a bunch of bananas under the crown */}
      <g fill={PALETTE.lemon} stroke={PALETTE.ink} strokeWidth={2}>
        <path d="M 50 92 c 12 6, 16 22, 8 34 c -6 -10, -10 -20, -8 -34 z" />
        <path d="M 58 90 c 12 6, 16 22, 8 34 c -6 -10, -10 -20, -8 -34 z" />
        <path d="M 42 94 c 10 8, 12 22, 4 32 c -5 -10, -8 -20, -4 -32 z" />
      </g>
    </g>
  );
}

function Reeds({ flip = false }: { flip?: boolean }) {
  return (
    <g transform={flip ? "translate(110 0) scale(-1 1)" : undefined}>
      <g stroke={PALETTE.canopy} strokeWidth={5} strokeLinecap="round" fill="none">
        <path d="M 22 200 C 24 160, 26 120, 22 80" />
        <path d="M 40 200 C 42 170, 46 130, 50 100" />
        <path d="M 60 200 C 58 170, 60 150, 66 130" />
      </g>
      <g fill={PALETTE.bark} stroke={PALETTE.ink} strokeWidth={1.6}>
        <rect x={17} y={70} width={11} height={30} rx={5.5} />
        <rect x={45} y={90} width={11} height={26} rx={5.5} />
      </g>
      <path d="M 66 130 C 80 118, 96 122, 104 132 C 92 130, 80 130, 66 130 Z" fill={LEAF_MID} stroke={LEAF_DARK} strokeWidth={1.6} />
    </g>
  );
}

function Cliff({ flip = false }: { flip?: boolean }) {
  return (
    <g transform={flip ? "translate(180 0) scale(-1 1)" : undefined}>
      <path d="M 0 220 L 0 96 C 20 84, 34 70, 60 74 C 86 78, 96 60, 120 64 C 140 68, 146 92, 150 120 L 168 220 Z" fill={PALETTE.lavender} stroke={PALETTE.purple} strokeWidth={3} strokeLinejoin="round" />
      <path d="M 18 130 L 60 120 M 40 170 L 100 160 M 90 110 L 128 104" stroke={PALETTE.purple} strokeWidth={2.5} strokeLinecap="round" opacity={0.6} />
      {/* bamboo growing on the cliff top */}
      <g stroke={PALETTE.ink} strokeWidth={1.6}>
        <rect x={44} y={10} width={10} height={66} rx={5} fill={PALETTE.mint} />
        <rect x={62} y={26} width={10} height={50} rx={5} fill={PALETTE.mint} />
        <rect x={98} y={18} width={10} height={48} rx={5} fill={PALETTE.mint} />
      </g>
      <g stroke={PALETTE.teal} strokeWidth={2.4}>
        <path d="M 44 30 h 10 M 44 50 h 10 M 62 44 h 10 M 62 60 h 10 M 98 36 h 10 M 98 52 h 10" />
      </g>
      <path d="M 54 12 q 16 -8 22 2 q -12 4 -22 -2 z" fill={PALETTE.canopy} />
    </g>
  );
}

function RiverStones({ flip = false }: { flip?: boolean }) {
  return (
    <g transform={flip ? "translate(150 0) scale(-1 1)" : undefined}>
      <g stroke={PALETTE.ink} strokeWidth={2.4}>
        <ellipse cx={46} cy={178} rx={36} ry={18} fill="#B7C0CB" />
        <ellipse cx={100} cy={188} rx={24} ry={12} fill="#C9D0D8" />
      </g>
      <ellipse cx={34} cy={170} rx={10} ry={4} fill="#FFFFFF" opacity={0.5} />
      <path d="M 10 120 C 14 100, 16 80, 12 60 M 26 124 C 30 104, 34 90, 40 76" stroke={PALETTE.canopy} strokeWidth={5} strokeLinecap="round" fill="none" />
    </g>
  );
}

const SKY: Record<JungleRegionId, [string, string]> = {
  number_meadow: ["#FFF9E8", "#F3FBF4"],
  fact_forest: ["#E6F7FD", "#F2FBF6"],
  place_valley: ["#F4EFFD", "#FFF7EE"],
  balance_bay: ["#E8F7FD", "#F6FBF4"],
};

export default function JungleBackdrop({ region, motion }: { region: JungleRegionId; motion: boolean }) {
  const [top, bottom] = SKY[region];
  const id = `bd-${region}`;
  const water = region === "fact_forest" || region === "balance_bay";
  return (
    <div
      aria-hidden="true"
      data-testid="jungle-backdrop"
      data-region={region}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}
    >
      {/* sky, sunbeams and ground: stretched to the board */}
      <svg aria-hidden="true" viewBox="0 0 800 400" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={top} />
            <stop offset="1" stopColor={bottom} />
          </linearGradient>
        </defs>
        <rect width={800} height={400} fill={`url(#${id})`} />
        <g opacity={0.3}>
          <path d="M 150 0 L 230 0 L 330 400 L 250 400 Z" fill={PALETTE.lemon} />
          <path d="M 470 0 L 515 0 L 600 400 L 555 400 Z" fill={PALETTE.lemon} />
        </g>
        {water ? (
          <>
            <path d="M 0 360 C 160 346, 320 370, 480 356 C 620 344, 720 362, 800 352 L 800 400 L 0 400 Z" fill={region === "balance_bay" ? PALETTE.aqua : PALETTE.sky} opacity={0.5} />
            <path d="M 0 372 C 160 362, 320 382, 480 370 C 620 360, 720 376, 800 368" stroke="#FFFFFF" strokeWidth={2.5} fill="none" opacity={0.8} />
          </>
        ) : (
          <path d="M 0 376 C 160 360, 320 384, 480 368 C 620 356, 720 374, 800 364 L 800 400 L 0 400 Z" fill={PALETTE.mint} opacity={region === "place_valley" ? 0.45 : 0.7} />
        )}
      </svg>

      {/* the region's landmarks, pinned to the bottom corners */}
      {region === "number_meadow" && (
        <>
          <Pinned wide w={120} h={210} style={{ left: -6, bottom: -4 }}>
            <BananaPalm />
          </Pinned>
          <Pinned wide w={120} h={210} style={{ right: -6, bottom: -4 }}>
            <BananaPalm flip />
          </Pinned>
        </>
      )}
      {region === "fact_forest" && (
        <>
          <Pinned wide w={110} h={200} style={{ left: 0, bottom: 0 }}>
            <Reeds />
          </Pinned>
          <Pinned wide w={110} h={200} style={{ right: 0, bottom: 0 }}>
            <Reeds flip />
          </Pinned>
        </>
      )}
      {region === "place_valley" && (
        <>
          <Pinned wide w={180} h={220} style={{ left: -10, bottom: -6 }}>
            <Cliff />
          </Pinned>
          <Pinned wide w={180} h={220} style={{ right: -10, bottom: -6 }}>
            <Cliff flip />
          </Pinned>
        </>
      )}
      {region === "balance_bay" && (
        <>
          <Pinned wide w={150} h={210} style={{ left: 0, bottom: 0 }}>
            <RiverStones />
          </Pinned>
          <Pinned wide w={150} h={210} style={{ right: 0, bottom: 0 }}>
            <RiverStones flip />
          </Pinned>
        </>
      )}

      {/* canopy leaves hanging into the top corners */}
      <Pinned w={170} h={120} style={{ left: 0, top: 0 }}>
        <Leaf x={-26} y={-8} r={32} sway={motion} />
        <Leaf x={-30} y={22} r={8} scale={0.8} sway={motion} />
      </Pinned>
      <Pinned w={170} h={120} style={{ right: 0, top: 0 }}>
        <g transform="translate(170 0) scale(-1 1)">
          <Leaf x={-26} y={-8} r={32} sway={motion} />
          <Leaf x={-30} y={22} r={8} scale={0.8} sway={motion} />
        </g>
      </Pinned>
    </div>
  );
}
