/**
 * The look of every piece and slot: hand-built SVG in the jungle style the characters use (one ink
 * outline weight, soft palette fills, a glossy highlight), no image assets. The props come from
 * Tyler's BrainBuddies spec and the jungle the regions are set in:
 *
 *   banana   Banana Grove: Beaker counts bananas into a woven basket
 *   coconut  Lily Pond: coconuts on Rhythm's bamboo raft (make ten)
 *   nut      Tower Cliffs: nuts are the ones (and fill the teen crates)
 *   bamboo   Tower Cliffs: a bamboo stick of ten segments is a ten (the ten is visible, not implied)
 *   frog     Rhythm the Frog himself hops along the lily pads (number line)
 *   stone    Seesaw River: smooth river stones on the log seesaw (one already on the pan is paler and dashed)
 *   firefly  Banana Grove: Firefly Count's glowing fireflies, flown into a glass jar
 *   pondfrog Hammock Hollow: little frogs that hop on and off Zen's log
 *   cane     Tower Cliffs, Bamboo Bundler: one loose bamboo stick (a thin cane with two joints)
 *   bundle   Tower Cliffs, Bamboo Bundler: ten canes tied with a vine (a wide sheaf with a band)
 *   hand     Hammock Hollow, Five-Finger Facts: a peach counting hand, fingers raised or curled
 *   (pictorial: a loose stick is one upright ink mark; a tied ten is ten marks in an ink loop)
 *
 * Each skin is a distinct SHAPE as well as a colour, so nothing is told apart by hue alone.
 *
 * Boards drawn here as well: Zen's opened coconut shells with round hollows in their white flesh
 * (Coconut Spill), the big leaf the bananas hide under (Under the Leaf), the ink basket of its
 * pictorial tier, and the "N in all" line over both.
 *
 * The pictorial tier draws the same pieces as simple marks in ink line: a dot for a banana,
 * coconut or stone (a locked pre-fill is a white dot with a dashed ring), a stick with ten notches
 * for a ten, a small square for a one, a ringed pin for Rhythm. Slots become thin ink outlines and
 * lily pads become tick marks: a drawing of the same scene, not a new one.
 */

import { type ReactNode, useId } from "react"; // useId: a page-unique id for the leaf's vein clip
import { Character } from "./characters";
import type { SnapTarget } from "../interaction/scene";
import type { BoardTheme } from "./guides";
import { PALETTE } from "./palette";
import type { PieceSkin } from "./story";

/**
 * A board caption's font size, never under 16 CSS px on screen: the board is drawn at its fitted
 * scale (`--board-scale`, set by the Stage), so on a phone a 14 px scene label would shrink to 7 px.
 */
function readable(scenePx: number): string {
  return `max(${scenePx}px, calc(16px / var(--board-scale, 1)))`;
}

const INK = PALETTE.ink;
/** Outline width in the 100-unit piece drawings (about 2.2 px on a 44 px banana). */
const OUT = 5;

/** River stones are the one prop drawn in grey (not a palette colour), because stones are grey. */
const STONE = "#B7C0CB";
const STONE_SHADE = "#8F9AA8";
/** A stone that was already on the pan when the item opened (Swap Sides, Mystery Stone): the same grey, paler. */
const STONE_PALE = "#E1E5EA";
/** The ripe brown of a banana's tip. */
const BANANA_TIP = "#5B3A1E";
/** The darker husk fibres on a coconut. */
const HUSK = "#5A3A20";
/** The white flesh inside an opened coconut shell (Coconut Spill), and the line round its hollows. */
const SHELL_FLESH = "#FFF8EA";
const SHELL_RIM = "#C9A77C"; // the tan-brown rim line round the hollows in the shell's flesh
/** The leaf the bananas hide under (Under the Leaf): a jungle green, with darker veins. */
const LEAF = "#6FBF4A";

function Gloss({ cx, cy, rx, ry, rotate = -30 }: { cx: number; cy: number; rx: number; ry: number; rotate?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" opacity={0.55} transform={`rotate(${rotate} ${cx} ${cy})`} />;
}

function Banana({ locked }: { locked: boolean }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* the crescent, lying along a diagonal like a banana set down on a table */}
      <path
        d="M 8 56 C 10 90, 62 100, 86 68 C 95 56, 97 38, 89 20 C 82 38, 72 50, 56 56 C 40 62, 24 62, 8 56 Z"
        fill={locked ? "#FFF8C4" : PALETTE.lemon}
        stroke={INK}
        strokeWidth={OUT}
        strokeDasharray={locked ? "9 6" : undefined}
      />
      {/* the shaded ridge along the outer curve and warm concave highlight */}
      <path d="M 22 74 C 42 84, 70 78, 84 60" fill="none" stroke={PALETTE.golden} strokeWidth={7} opacity={locked ? 0.5 : 1} />
      <path d="M 24 62 C 44 63, 66 56, 80 40" fill="none" stroke="#FFFBE0" strokeWidth={2.5} opacity={locked ? 0.35 : 0.75} />
      {/* stem and tip */}
      <path d="M 86 28 L 89 12 L 97 14 L 94 30 Z" fill={PALETTE.bark} stroke={INK} strokeWidth={OUT * 0.8} />
      <circle cx={13} cy={61} r={4.5} fill={BANANA_TIP} />
      <Gloss cx={42} cy={70} rx={10} ry={3.5} rotate={10} />
    </g>
  );
}

function Coconut({ locked }: { locked: boolean }) {
  return (
    <g strokeLinecap="round">
      <circle
        cx={50}
        cy={53}
        r={40}
        fill={locked ? "#D8B898" : PALETTE.bark}
        stroke={INK}
        strokeWidth={OUT}
        strokeDasharray={locked ? "10 7" : undefined}
      />
      {/* husk fibres */}
      <g stroke={HUSK} strokeWidth={3} opacity={locked ? 0.45 : 0.85}>
        <path d="M 22 46 l 9 4" />
        <path d="M 26 66 l 9 -2" />
        <path d="M 44 80 l 6 -6" />
        <path d="M 66 76 l 4 -8" />
        <path d="M 76 56 l -8 2" />
        <path d="M 70 34 l -6 6" />
      </g>
      <path d="M 23 70 C 37 86, 65 88, 79 68" fill="none" stroke={HUSK} strokeWidth={6} opacity={locked ? 0.25 : 0.45} />
      {/* the three "eyes" that make a coconut a coconut */}
      <g fill={INK} opacity={locked ? 0.55 : 1}>
        <ellipse cx={42} cy={30} rx={4.6} ry={3.6} />
        <ellipse cx={56} cy={28} rx={4.6} ry={3.6} />
        <ellipse cx={49} cy={40} rx={4.2} ry={3.4} />
      </g>
      <Gloss cx={32} cy={38} rx={9} ry={5} />
    </g>
  );
}

/**
 * A whole coconut, the same drawing the coconut pieces wear, for boards that draw coconuts as
 * scenery (Coconut Countdown's palm and the coconuts that dropped from it). Inputs: none. Draws in
 * the 100-unit piece box; decorative.
 */
export function CoconutArt() {
  return <Coconut locked={false} />; // never a locked (dashed) coconut on the palm
}

function Nut() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* an acorn: a round nut under a hatched cap with a little stem */}
      <path d="M 20 46 C 20 76, 40 94, 50 96 C 60 94, 80 76, 80 46 Z" fill={PALETTE.orange} stroke={INK} strokeWidth={OUT} />
      <path d="M 32 76 C 40 88, 60 88, 69 75" fill="none" stroke={PALETTE.bark} strokeWidth={4.5} opacity={0.28} />
      <path d="M 10 46 C 10 18, 90 18, 90 46 C 90 54, 10 54, 10 46 Z" fill={PALETTE.bark} stroke={INK} strokeWidth={OUT} />
      <path d="M 18 46 Q 50 51 82 46" fill="none" stroke={HUSK} strokeWidth={2.6} opacity={0.55} />
      <g stroke={PALETTE.peach} strokeWidth={3} opacity={0.75}>
        <path d="M 28 28 L 36 46" />
        <path d="M 46 24 L 52 46" />
        <path d="M 64 26 L 70 44" />
      </g>
      <path d="M 50 22 L 55 6" stroke={INK} strokeWidth={OUT} />
      <Gloss cx={36} cy={66} rx={7} ry={12} rotate={-10} />
    </g>
  );
}

function Bamboo({ w, h }: { w: number; h: number }) {
  // Drawn in piece pixels (the stick is long and thin, so a square viewBox would squash it).
  const seg = (h - 2) / 10;
  const x = 1.5;
  const sw = w - 3;
  return (
    <g strokeLinecap="round">
      <rect x={x} y={1} width={sw} height={h - 2} rx={sw / 2.4} fill={PALETTE.mint} stroke={INK} strokeWidth={2.2} />
      {/* ten segments with a node ring between each pair: the ten ones are still countable */}
      {Array.from({ length: 9 }, (_, i) => {
        const y = 1 + (i + 1) * seg;
        return (
          <g key={i}>
            <line x1={x + 1} y1={y} x2={x + sw - 1} y2={y} stroke={PALETTE.teal} strokeWidth={3} />
            <line x1={x + 1} y1={y - 1.8} x2={x + sw - 1} y2={y - 1.8} stroke={INK} strokeWidth={1.1} opacity={0.55} />
          </g>
        );
      })}
      {/* a highlight down one side for roundness */}
      <rect x={x + sw * 0.18} y={4} width={sw * 0.18} height={h - 8} rx={sw * 0.09} fill="#FFFFFF" opacity={0.55} />
      {/* a leaf at the top */}
      <path d={`M ${w / 2} 5 q ${w * 0.9} -8 ${w * 1.15} 4 q ${-w * 0.6} 7 ${-w * 1.15} -4 z`} fill={PALETTE.canopy} stroke={INK} strokeWidth={1.4} />
    </g>
  );
}

/**
 * Bamboo Bundler's loose stick: ONE thin bamboo cane with two node rings and a leaf, so it reads as a
 * single stick and never as a ten (the Tower Cliffs ten shows ten segments). Inputs: the piece's
 * width and height in piece pixels. Draws in piece pixels; decorative.
 */
function Cane({ w, h }: { w: number; h: number }) {
  const x = 1.5; // inset so the outline is not clipped
  const sw = w - 3; // the cane's drawn width
  return ( // return the cane drawing
    // one group for the cane; round line caps so its strokes end softly
    <g strokeLinecap="round">
      {/* the cane: one long rounded stalk */}
      <rect x={x} y={4} width={sw} height={h - 5} rx={sw / 2.2} fill={PALETTE.mint} stroke={INK} strokeWidth={2.2} />
      {/* two node rings: a cane has a few joints, not the ten segments of a ten */}
      {[0.38, 0.7].map((f) => (
        // a teal ring across the cane at 38% and 70% of its height: the cane's two joints
        <line key={f} x1={x + 1} y1={4 + (h - 5) * f} x2={x + sw - 1} y2={4 + (h - 5) * f} stroke={PALETTE.teal} strokeWidth={2.6} />
      ))}
      {/* a highlight down one side for roundness */}
      <rect x={x + sw * 0.2} y={8} width={Math.max(1.5, sw * 0.2)} height={h - 14} rx={sw * 0.1} fill="#FFFFFF" opacity={0.55} />
      {/* a small leaf at the top, leaning out to one side */}
      <path d={`M ${w / 2} 6 q ${w * 0.8} -7 ${w * 1.1} 1 q ${-w * 0.55} 6 ${-w * 1.1} -1 z`} fill={PALETTE.canopy} stroke={INK} strokeWidth={1.3} />
    </g>
  );
}

/**
 * Bamboo Bundler's tied bundle: ten thin canes standing side by side (all ten countable) with a
 * twisted vine wrapped round their middle and tied in a knot, so a ten is visibly ten ones held
 * together. A different SHAPE from the loose cane (a wide sheaf with a band) and from the Tower
 * Cliffs ten (one tall segmented tower). Inputs: the piece's width and height in piece pixels.
 * Draws in piece pixels; decorative.
 */
function Bundle({ w, h }: { w: number; h: number }) {
  const pitch = (w - 2) / 10; // the space each of the ten canes takes
  const cw = Math.max(2, pitch - 0.8); // one cane's drawn width, a hair narrower than its space
  const bandY = h * 0.44; // the vine sits a little above the middle
  const bandH = Math.max(5, h * 0.13); // the vine's thickness
  return ( // return the bundle drawing
    // one group for the bundle; rounded caps and joins on every stroke
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* the ten canes, alternating two greens so each one can be counted */}
      {Array.from({ length: 10 }, (_, i) => (
        <rect // one cane of the ten
          key={i} // React key: the cane's position in the row
          x={1 + i * pitch} // this cane's left edge
          y={i % 2 === 0 ? 2 : 4} // a slight stagger, the way tied sticks never line up exactly
          width={cw} // one cane
          height={h - 6} // nearly the bundle's full height
          rx={cw / 2} // rounded ends
          fill={i % 2 === 0 ? PALETTE.mint : PALETTE.aqua} // two greens side by side
          stroke={INK} // the shared ink outline
          strokeWidth={1.1} // thin: ten outlines sit close together
        />
      ))}
      {/* the vine band round the middle, in the bark brown of the jungle's vines */}
      <rect x={0} y={bandY} width={w} height={bandH} rx={bandH / 2} fill={PALETTE.bark} stroke={INK} strokeWidth={1.8} />
      {/* the vine's twist: short light strokes along the band */}
      {Array.from({ length: 5 }, (_, i) => (
        // one slanted light stroke of the vine's twist, spaced along the band
        <line key={i} x1={4 + i * (w / 5)} y1={bandY + bandH - 1.5} x2={8 + i * (w / 5)} y2={bandY + 1.5} stroke={PALETTE.peach} strokeWidth={1.2} opacity={0.8} />
      ))}
      {/* the knot: two loops of vine at the front */}
      <ellipse cx={w / 2 - 4} cy={bandY + bandH / 2} rx={4} ry={3} fill={PALETTE.bark} stroke={INK} strokeWidth={1.4} />
      {/* the knot's second loop, just right of the first */}
      <ellipse cx={w / 2 + 4} cy={bandY + bandH / 2} rx={4} ry={3} fill={PALETTE.bark} stroke={INK} strokeWidth={1.4} />
      {/* a gloss on the left canes */}
      <rect x={2} y={6} width={Math.max(1.2, cw * 0.35)} height={h * 0.3} rx={0.8} fill="#FFFFFF" opacity={0.5} />
    </g>
  );
}

/**
 * Bamboo Bundler's pictorial ten: ten short ink marks side by side with a loop drawn round their
 * middle, the drawing of ten sticks tied together. Inputs: the piece's width and height. Draws in
 * piece pixels; decorative.
 */
function TiedMarks({ w, h }: { w: number; h: number }) {
  const pitch = (w - 4) / 10; // the space each mark takes
  return ( // return the tied-marks drawing
    // one group for the marks; round line caps
    <g strokeLinecap="round">
      {/* ten marks, all countable */}
      {Array.from({ length: 10 }, (_, i) => (
        // one upright ink mark of the ten, evenly spaced across the width
        <line key={i} x1={2 + pitch * (i + 0.5)} y1={2} x2={2 + pitch * (i + 0.5)} y2={h - 2} stroke={INK} strokeWidth={2} />
      ))}
      {/* the loop that ties them: an ink ring round the middle */}
      <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 0.5} ry={Math.max(4, h * 0.14)} fill="none" stroke={INK} strokeWidth={2.2} />
    </g>
  );
}

/**
 * A smooth river stone for the log seesaw. Input: `locked` draws a stone that was already on the pan
 * when the item opened (Swap Sides, Mystery Stone): a paler stone with a dashed outline, so it is told
 * apart from the child's stones by pattern as well as by shade. Draws in the 100-unit piece box.
 */
function Stone({ locked }: { locked: boolean }) {
  return (
    <g>
      <path
        d="M 8 58 C 6 32, 30 16, 54 16 C 82 16, 96 36, 92 58 C 88 82, 66 90, 48 90 C 24 90, 10 80, 8 58 Z"
        fill={locked ? STONE_PALE : STONE} // a stone that was already there is paler
        stroke={INK}
        strokeWidth={OUT * 1.2}
        strokeDasharray={locked ? "11 7" : undefined} // and dashed, so the difference is a pattern too
      />
      {/* a darker curved shade along the stone's lower edge, plus upper river-stone sheen */}
      <path d="M 18 68 C 30 84, 66 88, 86 66" fill="none" stroke={STONE_SHADE} strokeWidth={8} strokeLinecap="round" opacity={locked ? 0.45 : 1} />
      <path d="M 24 27 C 38 19, 64 20, 76 28" fill="none" stroke="#DDE4EC" strokeWidth={3.5} strokeLinecap="round" opacity={locked ? 0.35 : 0.75} />
      {/* darker speckles on the stone, faded when locked */}
      <g fill={STONE_SHADE} opacity={locked ? 0.5 : 1}>
        <circle cx={64} cy={42} r={3.6} />
        <circle cx={72} cy={54} r={2.6} />
        <circle cx={40} cy={58} r={3} />
      </g>
      <Gloss cx={32} cy={36} rx={13} ry={6} rotate={-20} />
    </g>
  );
}

/**
 * A guide as the number-line piece (Rhythm on the lily pads, Beaker on the vine): the real
 * character rig, standing on the piece's spot. The rig is an HTML image, so it is laid out as HTML
 * over the piece's box (an image inside an SVG group is never drawn).
 */
/** Where the vine passes through Beaker's fists in hang_01.webp, as a share of its height from the top edge. */
const HANG_GRIP = 0.045;
/** hang_01.webp's width over its height (300 x 537, from scripts/sprites/pack.py `pack_hang`). */
const HANG_ASPECT = 300 / 537;

/**
 * Beaker hanging from the vine by both raised hands (Banana Grove's vine). His grip sits on the middle of the piece's
 * box, which is the vine knot he is on, so when the physics swings the piece it turns about his hands: a real swing,
 * his body trailing behind and then swinging ahead. Inputs: the piece box's width and height (scene px). Draws only.
 */
function HangingBeaker({ w, h }: { w: number; h: number }) {
  const height = Math.round(Math.max(w, h) * 2.4); // as tall as the standing Beaker's drawing, so he reads at the same size
  const width = Math.round(height * HANG_ASPECT); // the pose's own shape
  return (
    <span aria-hidden="true" data-guide-piece="beaker" data-pose="hang" style={{ position: "relative", display: "block", width: w, height: h }}>
      <img
        src={`${import.meta.env.BASE_URL}sprites/beaker/hang_01.webp`} // the hanging pose
        alt="" // decoration: the piece's button names him
        draggable={false} // the piece is dragged, not the picture
        style={{ position: "absolute", left: (w - width) / 2, top: h / 2 - height * HANG_GRIP, width, height, maxWidth: "none", pointerEvents: "none" }} // fists on the knot, body below
      />
    </span>
  );
}

function GuidePiece({ animal, w, h }: { animal: "rhythm" | "beaker"; w: number; h: number }) {
  const size = Math.round(Math.max(w, h) * 2.2);
  return (
    <span aria-hidden="true" data-guide-piece={animal} style={{ position: "relative", display: "block", width: w, height: h }}>
      <span style={{ position: "absolute", left: (w - size) / 2, top: h - size * 0.86, width: size, height: size, pointerEvents: "none" }}>
        <Character animal={animal} state="idle" size={size} />
      </span>
    </span>
  );
}

/**
 * A firefly for Firefly Count, seen from above: a dark head with two antennae, a bark-brown body,
 * two see-through wings spread wide and a golden lit tail inside a soft lemon glow. Its winged,
 * glowing outline is a shape no other piece has. Inputs: none. Draws in the 100-unit piece box.
 */
function Firefly() {
  return ( // return the firefly drawing
    // one group for the firefly; round joins and caps on every stroke
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* layered warm halo around the lit tail, drawn first so the body sits on it */}
      <circle cx={50} cy={68} r={34} fill={PALETTE.peach} opacity={0.28} />
      <circle cx={50} cy={68} r={27} fill={PALETTE.lemon} opacity={0.55} />
      {/* two wings spread from the back, see-through with delicate vein ribs */}
      <ellipse cx={29} cy={42} rx={21} ry={11} transform="rotate(-28 29 42)" fill="#FFFFFF" fillOpacity={0.82} stroke={INK} strokeWidth={OUT * 0.7} />
      <path d="M 40 44 L 18 35" stroke={PALETTE.sky} strokeWidth={1.6} opacity={0.55} />
      {/* the right wing, the mirror of the left */}
      <ellipse cx={71} cy={42} rx={21} ry={11} transform="rotate(28 71 42)" fill="#FFFFFF" fillOpacity={0.82} stroke={INK} strokeWidth={OUT * 0.7} />
      <path d="M 60 44 L 82 35" stroke={PALETTE.sky} strokeWidth={1.6} opacity={0.55} />
      {/* the lit tail, with two bands across it */}
      <ellipse cx={50} cy={68} rx={15} ry={19} fill={PALETTE.golden} stroke={INK} strokeWidth={OUT} />
      {/* two orange bands across the lit tail */}
      <path d="M 37 64 Q 50 70 63 64 M 38 74 Q 50 80 62 74" fill="none" stroke={PALETTE.orange} strokeWidth={3} />
      {/* the body */}
      <ellipse cx={50} cy={43} rx={12} ry={13} fill={PALETTE.bark} stroke={INK} strokeWidth={OUT} />
      {/* the head, its two shiny eyes and two antennae */}
      <circle cx={50} cy={25} r={9.5} fill={INK} />
      {/* the left eye's white shine */}
      <circle cx={46} cy={23.5} r={2.2} fill="#FFFFFF" />
      {/* the right eye's white shine */}
      <circle cx={54} cy={23.5} r={2.2} fill="#FFFFFF" />
      {/* the two antennae curving up from the head */}
      <path d="M 46 18 Q 41 7 32 6 M 54 18 Q 59 7 68 6" fill="none" stroke={INK} strokeWidth={3} />
      {/* a gloss on the lit tail */}
      <Gloss cx={44} cy={62} rx={4} ry={7} rotate={-12} />
    </g>
  );
}

/** A little frog's green skin and pale belly (Zen's log in Hammock Hollow). */
const FROG = "#7CC46A";
const FROG_BELLY = "#E3F5C8"; // the frog's pale belly colour, a light green

/**
 * A little frog for Hop On and Hop Off the Log, sitting, seen from the front: a wide round body,
 * two eye bumps on top, folded back legs at the sides and three-toed front feet. It is not Rhythm
 * (the guide rig the number line uses); its squat body and eye bumps set it apart from every
 * round piece. Input: `locked` draws a frog that was already on the log (lighter, dashed outline).
 */
function PondFrog({ locked }: { locked: boolean }) {
  const skin = locked ? "#CFEBC2" : FROG; // a frog already on the log is drawn lighter
  const dash = locked ? "9 6" : undefined; // and with a dashed outline, so it is told apart by pattern too
  return ( // return the frog drawing
    // one group for the frog; round joins and caps on every stroke
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* the folded back legs at the sides */}
      <ellipse cx={20} cy={76} rx={16} ry={10} fill={skin} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
      {/* the right folded back leg, the mirror of the left */}
      <ellipse cx={80} cy={76} rx={16} ry={10} fill={skin} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
      {/* the round body and pale belly */}
      <ellipse cx={50} cy={64} rx={32} ry={26} fill={skin} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
      {/* the pale belly patch on the lower body */}
      <ellipse cx={50} cy={72} rx={18} ry={13} fill={FROG_BELLY} />
      {/* the two front feet, three toes each */}
      <path d="M 38 86 l -7 7 M 38 86 l 0 9 M 38 86 l 7 7 M 62 86 l -7 7 M 62 86 l 0 9 M 62 86 l 7 7" fill="none" stroke={INK} strokeWidth={3} />
      {/* the eye bumps on top of the head, with big eyes */}
      <circle cx={33} cy={38} r={13} fill={skin} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
      {/* the right eye bump */}
      <circle cx={67} cy={38} r={13} fill={skin} stroke={INK} strokeWidth={OUT} strokeDasharray={dash} />
      {/* the white of the left eye */}
      <circle cx={33} cy={38} r={7} fill="#FFFFFF" />
      {/* the white of the right eye */}
      <circle cx={67} cy={38} r={7} fill="#FFFFFF" />
      {/* the left pupil, set slightly right of the eye's centre */}
      <circle cx={34.5} cy={39} r={4} fill={INK} />
      {/* the right pupil, set slightly right of the eye's centre */}
      <circle cx={68.5} cy={39} r={4} fill={INK} />
      {/* a wide smile and soft cheeks */}
      <path d="M 36 57 Q 50 67 64 57" fill="none" stroke={INK} strokeWidth={3} />
      {/* the left soft cheek, a faint coral dot */}
      <circle cx={28} cy={58} r={4} fill={PALETTE.coral} opacity={0.45} />
      {/* the right soft cheek, a faint coral dot */}
      <circle cx={72} cy={58} r={4} fill={PALETTE.coral} opacity={0.45} />
      {/* a gloss on the head */}
      <Gloss cx={42} cy={50} rx={9} ry={4} rotate={-15} />
    </g>
  );
}

/** The counting hand's skin (Five-Finger Facts): a warm peach, with a paler nail on each raised finger. */
const HAND = PALETTE.peach; // the hand's fill
const NAIL = "#FFF1E4"; // a raised finger's nail, lighter than the skin

/**
 * The four fingers of a counting hand in the order a child raises them (index, middle, ring, pinky;
 * the thumb is the fifth), each with its centre line and the top of its raised tip, in the hand's
 * 96 x 110 drawing box. The middle finger stands tallest and the pinky shortest, as on a real hand.
 */
const FINGERS: ReadonlyArray<{ x: number; top: number }> = [
  { x: 33, top: 12 }, // index, next to the thumb
  { x: 47, top: 5 }, // middle, the tallest
  { x: 61, top: 12 }, // ring
  { x: 75, top: 24 }, // pinky, the shortest
];

/** One digit's state on a counting hand: held up, folding down in the take-away (dashed ghost), or curled. */
type DigitState = "up" | "taken" | "down";

/**
 * Which state each of a hand's five digits is in, in raising order (index, middle, ring, pinky, thumb).
 * Inputs: how many digits are raised (0-5) and how many of those are folding down (taken, from the
 * last raised one back). Returns five states: the first `raised - taken` are up, the next `taken` are
 * taken, the rest are curled down. Pure.
 */
function digitStates(raised: number, taken = 0): DigitState[] {
  const up = Math.max(0, raised - taken); // the digits still held up after the take-away
  return Array.from({ length: 5 }, (_, i) => (i < up ? "up" : i < raised ? "taken" : "down")); // up, then folding, then curled
}

/**
 * A tip dot on a counted digit at the pictorial tier: the plain sky dot every pictorial piece uses.
 * A taken digit's dot is faded with a slash through it (crossed out), so the take-away is told by
 * pattern as well as by shade. Inputs: the dot's centre and whether it is crossed out.
 */
function TipDot({ cx, cy, crossed }: { cx: number; cy: number; crossed: boolean }) {
  return ( // return the tip dot
    // one group; faded to 45% when the dot is crossed out
    <g opacity={crossed ? 0.45 : 1}>
      {/* the dot */}
      <circle cx={cx} cy={cy} r={6} fill={PALETTE.sky} stroke={INK} strokeWidth={2.5} />
      {/* the slash that crosses a taken one out */}
      {crossed && <path d={`M ${cx - 7} ${cy - 7} L ${cx + 7} ${cy + 7}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
}

/**
 * A counting hand for Five-Finger Facts, palm to the viewer, thumb on the left (or on the right when
 * `mirror`, for the second hand of a sum). Each raised digit is a long rounded finger with a nail; a
 * curled one is a knuckle bump over the palm (a curled thumb lies across it); a digit folding down in
 * a take-away is the curled bump with a dashed outline where the finger stood. The finger outlines,
 * not the colour, carry every state. Pictorial (`pictorial`): the same hand in plain ink line on white
 * with a sky dot on each counted fingertip (crossed out on a taken one), the marks the dot tier uses.
 * Inputs: how many digits are raised (0-5), how many of them are taken, the tier and the mirroring.
 * Draws in a 96 x 110 box starting at x = -6 (use viewBox "-6 0 96 110"); every digit group carries
 * `data-digit` with its state, for tests.
 */
export function FingerHand({ raised, taken = 0, pictorial = false, mirror = false }: { raised: number; taken?: number; pictorial?: boolean; mirror?: boolean }) {
  const states = digitStates(raised, taken); // index, middle, ring, pinky, thumb
  const fill = pictorial ? "#FFFFFF" : HAND; // story skin, or white paper at the pictorial tier
  const line = pictorial ? 3.5 : OUT; // the pictorial drawing uses a thinner ink line
  const ghost = { fill: "#FFFFFF", fillOpacity: 0.55, stroke: INK, strokeWidth: line * 0.7, strokeDasharray: "6 5" }; // where a folding digit stood: dashed, half-white so it reads on any backdrop
  const thumb = states[4]; // the thumb is raised last
  return ( // return the hand drawing
    // one group for the hand: marked left or right, flipped sideways when mirrored, round joins and caps
    <g data-hand={mirror ? "right" : "left"} transform={mirror ? "translate(84 0) scale(-1 1)" : undefined} strokeLinejoin="round" strokeLinecap="round">
      {/* the four fingers, drawn first so the palm covers their bases */}
      {FINGERS.map((f, i) => {
        const s = states[i]; // this finger's state
        return ( // return one finger
          // one group per finger, carrying its state for the tests
          <g key={i} data-digit={s}>
            {/* a raised finger stands from its tip down into the palm */}
            {s === "up" && <rect x={f.x - 6.5} y={f.top} width={13} height={62 - f.top} rx={6.5} fill={fill} stroke={INK} strokeWidth={line} />}
            {/* a folding finger: a dashed outline where it stood */}
            {s === "taken" && <rect x={f.x - 6.5} y={f.top} width={13} height={62 - f.top} rx={6.5} {...ghost} />}
            {/* a curled or folding finger shows only its knuckle over the palm */}
            {s !== "up" && <rect x={f.x - 6.5} y={41} width={13} height={21} rx={6.5} fill={fill} stroke={INK} strokeWidth={line} />}
            {/* a nail near the tip of a raised finger (the story hand only) */}
            {s === "up" && !pictorial && <ellipse cx={f.x} cy={f.top + 7} rx={4} ry={4.5} fill={NAIL} />}
            {/* the counted mark on the fingertip (the pictorial hand only) */}
            {pictorial && s !== "down" && <TipDot cx={f.x} cy={f.top + 8} crossed={s === "taken"} />}
          </g>
        );
      })}
      {/* a raised thumb leans out from the side of the palm, drawn before the palm so its base is covered */}
      <g data-digit={thumb} transform="translate(26 80) rotate(-38)">
        {/* a raised thumb: a rounded bar */}
        {thumb === "up" && <rect x={-7} y={-36} width={14} height={42} rx={7} fill={fill} stroke={INK} strokeWidth={line} />}
        {/* a taken thumb: the dashed ghost where it stood */}
        {thumb === "taken" && <rect x={-7} y={-36} width={14} height={42} rx={7} {...ghost} />}
        {/* a nail on a raised thumb (story hand only) */}
        {thumb === "up" && !pictorial && <ellipse cx={0} cy={-29} rx={4} ry={4.5} fill={NAIL} />}
        {/* the counted dot on the thumb tip (pictorial hand only) */}
        {pictorial && thumb !== "down" && <TipDot cx={0} cy={-28} crossed={thumb === "taken"} />}
      </g>
      {/* the palm, with a soft crease across it */}
      <path d="M 24 58 Q 24 50 32 50 L 76 50 Q 84 50 84 58 L 84 84 Q 84 104 62 106 L 46 106 Q 24 104 24 84 Z" fill={fill} stroke={INK} strokeWidth={line} />
      {/* a faint crease line across the palm */}
      <path d="M 44 84 Q 58 90 72 80" fill="none" stroke={INK} strokeWidth={2} opacity={0.35} />
      {/* a curled or folding thumb lies across the palm, drawn over it */}
      {thumb !== "up" && <rect x={-6.5} y={-6.5} width={30} height={13} rx={6.5} transform="translate(32 80) rotate(-14)" fill={fill} stroke={INK} strokeWidth={line} />}
      {/* the glossy highlight on the story hand's palm */}
      {!pictorial && <Gloss cx={40} cy={64} rx={8} ry={4} rotate={-20} />}
    </g>
  );
}

/** Monkey fur and face, matching Beaker's warm orange-brown. */
const FUR = "#D9772F";
const FACE = "#FCE0BE";

/**
 * A little barrel monkey (the toy: monkeys hooked arm in arm). Both arms reach up into a hook over
 * the head, so a column of them reads as a chain; a round head, big shiny eyes, a smile.
 */
export function LittleMonkey({ locked = false }: { locked?: boolean }) {
  return (
    <g opacity={locked ? 0.6 : 1}>
      {/* arms up, meeting in a hook */}
      <path d="M 30 50 C 22 30, 30 8, 50 8 C 70 8, 78 30, 70 50" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d="M 30 50 C 22 30, 30 8, 50 8 C 70 8, 78 30, 70 50" fill="none" stroke={FUR} strokeWidth={8} strokeLinecap="round" />
      {/* body */}
      <ellipse cx={50} cy={78} rx={17} ry={16} fill={FUR} stroke={INK} strokeWidth={OUT} />
      <ellipse cx={50} cy={81} rx={9} ry={9} fill={FACE} />
      {/* ears */}
      <circle cx={30} cy={50} r={8} fill={FACE} stroke={INK} strokeWidth={OUT} />
      <circle cx={70} cy={50} r={8} fill={FACE} stroke={INK} strokeWidth={OUT} />
      {/* head and face */}
      <circle cx={50} cy={52} r={18} fill={FUR} stroke={INK} strokeWidth={OUT} />
      <ellipse cx={50} cy={57} rx={13} ry={11} fill={FACE} />
      <circle cx={44} cy={50} r={4.2} fill={INK} />
      <circle cx={56} cy={50} r={4.2} fill={INK} />
      <circle cx={45.4} cy={48.6} r={1.5} fill="#FFFFFF" />
      <circle cx={57.4} cy={48.6} r={1.5} fill="#FFFFFF" />
      <path d="M 44 60 Q 50 65 56 60" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      <Gloss cx={43} cy={40} rx={7} ry={3.5} rotate={-25} />
    </g>
  );
}

export function PieceArt({
  skin,
  w,
  h,
  locked = false,
  caption,
}: {
  skin: PieceSkin;
  w: number;
  h: number;
  locked?: boolean;
  caption?: string;
}) {
  const r = Math.min(w, h) / 2;
  const square = (children: ReactNode) => (
    <svg
      width={w}
      height={h}
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      style={{ overflow: "visible", display: "block" }}
    >
      {children}
    </svg>
  );
  const pixels = (children: ReactNode) => (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ overflow: "visible", display: "block" }}>
      {children}
    </svg>
  );
  let art: ReactNode;
  switch (skin) {
    case "banana":
      art = square(<Banana locked={locked} />);
      break;
    case "coconut":
      art = square(<Coconut locked={locked} />);
      break;
    case "nut":
      art = square(<Nut />);
      break;
    case "stone":
      art = square(<Stone locked={locked} />); // a locked stone was already on the pan
      break;
    case "bamboo":
      art = pixels(<Bamboo w={w} h={h} />);
      break;
    case "frog":
      art = <GuidePiece animal="rhythm" w={w} h={h} />;
      break;
    case "beaker":
      art = <GuidePiece animal="beaker" w={w} h={h} />;
      break;
    case "beakerhang": // Beaker on the vine: hanging from the knot by his hands
      art = <HangingBeaker w={w} h={h} />;
      break;
    case "monkey":
      art = square(<LittleMonkey locked={locked} />);
      break;
    case "firefly": // Firefly Count's glowing fireflies
      art = square(<Firefly />); // Firefly Count's pieces
      break; // done with this skin
    case "pondfrog": // the little frogs on Zen's log
      art = square(<PondFrog locked={locked} />); // the frogs on Zen's log
      break; // done with this skin
    case "cane": // Bamboo Bundler's loose stick
      art = pixels(<Cane w={w} h={h} />); // Bamboo Bundler: one loose bamboo stick
      break; // done with this skin
    case "bundle": // Bamboo Bundler's tied ten
      art = pixels(<Bundle w={w} h={h} />); // Bamboo Bundler: ten sticks tied with a vine
      break; // done with this skin
    case "mark": // Bamboo Bundler's pictorial loose stick
      // Bamboo Bundler, pictorial: one loose stick drawn as a single upright ink mark
      art = pixels(<line x1={w / 2} y1={2} x2={w / 2} y2={h - 2} stroke={INK} strokeWidth={3.2} strokeLinecap="round" />);
      break; // done with this skin
    case "tiedmarks": // Bamboo Bundler's pictorial tied ten
      art = pixels(<TiedMarks w={w} h={h} />); // Bamboo Bundler, pictorial: ten marks in a loop
      break; // done with this skin
    case "hand": // Five-Finger Facts' counting hand
      // Five-Finger Facts: an open hand, all five fingers up, fitted into the 100-unit box
      art = square(<g transform="translate(10 0) scale(0.9)"><FingerHand raised={5} /></g>);
      break; // done with this skin
    case "dot":
      art = pixels(
        <circle
          cx={w / 2}
          cy={h / 2}
          r={r - 1.5}
          fill={locked ? "#FFFFFF" : PALETTE.sky}
          stroke={INK}
          strokeWidth={2.5}
          strokeDasharray={locked ? "4 3" : undefined}
        />,
      );
      break;
    case "stick":
      art = pixels(
        <g>
          <rect x={1} y={1} width={w - 2} height={h - 2} rx={2} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
          {/* nine notches split the stick into ten ones: the ten is still countable */}
          {Array.from({ length: 9 }, (_, i) => {
            const y = 1 + ((i + 1) * (h - 2)) / 10;
            return <line key={i} x1={1} y1={y} x2={w - 1} y2={y} stroke={INK} strokeWidth={1.2} />;
          })}
        </g>,
      );
      break;
    case "square":
      art = pixels(<rect x={1} y={1} width={w - 2} height={h - 2} rx={1} fill="#FFFFFF" stroke={INK} strokeWidth={2} />);
      break;
    case "pin":
      art = pixels(
        <g>
          <circle cx={w / 2} cy={h / 2} r={r - 1.5} fill={PALETTE.orange} stroke={INK} strokeWidth={2.5} />
          <circle cx={w / 2} cy={h / 2} r={Math.max(2, r * 0.3)} fill={INK} />
        </g>,
      );
      break;
    case "plain":
      art = pixels(<circle cx={w / 2} cy={h / 2} r={r - 1} fill={PALETTE.sky} stroke={INK} strokeWidth={2} />);
      break;
    default: {
      const _exhaustive: never = skin;
      art = _exhaustive;
    }
  }
  if (caption === undefined) return <>{art}</>;
  return (
    <span style={{ position: "relative", display: "block", width: w, height: h }}>
      {art}
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <text
          x={w / 2}
          y={h / 2 + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.max(10, r * 0.9)}
          fontWeight={800}
          fill={INK}
          stroke="#FFFFFF"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {caption}
        </text>
      </svg>
    </span>
  );
}

/** A small drawn prop for a caption or the guide's speech bubble (decorative). */
export function PropIcon({ skin, size = 36 }: { skin: PieceSkin; size?: number }) {
  const thin = skin === "bamboo" || skin === "stick" || skin === "cane" || skin === "mark"; // long thin pieces keep their shape in the icon
  return (
    <span
      aria-hidden="true"
      data-prop={skin}
      style={{ display: "inline-flex", width: size, height: size, alignItems: "center", justifyContent: "center", flexShrink: 0 }}
    >
      {skin === "frog" || skin === "beaker" ? (
        <Character animal={skin === "frog" ? "rhythm" : "beaker"} state="idle" size={size} />
      ) : (
        <PieceArt skin={skin} w={thin ? Math.round(size * 0.3) : size} h={size} />
      )}
    </span>
  );
}

interface SnapArtProps {
  snap: SnapTarget;
  box: { w: number; h: number };
  hot: boolean;
  caption?: string;
  /** Draw the slot as a plain ink outline (the pictorial tier) instead of story art. */
  pictorial?: boolean;
  /** Which place the board is, so the slot is drawn as that place's container. */
  theme?: BoardTheme;
}

/** The warm glow and dashed ring around a slot a piece is about to drop into (a pattern, not colour alone). */
function HotRing({ x, y, w, h, rx }: { x: number; y: number; w: number; h: number; rx: number }) {
  return (
    <g data-hot-ring="">
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={rx + 5} fill={PALETTE.lemon} opacity={0.72} />
      <rect x={x + 1} y={y + 1} width={Math.max(2, w - 2)} height={Math.max(2, h - 2)} rx={Math.max(2, rx - 1)} fill={PALETTE.lemon} fillOpacity={0.16} />
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={rx + 3} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="6 4" />
    </g>
  );
}

/** A knot of leaves on the vine where Beaker can land, and its number under the vine. */
function VineKnot({ x, y, hot, caption }: { x: number; y: number; hot: boolean; caption?: string }) {
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <circle cx={x} cy={y} r={20} fill={PALETTE.lemon} opacity={0.75} />}
      <path d={`M ${x - 13} ${y - 2} q 6 -12 13 -4 q 7 -8 13 4 q -6 9 -13 4 q -7 5 -13 -4 z`} fill="#6FBF4A" stroke={INK} strokeWidth={2} />
      <circle cx={x} cy={y} r={3.5} fill={PALETTE.bark} />
      {caption !== undefined && (
        <text x={x} y={y + 32} textAnchor="middle" style={{ fontSize: readable(18) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {caption}
        </text>
      )}
    </g>
  );
}

/**
 * A flat stepping stone in the stream, one per number, where Beaker can land (Start Here and
 * Coconut Countdown), and its number under it. Seen a little from above: a wide lumpy top face, a
 * darker band of its side under it, a crack and a gloss. Its flat, wide pebble outline is a shape no
 * other slot has (the lily pad has a wedge cut, the knot is leaves, the spring a zigzag). Inputs:
 * the stone's centre in scene px, whether the marker is about to land on it (it glows with the
 * dashed ring, a pattern and not colour alone) and the number under it. Decorative.
 */
function StepStone({ x, y, hot, caption }: { x: number; y: number; hot: boolean; caption?: string }) {
  return ( // return the stepping stone drawing
    // one group for the stone; glowing when the marker is about to land
    <g className={hot ? "slot-hot" : undefined} data-slot-art="stepstone">
      {/* the warm glow under the stone while it is hot */}
      {hot && <ellipse cx={x} cy={y + 2} rx={24} ry={14} fill={PALETTE.lemon} opacity={0.85} />}
      {/* the dashed ring round the glow, so the hot state is a pattern too */}
      {hot && <ellipse cx={x} cy={y + 2} rx={22} ry={12} fill="none" stroke={INK} strokeWidth={2.2} strokeDasharray="5 3" />}
      {/* the stone's side, the darker band under its top face */}
      <path d={`M ${x - 18} ${y} C ${x - 18} ${y + 9}, ${x + 18} ${y + 9}, ${x + 18} ${y} L ${x + 17} ${y + 5} C ${x + 14} ${y + 12}, ${x - 14} ${y + 12}, ${x - 17} ${y + 5} Z`} fill={STONE_SHADE} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      {/* the flat top face, a little lumpy */}
      <path d={`M ${x - 18} ${y} C ${x - 19} ${y - 7}, ${x - 8} ${y - 10}, ${x + 1} ${y - 9} C ${x + 11} ${y - 10}, ${x + 19} ${y - 6}, ${x + 18} ${y} C ${x + 16} ${y + 6}, ${x - 15} ${y + 6}, ${x - 18} ${y} Z`} fill={STONE} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      {/* a crack and a gloss on the top face */}
      <path d={`M ${x + 4} ${y - 7} l -3 4 l 4 3`} fill="none" stroke={STONE_SHADE} strokeWidth={1.6} strokeLinecap="round" />
      <ellipse cx={x - 8} cy={y - 4} rx={5} ry={2} fill="#FFFFFF" opacity={0.55} /* a flat gloss on the top face */ />
      {/* the number under the stone, when it has one */}
      {caption !== undefined && (
        // the caption text: ink with a white halo, at least 16 CSS px on screen
        <text x={x} y={y + 44} textAnchor="middle" style={{ fontSize: readable(18) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {caption /* the stone's number, on the near bank below the water */}
        </text>
      )}
    </g>
  );
}

/** A spring in the bed's edge, one per number, and its number under the bed. */
function BedSpring({ x, y, hot, caption }: { x: number; y: number; hot: boolean; caption?: string }) {
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <circle cx={x} cy={y} r={18} fill={PALETTE.lemon} opacity={0.75} />}
      <path d={`M ${x - 7} ${y - 8} l 14 4 l -14 4 l 14 4`} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      {caption !== undefined && (
        <text x={x} y={y + 34} textAnchor="middle" style={{ fontSize: readable(18) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {caption}
        </text>
      )}
    </g>
  );
}

/** The outline of a lily pad centred on (x, y): a flat round leaf with a wedge cut toward the right. */
function lilyPath(x: number, y: number, rx: number, ry: number): string {
  const a = (16 * Math.PI) / 180;
  const p1 = `${(x + rx * Math.cos(-a)).toFixed(2)} ${(y + ry * Math.sin(-a)).toFixed(2)}`;
  const p2 = `${(x + rx * Math.cos(a)).toFixed(2)} ${(y + ry * Math.sin(a)).toFixed(2)}`;
  return `M ${x + 2} ${y} L ${p1} A ${rx} ${ry} 0 1 0 ${p2} Z`;
}

/** A lily pad on the log, and its number under the log. */
function LilyPad({ x, y, hot, filled, caption }: { x: number; y: number; hot: boolean; filled: boolean; caption?: string }) {
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <ellipse cx={x} cy={y} rx={22} ry={11} fill={PALETTE.lemon} opacity={0.9} />}
      <path
        d={lilyPath(x, y, 17, 8)}
        fill={filled ? PALETTE.turquoise : PALETTE.mint}
        stroke={hot ? INK : PALETTE.canopy}
        strokeWidth={hot ? 3 : 2}
        strokeDasharray={hot ? "5 3" : undefined}
        strokeLinejoin="round"
      />
      <path d={`M ${x - 11} ${y + 1} Q ${x - 4} ${y - 3} ${x + 3} ${y}`} fill="none" stroke={PALETTE.canopy} strokeWidth={1.4} opacity={0.6} />
      {caption !== undefined && (
        <text
          x={x}
          y={y + 42}
          textAnchor="middle"
          style={{ fontSize: readable(19) }}
          fontWeight={900}
          fill={INK}
          stroke="#FFFFFF"
          strokeWidth={4}
          paintOrder="stroke"
        >
          {caption}
        </text>
      )}
    </g>
  );
}

/** A drop slot, drawn in scene coordinates inside the stage's SVG layer. */
export function SnapArt({ snap, box, hot, caption, pictorial = false, theme = "basket" }: SnapArtProps) {
  const { x, y } = snap.pos;
  const filled = snap.occupants.length > 0;
  if (pictorial) return <PictorialSnapArt snap={snap} box={box} hot={hot} caption={caption} theme={theme} />; // in the pictorial tier, draw the ink-outline version of this slot instead

  // Under the Leaf: the leaf itself, a drawn region over the hidden spaces (it takes no piece of its own).
  if (theme === "leaf" && snap.capacity === 0) return <LeafCover x={x} y={y} w={box.w} h={box.h} hot={hot} pictorial={false} />;

  if (snap.accepts.includes("marker")) {
    if (theme === "vines") return <VineKnot x={x} y={y} hot={hot} caption={caption} />;
    if (theme === "bed") return <BedSpring x={x} y={y} hot={hot} caption={caption} />;
    if (theme === "stones" || theme === "palm") return <StepStone x={x} y={y} hot={hot} caption={caption} />; // Start Here and Coconut Countdown: stepping stones
    return <LilyPad x={x} y={y} hot={hot} filled={filled} caption={caption} />;
  }

  const left = x - box.w / 2;
  const top = y - box.h / 2;

  if (snap.capacity > 1) {
    const label =
      caption === undefined ? null : (
        <text x={x} y={top - 10} textAnchor="middle" style={{ fontSize: readable(20) }} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
          {caption}
        </text>
      );
    if (theme === "bundler") return <BundlerZone snap={snap} left={left} top={top} box={box} hot={hot} filled={filled} label={label} />; // Bamboo Bundler's rack, tie ring and loose pile
    if (theme === "river") {
      // The space above the woven pan where the stones pile: a soft dashed outline, so the pan
      // itself stays the thing the child sees.
      return (
        <g className={hot ? "slot-hot" : undefined}>
          {hot && <HotRing x={left} y={top} w={box.w} h={box.h} rx={18} />}
          <rect
            x={left}
            y={top}
            width={box.w}
            height={box.h}
            rx={18}
            fill="#FFFFFF"
            fillOpacity={0.35}
            stroke={INK}
            strokeOpacity={0.45}
            strokeWidth={2}
            strokeDasharray="8 7"
          />
          {label}
        </g>
      );
    }
    // Tower Cliffs: the tens rest on a bamboo mat, the ones in a wooden nut bowl.
    const bowl = box.w < 120;
    return (
      <g className={hot ? "slot-hot" : undefined}>
        {hot && <HotRing x={left} y={top} w={box.w} h={box.h} rx={18} />}
        <rect
          x={left}
          y={top}
          width={box.w}
          height={box.h}
          rx={18}
          fill={bowl ? "#FBE7CF" : "#F2FBF5"}
          stroke={PALETTE.bark}
          strokeWidth={3}
          strokeDasharray={filled ? undefined : "10 7"}
        />
        {bowl ? (
          <path
            d={`M ${left + 8} ${top + box.h - 34} Q ${x} ${top + box.h + 4} ${left + box.w - 8} ${top + box.h - 34}`}
            fill="none"
            stroke={PALETTE.bark}
            strokeWidth={3}
            opacity={0.35}
          />
        ) : (
          <g stroke={PALETTE.turquoise} strokeWidth={2} opacity={0.35}>
            {Array.from({ length: Math.max(0, Math.floor((box.w - 16) / 26)) }, (_, i) => (
              <line key={i} x1={left + 20 + i * 26} y1={top + 8} x2={left + 20 + i * 26} y2={top + box.h - 8} />
            ))}
          </g>
        )}
        {label}
      </g>
    );
  }

  if (theme === "chain") {
    // Barrel of Monkeys: a ring on the branch's chain where the next monkey hooks on.
    return (
      <g className={hot ? "slot-hot" : undefined}>
        {hot && <HotRing x={left + 6} y={top + 6} w={box.w - 12} h={box.h - 12} rx={box.w / 2} />}
        <circle cx={x} cy={y} r={Math.min(box.w, box.h) / 2 - 8} fill="#FFF4D6" fillOpacity={0.55} stroke={PALETTE.bark} strokeWidth={2.6} strokeDasharray={filled ? undefined : "6 5"} />
        {caption !== undefined && (
          <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" style={{ fontSize: readable(14) }} fontWeight={800} fill={INK}>
            {caption}
          </text>
        )}
      </g>
    );
  }

  if (theme === "log") { // Zen's log slot
    // Zen's log: a round sitting spot worn into the bark, with the wood's growth rings showing.
    const rr = Math.min(box.w, box.h) / 2 - 5; // the spot's radius inside the cell
    return ( // return the sitting spot
      // one group for the spot; glowing while a piece is about to drop
      <g className={hot ? "slot-hot" : undefined}>
        {/* the dashed ring round the spot while it is hot */}
        {hot && <HotRing x={x - rr - 2} y={y - rr - 2} w={(rr + 2) * 2} h={(rr + 2) * 2} rx={rr + 2} />}
        {/* the cut wood of the spot, dashed round its edge while it is empty */}
        <circle cx={x} cy={y} r={rr} fill="#F2D3A6" stroke={PALETTE.bark} strokeWidth={2.6} strokeDasharray={filled ? undefined : "6 5"} />
        {/* two growth rings, so the spot reads as wood and not as a hole */}
        <circle cx={x} cy={y} r={rr * 0.62} fill="none" stroke={PALETTE.bark} strokeWidth={1.4} opacity={0.35} />
        {/* the inner growth ring, smaller than the first */}
        <circle cx={x} cy={y} r={rr * 0.3} fill="none" stroke={PALETTE.bark} strokeWidth={1.4} opacity={0.35} />
        {/* the number under the spot, when it has one */}
        {caption !== undefined && (
          // the caption text, centred under the spot
          <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" style={{ fontSize: readable(14) }} fontWeight={800} fill={INK}>
            {/* the spot's number */}
            {caption}
          </text>
        )}
      </g>
    );
  }

  if (theme === "jar") { // Firefly Count's jar slot
    // Firefly Count: a little glass nook in the jar; it glows warm once a firefly is in it.
    const inset = 4; // a gap to the jar's glass between nooks
    return ( // return the glass nook
      // one group for the nook; glowing while a piece is about to drop
      <g className={hot ? "slot-hot" : undefined}>
        {/* the dashed ring round the nook while it is hot */}
        {hot && <HotRing x={left + inset} y={top + inset} w={box.w - inset * 2} h={box.h - inset * 2} rx={16} />}
        {/* the nook: pale glass, dashed while empty */}
        <rect
          x={left + inset} // left edge of the nook, inset from its cell
          y={top + inset} // top edge of the nook, inset from its cell
          width={box.w - inset * 2} // width of the nook: the cell less the inset on both sides
          height={box.h - inset * 2} // height of the nook: the cell less the inset above and below
          rx={16} // rounded corners
          fill={filled ? "#FFF6B8" : "#F3FAFF"} // warm yellow once a firefly is in it, pale glass while empty
          stroke="#4F7F99" // a blue-grey glass edge
          strokeWidth={2.4} // edge line width
          strokeDasharray={filled ? undefined : "6 5"} // dashed while the nook is empty
        // end of the nook rectangle
        />
        {/* a glint on the glass */}
        <path d={`M ${left + 12} ${top + 14} q 4 -4 10 -4`} fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
        {/* the number under the nook, when it has one */}
        {caption !== undefined && (
          // the caption text, centred under the nook
          <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" style={{ fontSize: readable(14) }} fontWeight={800} fill={INK}>
            {/* the nook's number */}
            {caption}
          </text>
        )}
      </g>
    );
  }

  if (theme === "shells") { // Coconut Spill's shell slot
    // Coconut Spill: a round hollow worn into the white flesh of Zen's coconut shell.
    const rr = Math.min(box.w, box.h) / 2 - 4; // the hollow's radius inside the cell
    return ( // return the hollow
      // one group for the hollow; glowing while a piece is about to drop
      <g className={hot ? "slot-hot" : undefined}>
        {/* the dashed ring round the hollow while it is hot */}
        {hot && <HotRing x={x - rr - 2} y={y - rr - 2} w={(rr + 2) * 2} h={(rr + 2) * 2} rx={rr + 2} />}
        {/* the hollow in the shell's flesh, dashed round its edge while it is empty */}
        <circle cx={x} cy={y} r={rr} fill={SHELL_FLESH} stroke={SHELL_RIM} strokeWidth={2.6} strokeDasharray={filled ? undefined : "6 5"} />
        {/* a soft shadow in the hollow's lower half, so it reads as a dip and not a dot */}
        <path d={`M ${x - rr * 0.7} ${y + rr * 0.2} Q ${x} ${y + rr * 0.9} ${x + rr * 0.7} ${y + rr * 0.2}`} fill="none" stroke={PALETTE.bark} strokeWidth={3} opacity={0.12} />
        {/* the number under the hollow, when it has one */}
        {caption !== undefined && (
          // the caption text, centred under the hollow
          <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" style={{ fontSize: readable(14) }} fontWeight={800} fill={INK}>
            {/* the hollow's number */}
            {caption}
          </text>
        )}
      </g>
    );
  }

  // One cell: a woven pocket in Beaker's basket, a crate box on Tower Cliffs, a shell cup on the raft.
  const inset = 3;
  const cx = left + inset;
  const cy = top + inset;
  const cw = box.w - inset * 2;
  const ch = box.h - inset * 2;
  const cell =
    theme === "crate"
      ? { fill: "#FBE3C6", rx: 8 }
      : theme === "raft"
        ? { fill: "#FFF1DD", rx: Math.min(cw, ch) / 2 }
        : { fill: "#FFF4D6", rx: 14 };
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {hot && <HotRing x={cx} y={cy} w={cw} h={ch} rx={cell.rx} />}
      <rect
        x={cx}
        y={cy}
        width={cw}
        height={ch}
        rx={cell.rx}
        fill={cell.fill}
        stroke={PALETTE.bark}
        strokeWidth={2.6}
        strokeDasharray={filled ? undefined : "6 5"}
      />
      {/* top inner specular lip and soft bottom shadow so the pocket reads as a tactile hollow */}
      <rect x={cx + 6} y={cy + 3} width={Math.max(4, cw - 12)} height={3} rx={1.5} fill="#FFFFFF" opacity={filled ? 0.82 : 0.45} />
      <rect x={cx + 5} y={cy + ch * 0.58} width={cw - 10} height={ch * 0.28} rx={Math.min(cell.rx, 10)} fill={PALETTE.bark} opacity={0.09} />
      {caption !== undefined && (
        <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" style={{ fontSize: readable(14) }} fontWeight={800} fill={INK}>
          {caption}
        </text>
      )}
    </g>
  );
}

/**
 * Bamboo Bundler's three zones in story art, each its own shape: the Bundles rack (a bamboo frame
 * with two cross poles the bundles stand on), the tie ring (a loop of vine with two leaves, where
 * ten sticks are tied) and the loose pile (a patch of forest floor with fallen leaves). Each is dashed
 * round its edge while empty, as every Tower Cliffs zone is. Inputs: the zone, its top-left corner
 * and box in scene px, whether a piece is about to drop in (the dashed lemon ring, a pattern and
 * not colour alone), whether anything is in it, and its caption. Decorative (the stage's SVG layer
 * is aria-hidden; the slot's region carries its name and how full it is).
 */
function BundlerZone({
  snap, // the snap target this zone is drawn for
  left, // left edge of the zone in scene px
  top, // top edge of the zone in scene px
  box, // the zone's width and height in scene px
  hot, // whether a piece is about to drop in
  filled, // whether anything is already in the zone
  label, // the zone's caption, already built by the caller
}: { // the props' types follow
  snap: SnapTarget; // the snap target the zone belongs to
  left: number; // left edge in scene px
  top: number; // top edge in scene px
  box: { w: number; h: number }; // box width and height in scene px
  hot: boolean; // true while a piece is about to drop in
  filled: boolean; // true when something is already in the zone
  label: ReactNode; // the caption element to draw over the zone
}) { // end of the props; the body follows
  const dash = filled ? undefined : "10 7"; // dashed while empty
  if (snap.accepts.includes("rod")) { // the Bundles rack takes rods (tied tens)
    // The Bundles rack: a pale frame with two bamboo poles across it, the lower one near the foot.
    const poles = [top + box.h * 0.55, top + box.h - 14]; // where the two poles cross
    return ( // return the rack
      // one group for the rack; glowing while a piece is about to drop
      <g className={hot ? "slot-hot" : undefined}>
        {/* the dashed ring round the rack while it is hot */}
        {hot && <HotRing x={left} y={top} w={box.w} h={box.h} rx={18} />}
        {/* the pale rack frame, dashed while empty */}
        <rect x={left} y={top} width={box.w} height={box.h} rx={18} fill="#F2FBF5" stroke={PALETTE.bark} strokeWidth={3} strokeDasharray={dash} />
        {/* the two bamboo poles the bundles stand on */}
        {poles.map((py) => (
          // one pole: a thin mint bar across the frame
          <rect key={py} x={left + 10} y={py - 4} width={box.w - 20} height={8} rx={4} fill={PALETTE.mint} stroke={INK} strokeWidth={1.6} opacity={0.75} />
        ))}
        {/* the rack's caption */}
        {label}
      </g>
    );
  }
  if (snap.capacity === 10) { // the tie ring holds ten sticks
    // The tie ring: a loop of vine, two leaves on it, round where ten sticks stand.
    const cx = left + box.w / 2; // the ring's centre
    const cy = top + box.h / 2; // the ring's vertical centre
    return ( // return the tie ring
      // one group for the ring; glowing while a piece is about to drop
      <g className={hot ? "slot-hot" : undefined}>
        {/* the dashed ring round the zone while it is hot */}
        {hot && <HotRing x={left} y={top} w={box.w} h={box.h} rx={box.h / 2} />}
        {/* the space inside the loop */}
        <ellipse cx={cx} cy={cy} rx={box.w / 2} ry={box.h / 2} fill="#FFF8E6" />
        {/* the vine itself: a thick bark line with an ink edge, dashed while empty */}
        <ellipse cx={cx} cy={cy} rx={box.w / 2} ry={box.h / 2} fill="none" stroke={INK} strokeWidth={6.5} strokeDasharray={dash} />
        {/* the vine's bark-brown core, laid over its ink edge */}
        <ellipse cx={cx} cy={cy} rx={box.w / 2} ry={box.h / 2} fill="none" stroke={PALETTE.bark} strokeWidth={4} strokeDasharray={dash} />
        {/* two leaves growing from the vine, at the top left and the bottom right */}
        <path d={`M ${left + box.w * 0.22} ${top + 4} q 10 -14 22 -6 q -10 10 -22 6 z`} fill={PALETTE.canopy} stroke={INK} strokeWidth={1.4} />
        {/* the second leaf, at the bottom right */}
        <path d={`M ${left + box.w * 0.78} ${top + box.h - 4} q -10 14 -22 6 q 10 -10 22 -6 z`} fill={PALETTE.canopy} stroke={INK} strokeWidth={1.4} />
        {/* the ring's caption */}
        {label}
      </g>
    );
  }
  // The loose pile: a patch of forest floor with a few fallen leaves on it.
  return (
    // one group for the loose pile; glowing while a piece is about to drop
    <g className={hot ? "slot-hot" : undefined}>
      {/* the dashed ring round the pile while it is hot */}
      {hot && <HotRing x={left} y={top} w={box.w} h={box.h} rx={18} />}
      {/* the patch of forest floor, dashed while empty */}
      <rect x={left} y={top} width={box.w} height={box.h} rx={18} fill="#F6E7D2" stroke={PALETTE.bark} strokeWidth={3} strokeDasharray={dash} />
      {/* three fallen leaves on the patch */}
      {[0.15, 0.5, 0.83].map((f, i) => (
        <ellipse // one fallen leaf
          key={f} // React key: the leaf's position along the patch
          cx={left + box.w * f} // spread along the patch
          cy={top + box.h * (i % 2 === 0 ? 0.3 : 0.72)} // high, low, high
          rx={9} // a small leaf
          ry={4} // a thin leaf
          transform={`rotate(${i % 2 === 0 ? -25 : 20} ${left + box.w * f} ${top + box.h * (i % 2 === 0 ? 0.3 : 0.72)})`} // fallen at an angle
          fill={PALETTE.canopy} // leaf green
          opacity={0.3} // faint: scenery under the sticks
        />
      ))}
      {/* the pile's caption */}
      {label}
    </g>
  );
}

/** A drop slot in the pictorial tier: thin ink lines on white, a tick mark on a number line. */
function PictorialSnapArt({
  snap,
  box,
  hot,
  caption,
  theme, // which board the slot belongs to
}: {
  snap: SnapTarget;
  box: { w: number; h: number };
  hot: boolean;
  caption?: string;
  /** Which board the slot belongs to; only Under the Leaf's leaf is drawn differently here. */
  theme?: BoardTheme;
}) {
  const { x, y } = snap.pos;
  const filled = snap.occupants.length > 0;
  const strokeWidth = hot ? 4 : 2;

  // Under the Leaf: the leaf drawn as an ink outline over the hidden spaces.
  if (theme === "leaf" && snap.capacity === 0) return <LeafCover x={x} y={y} w={box.w} h={box.h} hot={hot} pictorial />;

  if (snap.accepts.includes("marker")) {
    return (
      <g className={hot ? "slot-hot" : undefined}>
        {hot && <circle cx={x} cy={y} r={14} fill={PALETTE.lemon} opacity={0.85} />}
        <line x1={x} y1={y - 12} x2={x} y2={y + 12} stroke={INK} strokeWidth={hot ? 4 : 2.5} strokeLinecap="round" />
        {caption !== undefined && (
          <text x={x} y={y + 30} textAnchor="middle" style={{ fontSize: readable(17) }} fontWeight={800} fill={INK}>
            {caption}
          </text>
        )}
      </g>
    );
  }

  const zone = snap.capacity > 1;
  const ring = theme === "bundler" && snap.capacity === 10 && snap.accepts.includes("unit"); // Bamboo Bundler's tie ring, drawn as an ink loop
  return (
    <g className={hot ? "slot-hot" : undefined}>
      {/* the tie ring when the zone is Bamboo Bundler's ring, otherwise the plain rectangle */}
      {ring ? (
        // the tie ring in ink: a loop, a different shape from the rectangular zones beside it
        <ellipse
          cx={x} // centred on the ring
          cy={y} // centred on the ring (vertically)
          rx={box.w / 2} // as wide as the ten marks it ties
          ry={box.h / 2} // as tall as one mark
          fill={hot ? "#FFFBD6" : "#ffffff"} // the drop glow, as every pictorial zone has
          stroke={INK} // ink line
          strokeWidth={strokeWidth} // thicker while a mark is about to drop in
          strokeDasharray={filled ? undefined : "6 5"} // dashed while empty
        />
      ) : ( // otherwise draw the ink rectangle
      <rect
        x={x - box.w / 2 + (zone ? 0 : 2)}
        y={y - box.h / 2 + (zone ? 0 : 2)}
        width={box.w - (zone ? 0 : 4)}
        height={box.h - (zone ? 0 : 4)}
        rx={zone ? 8 : 4}
        fill={hot ? "#FFFBD6" : "#ffffff"}
        stroke={INK}
        strokeWidth={strokeWidth}
        strokeDasharray={filled ? undefined : "6 5"}
      />
      ) /* every other zone and slot: the ink rectangle */}
      {caption !== undefined && (
        <text
          x={x}
          y={zone ? y - box.h / 2 - 8 : y + box.h / 2 + 16}
          textAnchor="middle"
          style={{ fontSize: readable(zone ? 16 : 14) }}
          fontWeight={800}
          fill={INK}
        >
          {caption}
        </text>
      )}
    </g>
  );
}

/**
 * Under the Leaf's leaf: one big jungle leaf lying over the spaces the hidden bananas go in, with a
 * midrib, veins, a stem and a gloss (story art), or the same outline in ink line (pictorial). It is
 * drawn a little larger than its box so it covers the spaces under it, and the same size for every
 * item with the same whole. Inputs: the leaf's centre and box in scene px, whether a piece is about
 * to drop under it (it glows with the dashed ring, a pattern and not colour alone) and the tier.
 * Decorative: the stage's SVG layer is aria-hidden.
 */
export function LeafCover({ x, y, w, h, hot, pictorial }: { x: number; y: number; w: number; h: number; hot: boolean; pictorial: boolean }) {
  const x0 = x - w / 2 - 10; // where the stem joins the leaf (its left end)
  const x1 = x + w / 2 + 26; // the leaf's tip (its right end)
  const hh = (h / 2 + 8) / 0.83; // the curve's reach: the leaf's half-height comes out at about h/2 + 8
  const c2 = x1 - w * 0.25; // the second control point's x, so the leaf is broad near the stem
  // The outline: two curves from the stem to the tip and back, like a leaf lying on the ground.
  const outline = `M ${x0} ${y} C ${x0} ${y - hh * 1.25} ${c2} ${y - hh * 0.95} ${x1} ${y} C ${c2} ${y + hh * 0.95} ${x0} ${y + hh * 1.25} ${x0} ${y} Z`;
  const veins = Math.max(2, Math.floor(w / 62)); // a pair of veins about every 62 px
  const stroke = pictorial ? 2.5 : 4; // the ink line: thin for the drawing, the jungle weight for the story leaf
  const clipId = `leaf-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`; // a page-unique id for the clip that keeps the veins inside the leaf
  return ( // return the leaf
    // one group for the leaf; glowing while a piece is about to drop
    <g data-board="leaf" className={hot ? "slot-hot" : undefined}>
      {/* the dashed ring round the leaf's box while it is hot */}
      {hot && <HotRing x={x - w / 2} y={y - h / 2} w={w} h={h} rx={28} />}
      {/* the leaf's shadow on the ground (story art only) */}
      {!pictorial && <path d={outline} fill={INK} opacity={0.16} transform="translate(0 5)" />}
      {/* the leaf */}
      <path d={outline} fill={pictorial ? (hot ? "#FFFBD6" : "#FFFFFF") : LEAF} stroke={INK} strokeWidth={stroke} strokeLinejoin="round" />
      {/* the stem, out to the left */}
      <path d={`M ${x0} ${y} q -12 4 -20 14`} fill="none" stroke={pictorial ? INK : PALETTE.canopy} strokeWidth={stroke} strokeLinecap="round" />
      {/* the midrib down the middle, between the two rows of spaces */}
      <path d={`M ${x0 + 4} ${y} Q ${x} ${y - 6} ${x1 - 10} ${y}`} fill="none" stroke={pictorial ? INK : PALETTE.canopy} strokeWidth={pictorial ? 1.6 : 3} strokeLinecap="round" opacity={pictorial ? 0.7 : 0.75} />
      {/* the leaf's own shape, used to clip the veins so none runs past its edge near the tip */}
      <clipPath id={clipId}>
        {/* the clip shape: the leaf outline itself */}
        <path d={outline} />
      </clipPath>
      {/* the veins, a pair on each side of the midrib */}
      <g clipPath={`url(#${clipId})`} stroke={pictorial ? INK : PALETTE.canopy} strokeWidth={pictorial ? 1.2 : 2.2} strokeLinecap="round" fill="none" opacity={pictorial ? 0.45 : 0.5}>
        {/* one pair of veins for each step along the midrib */}
        {Array.from({ length: veins }, (_, i) => {
          const vx = x0 + 34 + (i * (x1 - x0 - 80)) / Math.max(1, veins - 1); // where the vein leaves the midrib
          const reach = h * 0.42; // how far up or down the vein runs
          // one vein pair: a curve up and a curve down from the midrib at this position
          return <path key={i} d={`M ${vx} ${y - 2} q 14 -${reach * 0.5} 30 -${reach} M ${vx} ${y + 2} q 14 ${reach * 0.5} 30 ${reach}`} />;
        })}
      </g>
      {/* the gloss on the story leaf */}
      {!pictorial && <Gloss cx={x0 + w * 0.3} cy={y - h * 0.32} rx={w * 0.12} ry={6} rotate={-8} />}
    </g>
  );
}

/**
 * One of Zen's coconut shells (Coconut Spill): half a coconut, its brown hairy husk round the outside
 * and its white flesh inside, where the coconuts sit in round hollows (story art); or a plain ink
 * outline (pictorial). Input: the shell's box in scene px. A distinct shape from the raft, the basket
 * and the log. Decorative.
 */
export function CoconutShell({ x, y, w, h, pictorial }: { x: number; y: number; w: number; h: number; pictorial: boolean }) {
  const rx = Math.min(h / 2.3, w / 2); // the shell is rounded like the inside of a bowl
  if (pictorial) { // the pictorial tier draws a plain rectangle
    // The same shell as an ink drawing.
    return <rect data-board="shell" x={x} y={y} width={w} height={h} rx={rx} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />;
  }
  const fibres = Math.max(3, Math.floor((w + h) / 26)); // husk fibres round the rim
  return ( // return the story-art shell
    // one group for the shell
    <g data-board="shell">
      {/* the shell's shadow */}
      <rect x={x} y={y + 5} width={w} height={h} rx={rx} fill={INK} opacity={0.18} />
      {/* the husk */}
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={PALETTE.bark} stroke={INK} strokeWidth={4} />
      {/* the hairy fibres on the husk, along the top and bottom of the rim */}
      <g stroke={HUSK} strokeWidth={2.4} strokeLinecap="round" opacity={0.8}>
        {/* one fibre for each step along the rim */}
        {Array.from({ length: fibres }, (_, i) => {
          const fx = x + rx * 0.6 + (i * (w - rx * 1.2)) / Math.max(1, fibres - 1); // spread along the shell
          const top = i % 2 === 0; // alternate the top and bottom of the rim
          // one short fibre on the top edge or the bottom edge, slanting right
          return <line key={i} x1={fx} y1={top ? y + 2 : y + h - 2} x2={fx + 5} y2={top ? y + 7 : y + h - 7} />;
        })}
      </g>
      {/* the white flesh inside */}
      <rect x={x + 7} y={y + 7} width={w - 14} height={h - 14} rx={Math.max(4, rx - 7)} fill={SHELL_FLESH} stroke={SHELL_RIM} strokeWidth={2} />
      {/* a gloss on the husk's upper left */}
      <Gloss cx={x + w * 0.3} cy={y + 14} rx={Math.min(18, w * 0.18)} ry={3.5} rotate={-4} />
    </g>
  );
}

/**
 * The basket on Under the Leaf drawn as an ink outline with a handle (the pictorial basket; the story
 * tier uses the woven `BasketFrame`). Input: the basket's box in scene px. Decorative.
 */
export function PictorialBasket({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return ( // return the basket outline
    // one group for the basket
    <g data-board="basket">
      {/* the handle over the top */}
      <path d={`M ${x + w * 0.28} ${y} Q ${x + w / 2} ${y - 16} ${x + w * 0.72} ${y}`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      {/* the basket */}
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
    </g>
  );
}

/**
 * The "8 in all" line over a two-part make-ten board: how many there are altogether, so the whole
 * stays on screen after the guide has said it. Inputs: the line's centre in scene px and the whole.
 * Ink text with a white halo, at least 16 CSS px on screen (`readable`). Decorative: the guide's ask
 * and the board's label carry it for a screen reader.
 */
export function WholeSign({ x, y, whole }: { x: number; y: number; whole: number }) {
  return ( // return the sign text
    // the text element: ink with a white halo
    <text
      data-board="whole-sign" // marks the element for tests
      x={x} // the line's centre, horizontally
      y={y} // the line's centre, vertically
      textAnchor="middle" // centre the text on x
      dominantBaseline="middle" // centre the text on y
      style={{ fontSize: readable(22) }} // 22 px in the scene, never under 16 CSS px on screen
      fontWeight={900} // heavy weight
      fill={INK} // ink fill
      stroke="#FFFFFF" // white halo outline
      strokeWidth={5} // halo width
      paintOrder="stroke" // draw the halo behind the ink
    >
      {/* the whole, then the words in all */}
      {whole} in all
    </text>
  );
}

/** The pale plank of Number Showdown's wooden number sign, and the darker lines of its grain. */
const SIGN_WOOD = "#F6DDB0";
const SIGN_GRAIN = "#D9B47E"; // the darker colour of the plank's wood grain lines

/**
 * Number Showdown's number sign (Banana Grove): a pale wooden plank hung from a branch on two vine
 * ropes, with a banana leaf tucked on its top corner. It is the background of a numeral card: the
 * numeral itself is written over it as text (`Counters`), large, in the app font. A distinct SHAPE
 * from a banana bunch: a hanging board with ropes, not a cluster of fruit. Inputs: the drawing's
 * width and height in px. Decorative (aria-hidden): the card's button carries the numeral's name.
 */
export function NumberSignArt({ w, h }: { w: number; h: number }) {
  return ( // return the sign drawing
    // the sign's svg: stretched to the requested size, hidden from screen readers
    <svg data-art="number-sign" width={w} height={h} viewBox="0 0 100 110" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {/* the branch the sign hangs from, across the top */}
      <path d="M 4 9 C 30 4, 70 4, 96 9" fill="none" stroke={PALETTE.bark} strokeWidth={6} strokeLinecap="round" />
      {/* the branch's ink edge over its bark core */}
      <path d="M 4 9 C 30 4, 70 4, 96 9" fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
      {/* two vine ropes from the branch down to the plank */}
      <path d="M 24 8 L 22 24" stroke={PALETTE.canopy} strokeWidth={3.4} strokeLinecap="round" />
      {/* the second rope, on the right */}
      <path d="M 76 8 L 78 24" stroke={PALETTE.canopy} strokeWidth={3.4} strokeLinecap="round" />
      {/* the plank: one ink outline, pale wood */}
      <rect x={6} y={22} width={88} height={84} rx={14} fill={SIGN_WOOD} stroke={INK} strokeWidth={OUT * 0.7} />
      {/* the wood grain: three soft lines that stay clear of the numeral's middle */}
      <g stroke={SIGN_GRAIN} strokeWidth={2} fill="none" strokeLinecap="round">
        {/* the first grain line, upper left */}
        <path d="M 14 34 C 30 31, 44 36, 58 33" />
        {/* the second grain line, lower right */}
        <path d="M 52 98 C 64 95, 76 99, 86 96" />
        {/* the third grain line, lower left */}
        <path d="M 14 92 C 20 90, 26 92, 30 91" />
      </g>
      {/* the knots where the ropes are tied on */}
      <circle cx={22} cy={26} r={3.2} fill={PALETTE.canopy} stroke={INK} strokeWidth={1.4} />
      {/* the right rope knot */}
      <circle cx={78} cy={26} r={3.2} fill={PALETTE.canopy} stroke={INK} strokeWidth={1.4} />
      {/* a banana leaf tucked on the top right corner */}
      <path d="M 70 22 C 80 10, 96 12, 98 20 C 90 24, 80 26, 70 22 Z" fill={PALETTE.canopy} stroke={INK} strokeWidth={1.6} />
      {/* the leaf's midrib in mint */}
      <path d="M 72 22 C 80 18, 90 17, 97 19" fill="none" stroke={PALETTE.mint} strokeWidth={1.2} />
      {/* the glossy highlight on the plank's top left, as on every piece */}
      <Gloss cx={22} cy={40} rx={10} ry={4} rotate={-12} />
    </svg>
  );
}
