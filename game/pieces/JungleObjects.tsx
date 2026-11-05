import { PALETTE } from "../palette";

/** Outline width in the 100-unit piece drawings, the same weight as the other pieces in `game/art.tsx`. */
const OUT = 5;
const INK = PALETTE.ink;
/** Woven cane for the basket and the sack's burlap: two browns that read as plant fibre. */
const WEAVE = "#D9A866";
const BURLAP = "#C9A77C";

/** The things Which Is Heavier? (`balance_equation:heavier`) puts on the seesaw, besides the coconut, nut, stone and banana. */
export type JungleObjectSkin = "feather" | "leaf" | "mango" | "pineapple" | "basket" | "sack" | "box";

function Gloss({ cx, cy, rx, ry, rotate = -30 }: { cx: number; cy: number; rx: number; ry: number; rotate?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" opacity={0.5} transform={`rotate(${rotate} ${cx} ${cy})`} />;
}

/**
 * One of Which Is Heavier?'s things, drawn in the 100-unit piece box. Each is a distinct SHAPE as well as
 * a colour, so nothing is told apart by hue alone:
 *
 *   feather    a long curved vane on a quill
 *   leaf       a pointed leaf with a midrib and veins
 *   mango      a plump kidney-shaped fruit with a leaf at the stem
 *   pineapple  a ridged oval under a crown of spiky leaves
 *   basket     a closed woven basket with a lid and a handle
 *   sack       a tied burlap sack
 *   box        a closed wooden box with a lid and planks
 *
 * The basket, sack and box are closed: nothing about them shows what is inside, so only the seesaw can
 * tell which is heavier (contract wave-1b.md E9). A locked piece keeps the shape with a pale fill and a
 * dashed outline, as the banana and coconut do.
 *
 * Static placeholders drawn for Wave 1b's foundation (§3.1 F5); the Balance package (Q2) owns this file
 * afterwards and may redraw them.
 */
export function JungleObject({ skin, locked }: { skin: JungleObjectSkin; locked: boolean }) {
  const dash = locked ? "9 6" : undefined;
  const fade = locked ? 0.5 : 1;
  switch (skin) {
    case "feather":
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M 18 90 C 22 54, 46 18, 86 8 C 84 44, 60 78, 18 90 Z" fill={locked ? "#F1ECFA" : PALETTE.lavender} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          {/* the quill down the middle, out past the vane */}
          <path d="M 10 96 C 34 70, 58 40, 84 10" fill="none" stroke={INK} strokeWidth={3.5} />
          <g stroke={PALETTE.purple} strokeWidth={2.5} opacity={fade}>
            <path d="M 36 64 L 30 52" />
            <path d="M 50 48 L 44 34" />
            <path d="M 64 32 L 60 22" />
            <path d="M 40 66 L 52 70" />
            <path d="M 54 50 L 66 54" />
          </g>
        </g>
      );
    case "leaf":
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M 8 52 C 26 18, 70 10, 94 50 C 70 90, 26 84, 8 52 Z" fill={locked ? "#D6F0E2" : PALETTE.mint} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          <path d="M 4 52 L 94 50" fill="none" stroke={PALETTE.canopy} strokeWidth={3.5} opacity={fade} />
          <g stroke={PALETTE.canopy} strokeWidth={2.5} opacity={fade}>
            <path d="M 30 51 L 42 30" />
            <path d="M 52 51 L 64 30" />
            <path d="M 30 51 L 42 72" />
            <path d="M 52 51 L 64 72" />
          </g>
        </g>
      );
    case "mango":
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M 50 14 C 82 12, 96 46, 84 72 C 72 96, 30 98, 16 76 C 4 56, 22 46, 34 40 C 44 34, 36 16, 50 14 Z" fill={locked ? "#FFE8C4" : PALETTE.golden} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          <path d="M 40 70 C 54 82, 72 76, 80 60" fill="none" stroke={PALETTE.orange} strokeWidth={7} opacity={fade} />
          {/* the stem and its leaf */}
          <path d="M 50 14 L 52 4" stroke={PALETTE.bark} strokeWidth={4} />
          <path d="M 52 8 C 62 0, 76 2, 80 10 C 70 16, 58 14, 52 8 Z" fill={PALETTE.canopy} stroke={INK} strokeWidth={OUT * 0.6} opacity={fade} />
          <Gloss cx={62} cy={30} rx={10} ry={5} rotate={20} />
        </g>
      );
    case "pineapple":
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* the crown of spiky leaves */}
          <path d="M 50 34 L 36 4 L 46 22 L 50 0 L 54 22 L 64 4 L 50 34 Z" fill={PALETTE.canopy} stroke={INK} strokeWidth={OUT * 0.7} opacity={fade} />
          <ellipse cx={50} cy={66} rx={28} ry={32} fill={locked ? "#FFF0C8" : PALETTE.golden} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          {/* the criss-cross ridges */}
          <g stroke={PALETTE.bark} strokeWidth={2.5} opacity={locked ? 0.4 : 0.8}>
            <path d="M 30 48 L 66 92" />
            <path d="M 26 64 L 50 96" />
            <path d="M 40 38 L 76 82" />
            <path d="M 70 48 L 34 92" />
            <path d="M 74 64 L 50 96" />
            <path d="M 60 38 L 24 82" />
          </g>
        </g>
      );
    case "basket":
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* the handle over the lid */}
          <path d="M 28 34 C 28 6, 72 6, 72 34" fill="none" stroke={INK} strokeWidth={OUT * 1.6} />
          <path d="M 28 34 C 28 6, 72 6, 72 34" fill="none" stroke={WEAVE} strokeWidth={OUT * 0.8} opacity={fade} />
          <path d="M 12 40 L 88 40 L 80 94 L 20 94 Z" fill={locked ? "#F3E2C8" : WEAVE} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          {/* the lid */}
          <rect x={8} y={30} width={84} height={14} rx={6} fill={locked ? "#F3E2C8" : PALETTE.bark} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          {/* the weave */}
          <g stroke={PALETTE.bark} strokeWidth={2.5} opacity={fade}>
            <path d="M 18 58 L 82 58" />
            <path d="M 20 74 L 80 74" />
            <path d="M 34 44 L 36 94" />
            <path d="M 50 44 L 50 94" />
            <path d="M 66 44 L 64 94" />
          </g>
        </g>
      );
    case "sack":
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M 36 26 C 14 40, 8 70, 16 86 C 26 98, 74 98, 84 86 C 92 70, 86 40, 64 26 Z" fill={locked ? "#F0E6D6" : BURLAP} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          {/* the gathered neck and its tie */}
          <path d="M 36 26 L 30 8 L 44 14 L 50 4 L 56 14 L 70 8 L 64 26 Z" fill={locked ? "#F0E6D6" : BURLAP} stroke={INK} strokeWidth={OUT * 0.8} strokeDasharray={dash} />
          <path d="M 34 26 L 66 26" stroke={PALETTE.coral} strokeWidth={6} opacity={fade} />
          {/* the weave of the cloth */}
          <g stroke={PALETTE.bark} strokeWidth={2} opacity={locked ? 0.3 : 0.6}>
            <path d="M 26 56 L 74 56" />
            <path d="M 22 72 L 78 72" />
            <path d="M 50 34 L 50 92" />
          </g>
        </g>
      );
    case "box":
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          <rect x={10} y={30} width={80} height={62} rx={4} fill={locked ? "#F3E2CC" : PALETTE.peach} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          {/* the lid, a little wider than the box */}
          <rect x={6} y={18} width={88} height={16} rx={4} fill={locked ? "#F3E2CC" : PALETTE.orange} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
          {/* planks and the corner nails */}
          <g stroke={PALETTE.bark} strokeWidth={2.5} opacity={fade}>
            <path d="M 10 51 L 90 51" />
            <path d="M 10 71 L 90 71" />
          </g>
          <g fill={INK} opacity={fade}>
            <circle cx={18} cy={40} r={2.5} />
            <circle cx={82} cy={40} r={2.5} />
            <circle cx={18} cy={84} r={2.5} />
            <circle cx={82} cy={84} r={2.5} />
          </g>
        </g>
      );
    default: {
      const _exhaustive: never = skin;
      return _exhaustive;
    }
  }
}
