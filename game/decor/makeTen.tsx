/**
 * The boards of the make-ten family's number-bond kinds at Hammock Hollow, drawn in scene coordinates
 * under the pieces (the Stage's SVG layer is aria-hidden, so all of this is decorative):
 *
 * - Under the Leaf: a soft mat where the bananas in sight rest, a big leaf lying on the ground, and a
 *   basket below it holding the bananas to put on the leaf (a store apart from the ones in sight, so the
 *   board never seems to show more "in all" than the whole); the child puts on the leaf as many bananas
 *   as hide under it. Pictorially, an ink-outline leaf and an ink box for the store.
 * - Coconut Spill: Zen's two half coconut shells, and a patch of sand under the right one where a coconut
 *   taken out of a shell waits (on the board's right, clear of the guide's corner). Pictorially, two
 *   ink-outline groups (the parts of a number bond) over a ground line. Each shell or group is drawn
 *   round every place its zone can put a piece ({@link shellInside}).
 *
 * Each zone glows when a piece held over it would drop into it, the way the Stage glows its own slots:
 * a lemon halo plus a dashed ink ring, so the cue is a shape and never colour alone.
 */

import { PALETTE } from "../palette";

const INK = PALETTE.ink;
/** Shell and sand tones between the palette's peach and bark. */
const SHELL = "#8A5A36";
const SHELL_INSIDE = "#FBE3C6";
const SAND = "#F6E3BF";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The drop cue: a lemon halo and a dashed ink ring round a zone (shape and colour together). */
function Glow({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
  return (
    <g data-testid="zone-glow">
      <ellipse cx={cx} cy={cy} rx={rx + 8} ry={ry + 8} fill={PALETTE.lemon} opacity={0.7} />
      <ellipse cx={cx} cy={cy} rx={rx + 4} ry={ry + 4} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="6 4" />
    </g>
  );
}

/** A leaf outline round a zone: two arcs meeting at a pointed tip on the right and the stalk on the left. */
function leafPath(cx: number, cy: number, w: number, h: number): string {
  const left = cx - w / 2;
  const right = cx + w / 2;
  return `M ${left} ${cy} Q ${cx} ${cy - h} ${right} ${cy} Q ${cx} ${cy + h} ${left} ${cy} Z`;
}

export interface LeafBoardProps {
  /** Where the bananas in sight rest (their mat). */
  seen: Box;
  /** The leaf's centre (the zone's centre). */
  leaf: { x: number; y: number };
  /** The zone's size; the leaf is drawn a little bigger so the pieces on it sit on its blade. */
  zone: { w: number; h: number };
  /** The box round the tray spots' centres: the basket (a box, drawn) the bananas to put on the leaf come from. */
  store: { x0: number; x1: number; y0: number; y1: number };
  pictorial: boolean;
  /** A piece held over the leaf would drop onto it. */
  hot: boolean;
}

/** How far the store reaches past the centres of the pieces it holds (a piece's radius and a margin). */
const STORE_PAD = 32;

/** The store drawn round the tray spots, in scene coordinates (for the board's fitted bounds too). */
export function storeBox(store: LeafBoardProps["store"]): Box {
  return { x: store.x0 - STORE_PAD, y: store.y0 - STORE_PAD, w: store.x1 - store.x0 + 2 * STORE_PAD, h: store.y1 - store.y0 + 2 * STORE_PAD };
}

/**
 * The store the bananas to put on the leaf wait in, apart from the bananas in sight: a woven basket,
 * or pictorially an ink box. It holds as many as there are in all, so the leaf can take any count.
 */
function Store({ box, pictorial }: { box: Box; pictorial: boolean }) {
  const { x, y, w, h } = box;
  const inset = 14; // the basket narrows a little to its base
  if (pictorial) {
    // a line drawing of the same basket, so it never reads as a second mat of dots in sight
    return (
      <g data-testid="leaf-store">
        <path d={`M ${x} ${y + 10} L ${x + inset} ${y + h} L ${x + w - inset} ${y + h} L ${x + w} ${y + 10} Z`} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        <line x1={x - 4} y1={y + 6} x2={x + w + 4} y2={y + 6} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g data-testid="leaf-store">
      <path d={`M ${x} ${y + 10} L ${x + inset} ${y + h} L ${x + w - inset} ${y + h} L ${x + w} ${y + 10} Z`} fill={SHELL} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <g stroke={SHELL_INSIDE} strokeWidth={2} opacity={0.45}>
        {[0.35, 0.6, 0.85].map((t) => (
          <line key={t} x1={x + inset * t} y1={y + 10 + (h - 10) * t} x2={x + w - inset * t} y2={y + 10 + (h - 10) * t} />
        ))}
      </g>
      <rect x={x - 4} y={y} width={w + 8} height={14} rx={7} fill={SHELL} stroke={INK} strokeWidth={3} />
    </g>
  );
}

/**
 * The leaf's drawn size round its drop zone: wide and tall enough that the lens shape still covers the
 * zone's corner pieces (the blade is thinnest near its tips). The blade spans the leaf's centre ± half.
 */
export function leafSize(zone: { w: number; h: number }): { w: number; h: number } {
  return { w: zone.w + 110, h: zone.h + 70 };
}

/** Under the Leaf's board: the mat for the bananas in sight, the leaf they hide under, and the basket of bananas to put on it. */
export function LeafBoard({ seen, leaf, zone, store, pictorial, hot }: LeafBoardProps) {
  const { w, h } = leafSize(zone);
  // The path's control points sit a whole `h` off the centre line, so the blade's edge peaks at h / 2.
  const blade = leafPath(leaf.x, leaf.y, w, h);
  const left = leaf.x - w / 2;
  if (pictorial) {
    return (
      <g data-board="leaf" data-tier="pictorial">
        <rect x={seen.x} y={seen.y} width={seen.w} height={seen.h} rx={8} fill="#FFFFFF" stroke={INK} strokeWidth={2} strokeDasharray="6 5" />
        {hot && <Glow cx={leaf.x} cy={leaf.y} rx={w / 2} ry={h / 2 - 8} />}
        <path d={blade} fill="#FFFFFF" stroke={INK} strokeWidth={hot ? 4 : 2.5} />
        <line x1={left} y1={leaf.y} x2={leaf.x + w / 2 - 6} y2={leaf.y} stroke={INK} strokeWidth={1.5} />
        <Store box={storeBox(store)} pictorial />
      </g>
    );
  }
  return (
    <g data-board="leaf" data-tier="concrete">
      <Store box={storeBox(store)} pictorial={false} />
      {/* the soft mat the bananas in sight rest on */}
      <rect x={seen.x} y={seen.y + 4} width={seen.w} height={seen.h} rx={20} fill={INK} opacity={0.12} />
      <rect x={seen.x} y={seen.y} width={seen.w} height={seen.h} rx={20} fill={PALETTE.peach} stroke={INK} strokeWidth={3} />
      {/* the leaf, with its shadow, stalk, midrib and veins */}
      {hot && <Glow cx={leaf.x} cy={leaf.y} rx={w / 2} ry={h / 2 - 8} />}
      <path d={blade} transform="translate(0 6)" fill={INK} opacity={0.16} />
      <path d={`M ${left - 20} ${leaf.y + 12} Q ${left - 8} ${leaf.y + 4} ${left + 4} ${leaf.y}`} fill="none" stroke={PALETTE.canopy} strokeWidth={6} strokeLinecap="round" />
      <path d={blade} fill={PALETTE.canopy} stroke={INK} strokeWidth={3.5} />
      <path d={leafPath(leaf.x - 6, leaf.y - 6, w - 40, h - 40)} fill={PALETTE.mint} opacity={0.35} />
      <g stroke={PALETTE.mint} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.8}>
        <line x1={left + 6} y1={leaf.y} x2={leaf.x + w / 2 - 10} y2={leaf.y} />
        {[-0.3, -0.05, 0.2].map((t) => {
          const x = leaf.x + t * w;
          return (
            <g key={t}>
              <path d={`M ${x} ${leaf.y} Q ${x + 18} ${leaf.y - 20} ${x + 34} ${leaf.y - h * 0.32}`} />
              <path d={`M ${x} ${leaf.y} Q ${x + 18} ${leaf.y + 20} ${x + 34} ${leaf.y + h * 0.32}`} />
            </g>
          );
        })}
      </g>
    </g>
  );
}

export interface ShellsBoardProps {
  /** Each shell's centre (the zones' centres), left then right. */
  shells: readonly [{ x: number; y: number }, { x: number; y: number }];
  zone: { w: number; h: number };
  /** The box round the centres of the sand's spots (rows under the right shell), where a coconut taken out of a shell waits. */
  sand: { x0: number; x1: number; y0: number; y1: number };
  pictorial: boolean;
  /** Which shell (by index) a piece held over it would drop into, if any. */
  hot: readonly [boolean, boolean];
}

/**
 * The inside of a drawn shell (or of a drawn group, pictorially) round its zone: a box with rounded
 * corners that holds every place the zone arranges its pieces in (five coconuts or six dots a row, two
 * rows), so no piece of a group ever sits on or over the line that shows which group it is in.
 */
export function shellInside(c: { x: number; y: number }, zone: { w: number; h: number }): { x0: number; x1: number; y0: number; y1: number; corner: number } {
  return { x0: c.x - zone.w / 2 - 2, x1: c.x + zone.w / 2 + 2, y0: c.y - zone.h / 2 - 8, y1: c.y + zone.h / 2 + 8, corner: 34 };
}

/** A box with a square top and rounded bottom corners, as a closed path (a bowl's husk, or its inside). */
function roundedBox(x0: number, x1: number, y0: number, y1: number, r: number): string {
  return `M ${x0} ${y0} L ${x0} ${y1 - r} Q ${x0} ${y1} ${x0 + r} ${y1} L ${x1 - r} ${y1} Q ${x1} ${y1} ${x1} ${y1 - r} L ${x1} ${y0} Z`;
}

/** The drop cue for a box-shaped zone: a lemon halo and a dashed ink ring (shape and colour together). */
function GlowBox({ x0, x1, y0, y1, r }: { x0: number; x1: number; y0: number; y1: number; r: number }) {
  return (
    <g data-testid="zone-glow">
      <rect x={x0 - 10} y={y0 - 10} width={x1 - x0 + 20} height={y1 - y0 + 20} rx={r + 10} fill={PALETTE.lemon} opacity={0.7} />
      <rect x={x0 - 5} y={y0 - 5} width={x1 - x0 + 10} height={y1 - y0 + 10} rx={r + 5} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="6 4" />
    </g>
  );
}

/** Coconut Spill's board: two half shells over the sand (or two ink groups over a line, drawn). */
export function ShellsBoard({ shells, zone, sand, pictorial, hot }: ShellsBoardProps) {
  if (pictorial) {
    return (
      <g data-board="shells" data-tier="pictorial">
        {/* the ground under both groups, below the last row of dots taken out */}
        <line
          x1={Math.min(shells[0].x - zone.w / 2, sand.x0 - 20)}
          y1={sand.y1 + 30}
          x2={Math.max(shells[1].x + zone.w / 2, sand.x1 + 20)}
          y2={sand.y1 + 30}
          stroke={INK}
          strokeWidth={2}
          strokeLinecap="round"
        />
        {shells.map((s, i) => {
          const b = shellInside(s, zone);
          return (
            <g key={i}>
              {hot[i] && <GlowBox x0={b.x0} x1={b.x1} y0={b.y0} y1={b.y1} r={b.corner} />}
              <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} rx={b.corner} fill="#FFFFFF" stroke={INK} strokeWidth={hot[i] ? 4 : 2.5} />
            </g>
          );
        })}
      </g>
    );
  }
  return (
    <g data-board="shells" data-tier="concrete">
      {/* the patch of sand the coconuts spilled onto, under the right shell */}
      <rect
        data-testid="spill-sand"
        x={sand.x0 - 34}
        y={sand.y0 - 34}
        width={sand.x1 - sand.x0 + 68}
        height={sand.y1 - sand.y0 + 68}
        rx={34}
        fill={SAND}
        stroke={INK}
        strokeWidth={2.5}
      />
      <g fill={PALETTE.peach} opacity={0.9}>
        {[0.1, 0.32, 0.55, 0.78, 0.94].map((t) => (
          <circle key={t} cx={sand.x0 + t * (sand.x1 - sand.x0)} cy={sand.y1 + 22} r={3} />
        ))}
      </g>
      {shells.map((s, i) => {
        // The pale inside holds every arranged coconut; the husk wraps it, and the rim crosses its top.
        const b = shellInside(s, zone);
        const rim = b.y0 + 18;
        const husk = { x0: b.x0 - 12, x1: b.x1 + 12, y1: b.y1 + 14, r: b.corner + 10 };
        return (
          <g key={i}>
            {hot[i] && <GlowBox x0={husk.x0} x1={husk.x1} y0={rim - 10} y1={husk.y1} r={husk.r} />}
            {/* a half coconut shell: the brown husk, its pale inside, and the rim */}
            <path d={roundedBox(husk.x0, husk.x1, rim, husk.y1, husk.r)} fill={SHELL} stroke={INK} strokeWidth={3.5} />
            <path d={roundedBox(b.x0, b.x1, rim, b.y1, b.corner)} fill={SHELL_INSIDE} />
            <ellipse cx={s.x} cy={rim} rx={(husk.x1 - husk.x0) / 2} ry={10} fill={SHELL_INSIDE} stroke={INK} strokeWidth={3} />
            <g stroke={INK} strokeWidth={1.6} opacity={0.35}>
              <line x1={husk.x0 + 22} y1={husk.y1 - 8} x2={husk.x0 + 32} y2={husk.y1 - 2} />
              <line x1={husk.x1 - 22} y1={husk.y1 - 8} x2={husk.x1 - 32} y2={husk.y1 - 2} />
            </g>
          </g>
        );
      })}
    </g>
  );
}
