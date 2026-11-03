/**
 * The boards of the make-ten family's number-bond kinds at Hammock Hollow, drawn in scene coordinates
 * under the pieces (the Stage's SVG layer is aria-hidden, so all of this is decorative):
 *
 * - Under the Leaf: a soft mat where the bananas in sight rest, and a big leaf lying on the ground; the
 *   child puts on the leaf as many bananas as hide under it. Pictorially, an ink-outline leaf.
 * - Coconut Spill: Zen's two half coconut shells on the sand, the sand being where a coconut taken out
 *   of a shell waits. Pictorially, two ink-outline ovals (the parts of a number bond) over a ground line.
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
  pictorial: boolean;
  /** A piece held over the leaf would drop onto it. */
  hot: boolean;
}

/**
 * The leaf's drawn size round its drop zone: wide and tall enough that the lens shape still covers the
 * zone's corner pieces (the blade is thinnest near its tips). The blade spans the leaf's centre ± half.
 */
export function leafSize(zone: { w: number; h: number }): { w: number; h: number } {
  return { w: zone.w + 110, h: zone.h + 70 };
}

/** Under the Leaf's board: the mat for the bananas in sight and the leaf they hide under. */
export function LeafBoard({ seen, leaf, zone, pictorial, hot }: LeafBoardProps) {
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
      </g>
    );
  }
  return (
    <g data-board="leaf" data-tier="concrete">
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
  /** The sand row's centre line, where a coconut taken out of a shell waits. */
  sand: { x0: number; x1: number; y: number };
  pictorial: boolean;
  /** Which shell (by index) a piece held over it would drop into, if any. */
  hot: readonly [boolean, boolean];
}

/** Coconut Spill's board: two half shells over the sand (or two ink ovals over a line, drawn). */
export function ShellsBoard({ shells, zone, sand, pictorial, hot }: ShellsBoardProps) {
  const rx = zone.w / 2 + 10;
  const ry = zone.h / 2 + 8;
  if (pictorial) {
    return (
      <g data-board="shells" data-tier="pictorial">
        <line x1={sand.x0 - 20} y1={sand.y + 30} x2={sand.x1 + 20} y2={sand.y + 30} stroke={INK} strokeWidth={2} strokeLinecap="round" />
        {shells.map((s, i) => (
          <g key={i}>
            {hot[i] && <Glow cx={s.x} cy={s.y} rx={rx} ry={ry} />}
            <ellipse cx={s.x} cy={s.y} rx={rx} ry={ry} fill="#FFFFFF" stroke={INK} strokeWidth={hot[i] ? 4 : 2.5} />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g data-board="shells" data-tier="concrete">
      {/* the sand the coconuts spilled onto */}
      <rect x={sand.x0 - 34} y={sand.y - 34} width={sand.x1 - sand.x0 + 68} height={68} rx={34} fill={SAND} stroke={INK} strokeWidth={2.5} />
      <g fill={PALETTE.peach} opacity={0.9}>
        {[0.1, 0.32, 0.55, 0.78, 0.94].map((t) => (
          <circle key={t} cx={sand.x0 + t * (sand.x1 - sand.x0)} cy={sand.y + 22} r={3} />
        ))}
      </g>
      {shells.map((s, i) => {
        const top = s.y - ry + 18;
        const bottom = s.y + ry;
        return (
          <g key={i}>
            {hot[i] && <Glow cx={s.x} cy={s.y} rx={rx} ry={ry} />}
            {/* a half coconut shell: the brown husk, its pale inside, and the rim */}
            <path d={`M ${s.x - rx} ${top} Q ${s.x - rx} ${bottom + 14} ${s.x} ${bottom + 14} Q ${s.x + rx} ${bottom + 14} ${s.x + rx} ${top} Z`} fill={SHELL} stroke={INK} strokeWidth={3.5} />
            <path d={`M ${s.x - rx + 12} ${top} Q ${s.x - rx + 12} ${bottom} ${s.x} ${bottom} Q ${s.x + rx - 12} ${bottom} ${s.x + rx - 12} ${top} Z`} fill={SHELL_INSIDE} />
            <ellipse cx={s.x} cy={top} rx={rx} ry={10} fill={SHELL_INSIDE} stroke={INK} strokeWidth={3} />
            <g stroke={INK} strokeWidth={1.6} opacity={0.35}>
              <line x1={s.x - rx + 24} y1={bottom - 4} x2={s.x - rx + 34} y2={bottom + 6} />
              <line x1={s.x + rx - 24} y1={bottom - 4} x2={s.x + rx - 34} y2={bottom + 6} />
            </g>
          </g>
        );
      })}
    </g>
  );
}
