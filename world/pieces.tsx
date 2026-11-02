/**
 * The small shared pieces of the World's screens (design: `docs/product/world-design.md` §4):
 *
 * - `SubjectIcon` and `SubjectBadge`: number blocks, an open book or a magnifying glass, with the word and
 *   the subject's Okabe-Ito colour, so the meaning never rests on colour alone.
 * - `HostFace`: a land's host or an area's guide, as its sprite when it is drawn, else a lettered disc.
 * - `AreaDot`: one area's progress as a shape: a ring, a half-filled ring or a star.
 * - `PaintbrushMark`: the "being painted" sign on a land that has nothing to play yet (never a padlock).
 * - `GlobeButton`: the button that opens the World map, the same everywhere (56 px, top-left corner).
 * - `BiomePainting`: a small painted scene for each land, drawn in Okabe-Ito tints from its palette words.
 *
 * Every picture here is decorative (`aria-hidden`); the buttons that hold them carry the words.
 */

import type { ReactNode } from "react";
import { Character } from "../game/characters";
import type { AnimalId } from "../game/characters/types";
import { SUBJECT_LOOK, type Subject } from "./graph";
import type { AreaDot as AreaDotState } from "./state";

/** The Okabe-Ito colours (Okabe and Ito, 2008), the only hues the World paints with. */
export const OKABE_ITO = {
  black: "#000000", // black
  orange: "#E69F00", // orange
  sky: "#56B4E9", // sky blue
  green: "#009E73", // bluish green
  yellow: "#F0E442", // yellow
  blue: "#0072B2", // blue
  vermillion: "#D55E00", // vermillion
  purple: "#CC79A7", // reddish purple
} as const;

/** The app's dark ink for outlines and words (game/palette.ts PALETTE.ink). */
const INK = "#2B2340"; // dark purple-grey ink, the outline colour of every jungle piece

/**
 * An Okabe-Ito colour mixed toward white, for soft scenery. Inputs: a #RRGGBB colour and how much white
 * to mix in (0 = the colour, 1 = white). Returns the mixed #RRGGBB colour. Changes nothing.
 */
export function tint(hex: string, white: number): string {
  const channel = (i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16); // one of red, green, blue, 0-255
  const mix = (c: number) => Math.round(c + (255 - c) * white); // move the channel toward 255 by the share given
  return `#${[0, 1, 2].map((i) => mix(channel(i)).toString(16).padStart(2, "0")).join("")}`; // back to #RRGGBB
}

/**
 * The subject's picture: stacked number blocks (Math), an open book (Reading) or a magnifying glass
 * (Science). Inputs: the subject and the size in CSS px. Returns a decorative SVG.
 */
export function SubjectIcon({ subject, size = 20 }: { subject: Subject; size?: number }) {
  const colour = SUBJECT_LOOK[subject].colour; // the subject's Okabe-Ito colour
  return (
    // A 24-unit square drawing, scaled to the size asked for.
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-icon={SUBJECT_LOOK[subject].icon}>
      {subject === "math" && (
        // Three number blocks: two side by side with one on top.
        <g stroke={INK} strokeWidth={1.6} strokeLinejoin="round">
          <rect x={2.5} y={12.5} width={9} height={9} rx={1.5} fill={colour} /> {/* bottom-left block */}
          <rect x={12.5} y={12.5} width={9} height={9} rx={1.5} fill={tint(colour, 0.45)} /> {/* bottom-right block, lighter */}
          <rect x={7.5} y={2.5} width={9} height={9} rx={1.5} fill={tint(colour, 0.2)} /> {/* the block on top */}
        </g>
      )}
      {subject === "reading" && (
        // An open book: two pages meeting at the spine, with lines of words.
        <g stroke={INK} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 6 C9 4 5 4 2.5 5 V19 C5 18 9 18 12 20 Z" fill={colour} /> {/* left page */}
          <path d="M12 6 C15 4 19 4 21.5 5 V19 C19 18 15 18 12 20 Z" fill={tint(colour, 0.4)} /> {/* right page, lighter */}
          <path d="M5 9 H9 M5 12 H9 M15 9 H19 M15 12 H19" fill="none" /> {/* lines of words */}
        </g>
      )}
      {subject === "science" && (
        // A magnifying glass: a round lens and a handle.
        <g stroke={INK} strokeWidth={1.8} strokeLinecap="round">
          <path d="M14.5 14.5 L21 21" strokeWidth={3.2} /> {/* the handle */}
          <circle cx={9.5} cy={9.5} r={6.5} fill={tint(colour, 0.55)} /> {/* the lens */}
          <circle cx={9.5} cy={9.5} r={6.5} fill="none" stroke={colour} strokeWidth={2.2} /> {/* the coloured rim */}
        </g>
      )}
    </svg>
  );
}

/**
 * A subject badge: the icon, the word and the subject's colour as the badge's edge.
 * Inputs: the subject, whether to show the word (`compact` hides it), and an icon size. Returns the badge.
 */
export function SubjectBadge({ subject, compact = false, size = 18, testId }: { subject: Subject; compact?: boolean; size?: number; testId?: string }) {
  const look = SUBJECT_LOOK[subject]; // word, icon and colour
  return (
    // A white pill with a thick edge in the subject's colour; the icon and the word carry the meaning.
    <span
      data-testid={testId}
      data-subject={subject}
      className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 bg-white px-1.5 py-px text-xs font-black uppercase tracking-wide text-jg-ink"
      style={{ borderColor: look.colour }} // the colour reinforces, never replaces, the icon and word
    >
      <SubjectIcon subject={subject} size={size} /> {/* the subject's picture */}
      {!compact && <span>{look.word}</span>} {/* the subject's word */}
    </span>
  );
}

/**
 * A host's or a guide's face. Inputs: the full name, the sprite when the animal is drawn, the size in CSS px,
 * and motion flags. Returns the animal's idle sprite, or a disc with the first letter of its name.
 */
export function HostFace({ name, sprite, size, calm = false, reducedMotion = true }: { name: string; sprite?: AnimalId; size: number; calm?: boolean; reducedMotion?: boolean }) {
  if (sprite) {
    // The drawn animal, standing still unless motion is allowed.
    return (
      <span aria-hidden="true" className="block shrink-0" style={{ width: size, height: size }}>
        <Character animal={sprite} state="idle" size={size} calm={calm} reducedMotion={reducedMotion} /> {/* the cast sprite */}
      </span>
    );
  }
  return (
    // Not drawn yet: a round white disc with the animal's initial, like a name tag.
    <span
      aria-hidden="true"
      data-testid="lettered-face"
      className="flex shrink-0 items-center justify-center rounded-full border-2 border-jg-ink bg-white font-black text-jg-ink"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }} // the letter fills half the disc
    >
      {name.charAt(0)} {/* the first letter of the name */}
    </span>
  );
}

/**
 * One area's dot. Inputs: the dot's state and its size in CSS px. Returns a ring (not started), a ring with
 * its left half filled (started) or a star (every skill mastered): the shape carries the meaning.
 */
export function AreaDot({ state, size = 12 }: { state: AreaDotState; size?: number }) {
  return (
    // A 12-unit square drawing, scaled; the state is also on the element for tests and styling.
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 12 12" data-dot={state} className="shrink-0 overflow-visible">
      {state === "star" ? (
        // A five-pointed star, filled with Okabe-Ito yellow and outlined in ink.
        <path d="M6 0.6 L7.6 4.1 L11.4 4.4 L8.5 6.9 L9.4 10.7 L6 8.7 L2.6 10.7 L3.5 6.9 L0.6 4.4 L4.4 4.1 Z" fill={OKABE_ITO.yellow} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
      ) : (
        <g>
          <circle cx={6} cy={6} r={4.6} fill="white" stroke={INK} strokeWidth={1.6} /> {/* the ring */}
          {state === "half" && <path d="M6 1.4 A4.6 4.6 0 0 0 6 10.6 Z" fill={INK} />} {/* the left half filled: started */}
        </g>
      )}
    </svg>
  );
}

/** A paintbrush with a dab of wet paint: the "being painted" sign (never a padlock). Input: size in CSS px. */
export function PaintbrushMark({ size = 22 }: { size?: number }) {
  return (
    // A 24-unit drawing: a slanted brush handle, a metal band, bristles and a paint dab.
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-testid="paintbrush">
      <circle cx={12} cy={12} r={11} fill="white" stroke={INK} strokeWidth={1.5} /> {/* a white disc behind, so it reads on any painting */}
      <path d="M17.5 4.5 L11 11" stroke={OKABE_ITO.orange} strokeWidth={3} strokeLinecap="round" /> {/* the wooden handle */}
      <path d="M11.8 10.2 L9.6 12.4" stroke={INK} strokeWidth={3.4} /> {/* the metal band */}
      <path d="M9.6 12.4 C7 13 6 15.5 5.5 18.5 C8.5 18 11 17 11.6 14.4 Z" fill={OKABE_ITO.sky} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" /> {/* bristles dipped in blue paint */}
      <circle cx={17} cy={17} r={2} fill={OKABE_ITO.purple} stroke={INK} strokeWidth={1} /> {/* a dab of wet paint */}
    </svg>
  );
}

/** A globe: blue sea, green land, a meridian and the equator. Input: size in CSS px. */
function GlobeIcon({ size = 34 }: { size?: number }) {
  return (
    // A 24-unit drawing of the Earth.
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24">
      <circle cx={12} cy={12} r={10} fill={tint(OKABE_ITO.sky, 0.2)} stroke={INK} strokeWidth={1.6} /> {/* the sea */}
      <path d="M6 6.5 C8 5.5 10 7 9.5 9 C9 11 6.5 11 6 13 C5.5 14.5 4 13 3.4 11.5 C3.6 9.5 4.5 7.7 6 6.5 Z" fill={OKABE_ITO.green} stroke={INK} strokeWidth={1} /> {/* a western land */}
      <path d="M14 4.5 C16.5 5 19 7 19.5 9.5 C17.5 10 16 9 15 11 C14.2 12.6 15.5 14.5 14 16 C12.5 17 12 14 12.5 12.5 C13 10.5 11.5 9 12 7 C12.3 5.8 13 5 14 4.5 Z" fill={OKABE_ITO.green} stroke={INK} strokeWidth={1} /> {/* an eastern land */}
      <path d="M2.5 12 H21.5 M12 2 C8 6 8 18 12 22 C16 18 16 6 12 2" fill="none" stroke={INK} strokeWidth={0.9} opacity={0.6} /> {/* the equator and a meridian */}
    </svg>
  );
}

/**
 * The World map button, the same on the Jungle map and on every land page: a 56 px round globe button.
 * Input: what to do when pressed. Returns the button (its accessible name is "World map").
 */
export function GlobeButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      data-testid="globe-button"
      data-wiggle=""
      aria-label="World map" // what a screen reader hears
      title="World map" // what a grown-up's mouse hover shows
      onClick={onOpen} // open the World map
      className="flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-jg-ink/60 bg-white/85 shadow-[0_2px_0_rgba(43,35,64,0.25)] backdrop-blur-sm"
    >
      <GlobeIcon /> {/* the globe picture */}
    </button>
  );
}

/** One land's painting: its sky, its ground and a few shapes that say which biome it is. */
interface Biome {
  /** The sky's colour at the top of the painting. */
  sky: string;
  /** The ground or water band along the bottom. */
  ground: string;
  /** The shapes that make the biome, drawn over sky and ground in a 120 x 80 box. */
  scene: ReactNode;
}

const O = OKABE_ITO; // short name for the colour table inside the drawings below

/**
 * Every land's painting, keyed by land id. The colours follow each land's `palette` words in
 * `story/lands.ts`, translated into Okabe-Ito tints (quoted in each line's comment).
 */
const BIOMES: Record<string, Biome> = {
  jungle: {
    sky: tint(O.sky, 0.45), // "pond blue" sky
    ground: tint(O.green, 0.35), // "leaf green" floor
    scene: (
      <g>
        <ellipse cx={92} cy={66} rx={16} ry={5} fill={tint(O.blue, 0.4)} /> {/* the pond */}
        <rect x={24} y={34} width={5} height={30} fill={tint(O.orange, 0.3)} /> {/* a tree trunk, "warm sand" brown */}
        <circle cx={26} cy={30} r={14} fill={O.green} /> {/* the tree's canopy, "leaf green" */}
        <circle cx={52} cy={36} r={11} fill={tint(O.green, 0.2)} /> {/* a second canopy */}
        <circle cx={30} cy={34} r={2.5} fill={O.yellow} /> {/* bananas, "banana yellow" */}
        <circle cx={22} cy={32} r={2.5} fill={O.yellow} /> {/* more bananas */}
      </g>
    ),
  },
  reef: {
    sky: tint(O.sky, 0.35), // "sky blue"
    ground: tint(O.green, 0.55), // "mint water"
    scene: (
      <g>
        <path d="M0 44 Q15 38 30 44 T60 44 T90 44 T120 44 V80 H0 Z" fill={tint(O.blue, 0.35)} /> {/* the sea, with waves */}
        <path d="M84 6 L74 42 M94 6 L90 42" stroke={O.yellow} strokeWidth={3} opacity={0.6} /> {/* "lemon sun shafts" in the water */}
        <path d="M24 78 V62 M24 66 L18 58 M24 68 L31 60" stroke={tint(O.purple, 0.2)} strokeWidth={4} strokeLinecap="round" /> {/* "coral pink" branches */}
        <path d="M60 78 V66 M60 70 L54 62 M60 71 L66 64" stroke={O.purple} strokeWidth={3.5} strokeLinecap="round" /> {/* a second coral */}
      </g>
    ),
  },
  sky: {
    sky: tint(O.sky, 0.3), // "sky blue"
    ground: tint(O.purple, 0.7), // "soft purple" haze below
    scene: (
      <g>
        <ellipse cx={30} cy={56} rx={22} ry={7} fill="white" /> {/* a "cloud white" bank */}
        <ellipse cx={86} cy={62} rx={26} ry={8} fill="white" /> {/* another cloud bank */}
        <path d="M60 40 Q70 32 80 40 L74 48 H66 Z" fill={tint(O.green, 0.3)} /> {/* a floating isle */}
        <ellipse cx={42} cy={20} rx={8} ry={10} fill={O.yellow} /> {/* a "lemon" balloon */}
        <rect x={39} y={31} width={6} height={4} fill={tint(O.orange, 0.2)} /> {/* the balloon's basket */}
      </g>
    ),
  },
  desert: {
    sky: tint(O.purple, 0.55), // "soft purple dusk"
    ground: tint(O.yellow, 0.25), // "lemon sand"
    scene: (
      <g>
        <circle cx={92} cy={22} r={10} fill={O.orange} /> {/* the "warm orange" sun */}
        <path d="M0 58 Q30 40 60 58 T120 56 V80 H0 Z" fill={tint(O.orange, 0.45)} /> {/* dunes */}
        <ellipse cx={34} cy={70} rx={12} ry={3.5} fill={tint(O.green, 0.25)} /> {/* the "oasis teal" pool */}
        <path d="M80 70 V54 M80 60 H74 V54 M80 62 H86 V57" stroke={O.green} strokeWidth={3.5} strokeLinecap="round" fill="none" /> {/* a cactus */}
      </g>
    ),
  },
  mountains: {
    sky: tint(O.sky, 0.4), // "sky blue"
    ground: tint(O.green, 0.65), // "mint snow"
    scene: (
      <g>
        <circle cx={100} cy={16} r={7} fill={O.yellow} /> {/* the "lemon sun" */}
        <path d="M0 70 L30 24 L60 70 Z" fill={tint(O.blue, 0.35)} /> {/* a peak */}
        <path d="M40 70 L76 16 L112 70 Z" fill={tint(O.blue, 0.2)} /> {/* the tall peak */}
        <path d="M30 24 L23 35 L37 35 Z M76 16 L68 28 L84 28 Z" fill="white" /> {/* snow caps */}
        <path d="M76 16 L84 28" stroke={O.orange} strokeWidth={1.5} /> {/* "golden glow on the peaks" */}
      </g>
    ),
  },
  savanna: {
    sky: tint(O.sky, 0.4), // "sky blue"
    ground: tint(O.yellow, 0.3), // "golden grass"
    scene: (
      <g>
        <circle cx={22} cy={18} r={8} fill={O.orange} /> {/* a "warm orange" sun */}
        <rect x={78} y={36} width={4} height={30} fill={tint(O.orange, 0.2)} /> {/* the acacia's trunk */}
        <ellipse cx={80} cy={34} rx={22} ry={6} fill={O.green} /> {/* the flat "acacia green" top */}
        <path d="M10 70 l3 -8 l3 8 M30 72 l3 -8 l3 8 M48 70 l3 -8 l3 8" stroke={tint(O.orange, 0.1)} strokeWidth={1.5} fill="none" /> {/* tufts of grass */}
      </g>
    ),
  },
  polar: {
    sky: tint(O.purple, 0.6), // "soft purple"
    ground: tint(O.sky, 0.7), // "mint ice"
    scene: (
      <g>
        <path d="M0 22 Q30 6 60 20 T120 16" stroke={O.green} strokeWidth={5} fill="none" opacity={0.7} /> {/* the "aurora teal" ribbon */}
        <path d="M0 30 Q35 16 70 28 T120 26" stroke={O.purple} strokeWidth={4} fill="none" opacity={0.6} /> {/* the "magenta" ribbon */}
        <path d="M14 62 L36 56 L54 62 Z M66 66 L92 58 L112 66 Z" fill="white" stroke={tint(O.sky, 0.3)} strokeWidth={1} /> {/* ice floes */}
        <path d="M74 58 A8 8 0 0 1 90 58 Z" fill="white" stroke={tint(O.blue, 0.4)} strokeWidth={1} /> {/* an igloo */}
      </g>
    ),
  },
  space: {
    sky: O.blue, // "deep blue"
    ground: tint(O.purple, 0.35), // "soft purple" moon dust
    scene: (
      <g>
        <circle cx={30} cy={30} r={16} fill={O.purple} opacity={0.55} /> {/* the "magenta nebula" */}
        <circle cx={92} cy={26} r={9} fill={tint(O.yellow, 0.4)} /> {/* the moon */}
        <path d="M60 10 l1.5 4 l4 0.5 l-3 2.6 l1 4 l-3.5 -2.2 l-3.5 2.2 l1 -4 l-3 -2.6 l4 -0.5 Z" fill={O.yellow} /> {/* a "lemon star" */}
        <circle cx={14} cy={10} r={1.5} fill={O.yellow} /> {/* a small star */}
        <circle cx={108} cy={50} r={1.5} fill={O.yellow} /> {/* a small star */}
        <circle cx={48} cy={52} r={1.2} fill="white" /> {/* a far star */}
      </g>
    ),
  },
  waterfall: {
    sky: tint(O.sky, 0.55), // "rainbow mist"
    ground: tint(O.green, 0.3), // "river teal"
    scene: (
      <g>
        <path d="M0 10 H44 V72 H0 Z M76 6 H120 V72 H76 Z" fill={tint(O.green, 0.45)} /> {/* "moss green" cliffs */}
        <rect x={46} y={8} width={28} height={64} fill="white" opacity={0.95} /> {/* the "waterfall white" falls */}
        <path d="M52 12 V68 M60 10 V70 M68 12 V68" stroke={tint(O.sky, 0.3)} strokeWidth={1.5} /> {/* falling streaks */}
        <path d="M30 60 A30 30 0 0 1 90 60" stroke={O.orange} strokeWidth={2.5} fill="none" opacity={0.7} /> {/* the rainbow's orange band */}
        <path d="M34 60 A26 26 0 0 1 86 60" stroke={O.yellow} strokeWidth={2.5} fill="none" opacity={0.7} /> {/* the rainbow's yellow band */}
      </g>
    ),
  },
  orchard: {
    sky: tint(O.sky, 0.55), // a clear sky
    ground: tint(O.green, 0.4), // "leaf green" grass
    scene: (
      <g>
        <rect x={28} y={40} width={5} height={26} fill={O.orange} /> {/* a "warm wood" trunk */}
        <circle cx={30} cy={34} r={14} fill={O.green} /> {/* a leafy crown */}
        <rect x={82} y={40} width={5} height={26} fill={O.orange} /> {/* another trunk */}
        <circle cx={84} cy={34} r={14} fill={tint(O.green, 0.15)} /> {/* another crown */}
        <circle cx={25} cy={32} r={3} fill={O.vermillion} /> {/* an "apple red" apple */}
        <circle cx={36} cy={38} r={3} fill={O.vermillion} /> {/* another apple */}
        <circle cx={80} cy={30} r={3} fill={tint(O.purple, 0.25)} /> {/* "blossom pink" */}
        <circle cx={90} cy={38} r={3} fill={tint(O.purple, 0.25)} /> {/* more blossom */}
      </g>
    ),
  },
  town: {
    sky: tint(O.sky, 0.4), // "sky blue"
    ground: tint(O.purple, 0.55), // "ink purple" cobbles
    scene: (
      <g>
        <rect x={14} y={38} width={26} height={30} fill={tint(O.vermillion, 0.3)} /> {/* a "brick red" house */}
        <path d="M10 40 L27 24 L44 40 Z" fill={O.vermillion} /> {/* its roof */}
        <rect x={56} y={30} width={22} height={38} fill={tint(O.vermillion, 0.45)} /> {/* the library */}
        <path d="M52 32 L67 18 L82 32 Z" fill={tint(O.vermillion, 0.15)} /> {/* its roof */}
        <rect x={22} y={46} width={8} height={8} fill={O.yellow} /> {/* a "lamplight yellow" window */}
        <rect x={62} y={40} width={8} height={8} fill={O.yellow} /> {/* another lit window */}
        <path d="M98 68 V40" stroke={INK} strokeWidth={2} /> {/* a lamp post */}
        <circle cx={98} cy={38} r={4} fill={O.yellow} /> {/* its lamp */}
      </g>
    ),
  },
  grove: {
    sky: tint(O.sky, 0.45), // "sky blue"
    ground: tint(O.green, 0.4), // "leaf green"
    scene: (
      <g>
        <circle cx={100} cy={16} r={8} fill={O.yellow} /> {/* the "sunny yellow" sun */}
        <path d="M20 70 V54 M44 72 V58 M70 70 V52 M94 72 V58" stroke={O.green} strokeWidth={2.5} /> {/* flower stems */}
        <circle cx={20} cy={52} r={6} fill={tint(O.purple, 0.2)} /> {/* a "blossom pink" flower */}
        <circle cx={44} cy={56} r={5} fill={O.yellow} /> {/* a yellow flower */}
        <circle cx={70} cy={50} r={6} fill={tint(O.purple, 0.2)} /> {/* another pink flower */}
        <circle cx={94} cy={56} r={5} fill={O.orange} /> {/* an orange flower */}
        <path d="M52 26 q-8 -8 -12 0 q4 8 12 0 q8 -8 12 0 q-4 8 -12 0" fill={O.sky} stroke={INK} strokeWidth={0.8} /> {/* a butterfly */}
      </g>
    ),
  },
  canyon: {
    sky: tint(O.sky, 0.4), // "sky blue"
    ground: tint(O.orange, 0.4), // "sandy orange"
    scene: (
      <g>
        <path d="M0 24 H30 V72 H0 Z" fill={tint(O.vermillion, 0.15)} /> {/* a "red rock" wall */}
        <path d="M84 30 H120 V72 H84 Z" fill={tint(O.vermillion, 0.3)} /> {/* the far wall */}
        <path d="M40 72 V48 H66 V72 Z" fill={O.vermillion} /> {/* a mesa */}
        <path d="M0 36 H30 M84 44 H120" stroke={tint(O.orange, 0.1)} strokeWidth={2} /> {/* rock bands, "copper" */}
        <circle cx={53} cy={44} r={4} fill={O.yellow} stroke={INK} strokeWidth={0.8} /> {/* a gear on the workshop */}
      </g>
    ),
  },
  wetlands: {
    sky: tint(O.black, 0.75), // "rain grey"
    ground: tint(O.blue, 0.45), // "pond blue"
    scene: (
      <g>
        <ellipse cx={34} cy={18} rx={18} ry={7} fill={tint(O.black, 0.6)} /> {/* a rain cloud */}
        <path d="M24 28 l-2 6 M34 28 l-2 6 M44 28 l-2 6" stroke={O.sky} strokeWidth={1.8} strokeLinecap="round" /> {/* raindrops */}
        <path d="M86 30 A14 14 0 0 1 114 30" fill={O.orange} opacity={0.7} /> {/* a "sunset gold" sun low in the sky */}
        <path d="M14 72 V50 M20 72 V46 M26 72 V52 M90 72 V48 M96 72 V44 M102 72 V50" stroke={tint(O.green, 0.1)} strokeWidth={2.5} strokeLinecap="round" /> {/* "reed green" reeds */}
        <ellipse cx={60} cy={70} rx={10} ry={3} fill={O.green} /> {/* a lily pad */}
      </g>
    ),
  },
};

/**
 * A land's painting, filling its box. Inputs: the land id, and `muted` for a land still being painted
 * (softened and less colourful). Returns a decorative SVG that covers its parent. Throws on an unknown land.
 */
export function BiomePainting({ landId, muted = false }: { landId: string; muted?: boolean }) {
  const biome = BIOMES[landId]; // the land's painting
  if (!biome) throw new Error(`world: no painting for ${landId}`); // every World land is painted
  return (
    // A 120 x 80 scene, cropped to fill whatever box it is in.
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 80"
      preserveAspectRatio="xMidYMid slice"
      data-testid={`painting-${landId}`}
      data-muted={muted ? "true" : "false"}
      className="absolute inset-0 h-full w-full"
      style={muted ? { filter: "saturate(0.45) brightness(1.08)", opacity: 0.8 } : undefined} // being painted: soft and pale
    >
      <rect width={120} height={80} fill={biome.sky} /> {/* the sky */}
      <rect y={62} width={120} height={18} fill={biome.ground} /> {/* the ground or water */}
      {biome.scene} {/* the shapes that make the biome */}
    </svg>
  );
}

/** A land's sky colour, for the trip's fade into it. Input: a land id. Throws on an unknown land. */
export function skyOf(landId: string): string {
  const biome = BIOMES[landId]; // the land's painting
  if (!biome) throw new Error(`world: no painting for ${landId}`); // every World land is painted
  return biome.sky; // the colour at the top of its painting
}

/** The land ids that have a painting, for tests that check every World land is painted. */
export const PAINTED_LANDS: readonly string[] = Object.keys(BIOMES); // every painted land id
