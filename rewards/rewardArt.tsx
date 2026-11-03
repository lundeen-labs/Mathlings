/**
 * Shared pieces for the "My Jungle" screens (sticker book, chooser, tabs): the URL of a reward's
 * picture, the name card of a Mathling with no picture yet, a count said in words, and the small icons
 * that tell state by shape, not colour.
 */

import { PALETTE } from "../game/palette"; // ink and fill colours shared with the rest of the jungle
import type { RewardItem } from "./rewardTypes"; // the catalogue item shape

/** Whether an item has a picture to show; a name card has only its name. Input: a catalogue item. */
export function hasPicture(item: RewardItem): boolean {
  return item.art.source !== "name-card"; // every other source is a shipped file
}

/**
 * The URL of an item's picture. Input: a catalogue item. Returns the app's base URL joined to the
 * item's file under `public/` (the same way `frameUrl` and `sceneUrl` build theirs), or an empty
 * string for a name card, which has no picture (the map's title then shows the buddy's name).
 * Changes nothing.
 */
export function rewardArtUrl(item: RewardItem): string {
  if (!hasPicture(item)) return ""; // a name card: nothing to load
  return `${import.meta.env.BASE_URL}${item.art.file}`; // e.g. "/sprites/jungle/grove_01.webp"
}

/**
 * The card of a Mathling whose creature is not drawn yet (`docs/curriculum/architecture.md` §2.3 step 5):
 * its name alone, set large on a plain warm card, never an invented drawing or a borrowed animal. Inputs:
 * the name and whether the card is not earned yet (then softened like a faded picture). Returns the card;
 * its name is the text a screen reader reads.
 */
export function NameCard({ name, faded = false }: { name: string; faded?: boolean }) {
  return (
    <span
      data-shape="name-card"
      className="flex min-h-0 w-full flex-1 items-center justify-center rounded-[12px] border-2 border-jg-ink/40 bg-jg-lemon px-1 text-center text-xl font-black leading-tight text-jg-ink short:text-base"
      style={faded ? { opacity: 0.55 } : undefined}
    >
      {name}
    </span>
  );
}

/** Words for zero to nineteen, so counts are read without numerals. */
const SMALL_WORDS: readonly string[] = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]; // zero-mock-ok: English number words, a language table not data

/** Words for the tens from twenty to ninety, indexed by the tens digit. */
const TENS_WORDS: readonly string[] = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]; // zero-mock-ok: English number words, a language table not data

/**
 * A whole number in English words ("seventeen", "forty-two", "one hundred and five"). Input: a
 * whole number from 0 to 999 (negatives and fractions are rounded and clamped into that range).
 * Returns the words. Changes nothing.
 */
export function countWords(value: number): string {
  const n = Math.min(999, Math.max(0, Math.round(value))); // keep to the range the words cover
  if (n < 20) return SMALL_WORDS[n]; // zero to nineteen have their own words
  if (n < 100) {
    const tens = TENS_WORDS[Math.floor(n / 10)]; // "forty" for 42
    const ones = n % 10; // 2 for 42
    return ones === 0 ? tens : `${tens}-${SMALL_WORDS[ones]}`; // "forty" or "forty-two"
  }
  const hundreds = `${SMALL_WORDS[Math.floor(n / 100)]} hundred`; // "one hundred" for 105
  const rest = n % 100; // 5 for 105
  return rest === 0 ? hundreds : `${hundreds} and ${countWords(rest)}`; // "one hundred and five"
}

/**
 * A "not yet" mark: an empty circle with a dashed outline. The dashes (a shape cue) say "not yet",
 * not the colour. Input: its size in CSS px. Returns the decorative SVG (hidden from screen readers).
 */
export function NotYetIcon({ size = 14 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-shape="not-yet">
      {/* a white circle drawn with a dashed ink outline */}
      <circle cx={12} cy={12} r={9} fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth={2.4} strokeDasharray="3.2 2.6" />
    </svg>
  );
}

/**
 * A "chosen" mark: a filled circle with a white tick, the shape that says "this one is picked"
 * beside the word "Chosen". Input: its size in CSS px. Returns the decorative SVG.
 */
export function ChosenIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-shape="chosen">
      {/* the ink disc behind the tick */}
      <circle cx={12} cy={12} r={10.5} fill={PALETTE.ink} />
      {/* the white tick across the disc */}
      <path d="M 6.8,12.4 L 10.4,16 L 17.4,8.6" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A painter's palette with three paint dots, the picture for "colours". Input: its size in CSS px.
 * Returns the decorative SVG.
 */
export function PaletteIcon({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-shape="palette">
      {/* the palette board with a thumb hole cut by the even-odd rule */}
      <path
        d="M 12,2.5 C 6.4,2.5 2.5,6.6 2.5,11.6 C 2.5,16.9 6.6,21.5 11.4,21.5 C 13.2,21.5 13.6,20.2 12.9,18.9 C 12.1,17.4 13,15.9 14.7,15.9 L 17,15.9 C 19.6,15.9 21.5,14 21.5,11.4 C 21.5,6.4 17.3,2.5 12,2.5 Z M 15.6,12.2 a 1.6,1.6 0 1 0 0.01,0 Z"
        fill="#FFFFFF"
        fillRule="evenodd"
        stroke={PALETTE.ink}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {/* three paint dots in Okabe-Ito sky blue, orange and bluish green */}
      <circle cx={7.4} cy={10.6} r={2} fill="#56B4E9" stroke={PALETTE.ink} strokeWidth={1.2} />
      <circle cx={10.6} cy={6.6} r={2} fill="#E69F00" stroke={PALETTE.ink} strokeWidth={1.2} />
      <circle cx={8.4} cy={15.6} r={2} fill="#009E73" stroke={PALETTE.ink} strokeWidth={1.2} />
    </svg>
  );
}

/**
 * A little hill landscape with a sun, the picture for "places" (backgrounds). Input: its size in
 * CSS px. Returns the decorative SVG.
 */
export function PlaceIcon({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-shape="place">
      {/* the picture frame */}
      <rect x={2.5} y={4} width={19} height={16} rx={3} fill="#FFFFFF" stroke={PALETTE.ink} strokeWidth={2} />
      {/* the sun in the top-right corner */}
      <circle cx={16.5} cy={8.8} r={2} fill={PALETTE.golden} stroke={PALETTE.ink} strokeWidth={1.2} />
      {/* two hills along the bottom edge */}
      <path d="M 3.5,18.5 L 9,11.5 L 13,16 L 15.5,13.5 L 20.5,18.5 Z" fill={PALETTE.canopy} stroke={PALETTE.ink} strokeWidth={1.4} strokeLinejoin="round" />
    </svg>
  );
}
