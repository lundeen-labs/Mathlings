/**
 * The home screen: the jungle journey map (Tyler's spec, "Learning Journey Maps"). A dirt trail
 * winds through the stations, each guided by its jungle animal: Banana Grove (Beaker the Monkey),
 * Lily Pond (Rhythm the Frog), Tower Cliffs (Atlas the Gorilla), Seesaw River (Pixel the Chameleon),
 * Jaguar Rocks (Sage the Jaguar) and Hammock Hollow (Zen the Sloth). Newton the Elephant hosts: he hops
 * along the trail to whichever station the child points at, taps or tabs to, and greets them there.
 *
 * Each station is one button: the guide, with a label chip over its head saying the subject and topic
 * taught there ("MATH Counting"); the place's name is spoken, not printed (`docs/curriculum/architecture.md`
 * §3.1-3.2). Every place is open, always: no locks, no counters and no padlocks.
 *
 * Newton's pick (§3.3, `world/pick.ts`): Newton walks to the suggested place, a soft leaf trail glows
 * from his stop to its guide (a still ring under reduced motion or calm mode), and he asks "Want to visit
 * Lily Pond?". Tapping any station, the pick or not, gets the same welcome: Newton says "Let's explore
 * Tower Cliffs!" and then reads its label. Nothing on the map ever says a place is not ready.
 */

import { type CSSProperties, type RefObject, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { narrationDurationMs, speakText } from "../audio/narration"; // Newton's lines, and how long a recorded one lasts
import type { SkillId } from "../core/types";
import { ANIMALS, Character, type CharacterState } from "../game/characters";
import { ClockContext } from "../game/characters/clock";
import { usePoseOnly } from "../game/characters/motionGate";
import { HOME_LAND } from "../world/graph"; // the Jungle's land id, whose signposts stand on this map
import { landById } from "../story/lands"; // the Jungle's places: each station's subject
import type { Place } from "../story/types";
import { GlobeButton, OKABE_ITO, SubjectIcon } from "../world/pieces"; // the World map button, the trail's colours and the chip's subject picture
import { newtonsPick } from "../world/pick"; // Newton's pick, worked out from mastery alone when the shell gives none
import { Signposts } from "../world/Signposts"; // the Jungle's signpost arrows to its neighbours
import { jungleButton } from "../game/environment/ui";
import { PALETTE } from "../game/palette";
import { useMediaQuery, useShortScreen } from "../game/viewport";
import { type BktState, isMastered } from "../mastery/bkt";
import type { MasteryState } from "../mastery/select";
import { REGIONS, type Region } from "../rewards/catalog";
import { buildTrail, type JourneyLayout, LANDSCAPE, lengthAtControl, mapPlacement, PORTRAIT, pointAt, SHORT_FRAME, type Trail, walkFrame } from "./journey";
import { MapBackdrop } from "./JourneyScene";
import { MAP_VOICE, offerLine, spokenLabel, stationLabel, tapLine, welcomeLine } from "./mapLines"; // what each station says and is called

export interface WorldMapViewProps {
  mastery: MasteryState;
  onStartRegion: (regionId: string) => void;
  onOpenCollection: () => void;
  /** Open the field journal (story/JournalView.tsx). */
  onOpenJournal?: () => void;
  onOpenSettings: () => void;
  /** Open free play (the no-fail sandbox). The button only shows when this is given. */
  onOpenSandbox?: () => void;
  reducedMotion?: boolean;
  calmMode?: boolean;
  /** The station the child just came back from: keyboard focus returns to it instead of the page top. */
  returnTo?: string | null;
  /** Open the World map: the globe button shows only when this is given. */
  onOpenWorld?: () => void;
  /** Take one of the Jungle's signposts to a neighbouring land: the arrows show only when this is given. */
  onSignpost?: (to: string) => void;
  /** Speak aloud: a signpost host's line, Newton's offer at his pick, and what he says when a station is tapped. */
  audioEnabled?: boolean;
  /** The map's one instruction, already holding the child's name when there is one ("Tap a place to play, Mia!"). */
  greeting?: string;
  /**
   * The buddy the child picked in My Jungle: its picture and name, shown small in the title. An empty
   * `src` is a Mathling without a picture yet (a name card, `rewards/rewardArt.tsx`): its name is shown instead.
   */
  buddy?: { src: string; name: string };
  /**
   * Newton's pick (`world/pick.ts` `newtonsPick(...).regionId`): the station he walks to and offers.
   * `null` means no suggestion. When it is not given at all, the map works one out from mastery alone
   * (no review clock and no recent places), so a fresh map always has a suggestion.
   */
  suggested?: string | null;
  /**
   * True while another voice has the floor (Newton's hello with the child's name): his offer waits until
   * it is false. The offer also waits while the map is inert (a story moment over it).
   */
  offerWait?: boolean;
}

/** Count region skills the learner has mastered. */
function regionProgress(mastery: MasteryState, skills: SkillId[]): number {
  return skills.reduce((count, skill) => {
    const state: BktState | undefined = mastery[skill];
    return state && isMastered(state) ? count + 1 : count;
  }, 0);
}

/**
 * `practise`, the sentence a screen reader hears after a station's name ("Count and compare with Beaker").
 * What a station teaches (the subject and topic on its chip) comes from its place (`mapLines.ts` `stationLabel`).
 */
export const STATION_LOOK: Record<string, { practise: string }> = {
  number_meadow: { practise: "Count and compare" }, // Banana Grove
  fact_forest: { practise: "Make ten and add" }, // Lily Pond
  place_valley: { practise: "Tens and ones" }, // Tower Cliffs
  balance_bay: { practise: "Make both sides equal" }, // Seesaw River
  jaguar_rocks: { practise: "Find one more, one less and the bigger number" }, // Jaguar Rocks
  hammock_hollow: { practise: "Add to and take away" }, // Hammock Hollow
};

/** The Jungle's places by id: each chip's subject picture is read from its place. */
const JUNGLE_PLACES: ReadonlyMap<string, Place> = new Map((landById(HOME_LAND)?.places ?? []).map((p) => [p.id, p]));

/**
 * Where Newton starts when there is no pick: the first station, in trail order, that is not finished
 * yet (so he is already standing where the child will most likely play), or the first station.
 */
export function startStation(mastery: MasteryState): string {
  const next = REGIONS.find((r) => regionProgress(mastery, r.skills) < r.skills.length);
  return (next ?? REGIONS[0]).id;
}

const PORTRAIT_QUERY = "(max-width: 700px) and (orientation: portrait)";

function useLayout(): JourneyLayout {
  return useMediaQuery(PORTRAIT_QUERY) ? PORTRAIT : LANDSCAPE;
}

const pctX = (layout: JourneyLayout, x: number) => `${(x / layout.width) * 100}%`;
const pctY = (layout: JourneyLayout, y: number) => `${(y / layout.height) * 100}%`;

// ---------------------------------------------------------------------------------------------------
// The label chip (architecture §3.2): a subject pill (icon and "MATH") and the topic in Atkinson at
// 16-20 px, on a 70% ink plate, at most 1.6 times the guide's width and at most two lines, nudged clear
// of the other chips and guides.
// ---------------------------------------------------------------------------------------------------

const NBSP = String.fromCharCode(0xa0); // a no-break space, spelled by its code so it can be seen

/**
 * A topic as the chip prints it: a number at its end is joined to the word before it by a no-break space
 * ("Adding to 20"), so a wrap never leaves a numeral alone on a line under a guide, where it would read
 * like a count badge (§3.2: nothing numeric on the map). Input: the topic. Changes nothing.
 */
export function chipTopic(topic: string): string {
  return topic.replace(/ (\d+)$/, `${NBSP}$1`);
}

/** The chip's topic size in CSS px: 16 to 20, growing with the guide (0.15 of its height). */
export function chipFontPx(guideSize: number): number {
  return Math.min(20, Math.max(16, Math.round(guideSize * 0.15)));
}

/** The subject pill's text and picture size, as a share of the topic's size. */
const PILL_SCALE = 0.66;
/** The chip's side padding and border, in CSS px (Tailwind `px-2` and `border-2`). */
const CHIP_PAD_X = 8;
const CHIP_BORDER = 2;
/** The gap between the guide's head and the chip's bottom edge at rest, in CSS px. */
export const CHIP_GAP = 4;

/** How much the focused guide grows, from its feet (the chip stays put, so it rests above the grown head). */
export const FOCUS_GROW = 1.06;

/**
 * A generous estimate of a run of bold Atkinson Hyperlegible's width: 0.58 em a character. Measured in
 * Chromium at 16 px the station topics run 0.51-0.54 em a character ("Adding & Taking Away" 169.9 px), so
 * the estimate errs wide and a width set from it never wraps a chip onto a third line.
 */
function estimateTextPx(text: string, fontPx: number): number {
  return text.length * fontPx * 0.58;
}

/**
 * The subject pill's width in CSS px, erring wide: the picture, a small gap, "MATH" in spaced capitals
 * (0.78 em a capital), padding and border. Measured 56.3 px beside a 16 px topic; this gives 60.
 */
function pillPx(fontPx: number): number {
  const f = fontPx * PILL_SCALE; // the pill's own text size
  return Math.round(f * 1.25) + 0.2 * f + 4 * f * 0.78 + 2 * 4 + 4; // picture, gap, MATH, padding, border and a margin
}

/**
 * The chip's narrowest two-line width in CSS px, padding and border included: the pill alone or with
 * the first words on line one, the rest of the topic on line two, whichever split is narrowest (a
 * two-line split is always narrower than one line). The text widths err wide, and the browser breaks
 * lines first-fit, which never needs more lines than a split that fits, so a chip this wide is exactly
 * two lines. Inputs: the topic and the topic's size. Changes nothing.
 */
export function chipNarrowWidth(topic: string, fontPx: number): number {
  const words = topic.split(/ +/).filter(Boolean); // the topic's words, in order (a no-break space joins, as the browser does)
  const pill = pillPx(fontPx); // the pill starts the first line
  const gap = fontPx * 0.25; // the space after the pill
  let lines = Number.POSITIVE_INFINITY; // the narrowest two-line layout found
  for (let k = 0; k < words.length; k++) {
    // The first k words share the first line with the pill; the rest make the second line.
    const first = k === 0 ? pill : pill + gap + estimateTextPx(words.slice(0, k).join(" "), fontPx);
    lines = Math.min(lines, Math.max(first, estimateTextPx(words.slice(k).join(" "), fontPx)));
  }
  return Math.ceil(lines + 2 * (CHIP_PAD_X + CHIP_BORDER));
}

/**
 * The widest a station's chip may be, in CSS px: 1.6 times the guide's width, or, when that is less,
 * the narrowest width that still holds the pill and the topic in two lines at 16 px or more (a phone's
 * guide is 56 px, which cannot hold "Adding & Taking Away" in 90 px at a readable size). The chip is
 * as narrow as its words allow up to this width. Inputs: the guide's size, the topic and the topic's
 * size. Changes nothing.
 */
export function chipMaxWidth(guideSize: number, topic: string, fontPx: number): number {
  return Math.max(Math.round(guideSize * 1.6), chipNarrowWidth(topic, fontPx));
}

/** The topic's line height, as a share of its size (Tailwind `leading-[1.15]`). */
const CHIP_LINE = 1.15;

/**
 * The chip's narrow form, the one the solver tries when its usual form finds no clear spot: the
 * narrowest two-line width (`chipNarrowWidth`), and two lines' height: a chip measured on one line grows
 * by one line, rounded up (measured in Chromium: 29 to 47 px at 16 px, 33 to 55 at 19 and 33 to 56 at
 * 20), and one already on two lines keeps its height. Undefined when the chip is not measured yet, or the
 * narrow form would not be narrower (a phone's chip is already at it). Inputs: the guide's size, the
 * topic and the chip's measured usual size. Changes nothing.
 */
export function narrowChip(guideSize: number, topic: string, measured: { w: number; h: number }): { w: number; h: number } | undefined {
  if (measured.w <= 0 || measured.h <= 0) return undefined; // not measured yet
  const fontPx = chipFontPx(guideSize);
  const w = chipNarrowWidth(topic, fontPx);
  if (w >= measured.w - NUDGE_STEP) return undefined; // no narrower: nothing to gain
  const line = CHIP_LINE * fontPx; // one line of the topic
  const oneLine = measured.h < 1.5 * line + 10; // the padding, border and the pill's taller box add about 10 px
  return { w, h: oneLine ? Math.ceil(measured.h + line) : measured.h };
}

/** A box on the map, in CSS px of the journey layer: left, top, right and bottom edges. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** One station as the chip solver sees it: where its guide's feet rest, the guide's size and its chip's size, in CSS px. */
export interface ChipSpot {
  id: string;
  /** The guide's centre line. */
  x: number;
  /** Where the guide's feet rest on its stage. */
  feetY: number;
  /** The guide's height (and width). */
  guide: number;
  /** The chip's measured width and height. */
  w: number;
  h: number;
  /** The chip's narrow two-line form (`narrowChip`), tried when its usual form finds no clear spot. */
  narrow?: { w: number; h: number };
}

/** What a chip must stay clear of: the visible screen, hard boxes (title, buttons, arrows) and, for a moved chip, the painting's focal points. */
export interface ChipField {
  /** The part of the journey layer on screen. A chip stays inside it. */
  bounds: Box;
  /** The title, the button bar, the globe, the sound button and the signposts. */
  hard: readonly Box[];
  /** The painted path and water: a chip is never nudged onto them (its resting spot may already lie over them). */
  soft: readonly Box[];
}

/** How far a chip is nudged from its resting spot over its guide's head, in CSS px (up is negative). */
export interface ChipOffset {
  dx: number;
  dy: number;
}

/**
 * A chip's nudge, whether it is clear of every chip, guide and button and inside the screen (it may still
 * lie over the path or water), and whether it is drawn in its narrow two-line form.
 */
export interface ChipPlacement extends ChipOffset {
  clear: boolean;
  narrow: boolean;
}

/** The guide's body as it is when focused (grown by `FOCUS_GROW`), and the stage under its feet. */
export function guideBox(s: ChipSpot): Box {
  const half = (s.guide * FOCUS_GROW) / 2; // half the grown guide's width
  return { x0: s.x - half, y0: s.feetY - s.guide * FOCUS_GROW, x1: s.x + half, y1: s.feetY + s.guide * 0.15 };
}

/** Where a chip is with an offset: centred over its guide's grown head, `CHIP_GAP` above it, then nudged. */
export function chipBox(s: ChipSpot, o: ChipOffset): Box {
  const bottom = s.feetY - s.guide * FOCUS_GROW - CHIP_GAP + o.dy; // the chip's bottom edge
  const left = s.x - s.w / 2 + o.dx; // the chip's left edge
  return { x0: left, y0: bottom - s.h, x1: left + s.w, y1: bottom };
}

/** Where a chip is drawn with a placement: in its narrow form's size when the placement says so. */
export function drawnBox(s: ChipSpot, p: ChipOffset & { narrow?: boolean }): Box {
  return chipBox(p.narrow && s.narrow ? { ...s, ...s.narrow } : s, p);
}

/** The area two boxes share (0 when they do not meet). */
function shared(a: Box, b: Box): number {
  return Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
}

/** The area of a box that lies outside the bounds. */
function outside(a: Box, bounds: Box): number {
  return (a.x1 - a.x0) * (a.y1 - a.y0) - shared(a, bounds);
}

/** The step of the grid of nudges tried, in CSS px (edge-aligned nudges fill the gaps between). */
const NUDGE_STEP = 6;

/** The gap a chip keeps from every other chip, guide and button, in CSS px. */
const CLEARANCE = 2;

/** How far a chip may be nudged from its resting spot, in CSS px: up, down and to either side. */
interface Reach {
  up: number;
  down: number;
  side: number;
}

/**
 * A chip's reach. The near reach: up to 1.2 chip heights up, sideways until it stands just beside its
 * own guide, and down to beside the guide's head. The wide reach, tried only when the near one finds no
 * clear spot: two chip heights up, and down beside the guide's body to its feet, still no farther
 * sideways than just beside the guide, so it still reads as that guide's label. Input: the station.
 */
function reachOf(s: ChipSpot, wide: boolean): Reach {
  const side = s.w / 2 + (s.guide * FOCUS_GROW) / 2 + 8; // just beside the guide
  if (!wide) return { up: Math.round(s.h * 1.2), down: Math.round(s.guide * 0.6), side };
  return { up: Math.round(s.h * 2), down: Math.round(s.guide * (FOCUS_GROW + 0.15) + s.h + CHIP_GAP + 2 * CLEARANCE), side };
}

/**
 * Every nudge a chip may take within its reach, nearest first, leaving out those inside `skip` (a
 * reach already tried); the overlap test keeps a chip off its own guide. The nudges are a 6 px grid plus
 * the spots that put the chip's edge just past an edge of something in its reach, so a chip finds a gap
 * only a few pixels wider than itself. A lift costs as much as a step sideways; a drop costs half again,
 * so a chip goes down only when up and sideways are blocked. Inputs: the station, its reach, the reach
 * already tried, the boxes in its way and the screen. Returns the nudges packed one number each
 * (`packNudge`), sorted, so the solver allocates nothing per nudge. Changes nothing.
 */
function nudges(s: ChipSpot, r: Reach, skip: Reach | null, edges: readonly Box[], bounds: Box): Float64Array {
  const rest = chipBox(s, { dx: 0, dy: 0 }); // where it rests
  const xs = new Set<number>([0]); // the resting spot is always tried first
  const ys = new Set<number>([0]);
  for (let dx = -r.side; dx <= r.side + 1e-6; dx += NUDGE_STEP) xs.add(Math.round(dx));
  for (let dy = -r.up; dy <= r.down; dy += NUDGE_STEP) ys.add(dy);
  const reach = { x0: rest.x0 - r.side, y0: rest.y0 - r.up, x1: rest.x1 + r.side, y1: rest.y1 + r.down }; // everywhere the chip could go
  for (const e of [...edges.filter((e) => shared(e, reach) > 0), bounds]) {
    xs.add(Math.ceil(e.x1 + CLEARANCE - rest.x0)); // its left edge just right of the box
    xs.add(Math.floor(e.x0 - CLEARANCE - rest.x1)); // its right edge just left of it
    ys.add(Math.floor(e.y0 - CLEARANCE - rest.y1)); // its bottom just above it
    ys.add(Math.ceil(e.y1 + CLEARANCE - rest.y0)); // its top just below it
  }
  xs.add(Math.ceil(bounds.x0 - rest.x0)); // flush with the screen's left edge
  xs.add(Math.floor(bounds.x1 - rest.x1)); // and its right edge
  ys.add(Math.ceil(bounds.y0 - rest.y0)); // and its top
  const across = [...xs].filter((dx) => Math.abs(dx) <= r.side); // the sideways steps in reach
  const downs = [...ys].filter((dy) => dy >= -r.up && dy <= r.down); // and the lifts and drops
  const out = new Float64Array(across.length * downs.length);
  let n = 0;
  for (const dy of downs) {
    for (const dx of across) {
      if (skip !== null && dy >= -skip.up && dy <= skip.down && Math.abs(dx) <= skip.side) continue; // tried already
      out[n++] = packNudge(dx, dy);
    }
  }
  return out.subarray(0, n).sort(); // nearest first, the tie order fixed by the packing
}

/** The packing's field sizes: a nudge's sideways step and its lift each stay far inside them (a chip reaches a few hundred px). */
const NUDGE_DY_SPAN = 16384;
const NUDGE_DX_SPAN = 32768;

/**
 * One nudge as one number that sorts nearest first: its cost (a step sideways counts 1, a lift 1, a drop
 * 1.5; doubled to stay whole), then the smaller lift or drop, then left before right. The steps are whole
 * pixels. Inputs: the nudge's sideways step and lift (up is negative). Changes nothing.
 */
function packNudge(dx: number, dy: number): number {
  const cost2 = 2 * Math.abs(dx) + (dy > 0 ? 3 * dy : -2 * dy); // twice the cost
  return (cost2 * NUDGE_DY_SPAN + Math.abs(dy)) * NUDGE_DX_SPAN + dx + NUDGE_DX_SPAN / 2;
}

/** The sideways step a packed nudge holds. */
function nudgeDx(key: number): number {
  return (key % NUDGE_DX_SPAN) - NUDGE_DX_SPAN / 2;
}

/** The lift (negative) or drop a packed nudge holds: a drop is told from a lift of the same size by its cost (1.5 against 1). */
function nudgeDy(key: number, dx: number): number {
  const rest = Math.floor(key / NUDGE_DX_SPAN);
  const size = rest % NUDGE_DY_SPAN; // the lift or drop's size
  const cost2 = Math.floor(rest / NUDGE_DY_SPAN);
  return cost2 - 2 * Math.abs(dx) === 3 * size ? size : -size;
}

/** How much a placement covers: first what it must never cover, then the painting's path and water. */
interface Cover {
  /** Off the screen (counting most), a guide, a chip or a button, as area. */
  hard: number;
  /** The path and water under a nudged chip, as area. */
  soft: number;
}

/** Whether one cover is less than another: any hard cover outweighs every soft one. */
function less(a: Cover, b: Cover): boolean {
  return a.hard < b.hard || (a.hard === b.hard && a.soft < b.soft);
}

/** A chip's nudge, the form it is drawn in, and what it covers there. */
interface Placed {
  offset: ChipOffset;
  narrow: boolean;
  cover: Cover;
}

/**
 * The nearest clear spot for one chip, or the one that covers least: clear of the screen's edge, every
 * guide, chip and button first, and of the path and water after that. The chip tries its usual form in
 * its near reach; only when every spot there meets a chip, guide or button does it try its narrow
 * two-line form there, then both in the wide reach, stopping at the first form that finds a spot clear
 * of all of those. Failing that it takes the spot that covers least, the usual form and the nearer spot
 * winning a tie. Inputs: the station, every box it must not cover (the guides, the chips placed already,
 * the chrome), the field, the other stations (a chip never sits nearer another guide's head than its
 * own), the most hard cover worth finding (an arrangement already found does better past it: then
 * nothing is found and the cover is infinite) and whether the wide reach may be tried (Newton's bubble
 * keeps to the near one). Returns the nudge, the form and what it covers. Changes nothing.
 */
function placeOne(s: ChipSpot, blocked: readonly Box[], field: ChipField, others: readonly ChipSpot[] = [], budget = Number.POSITIVE_INFINITY, wide = true): Placed {
  const usual = s;
  const narrow = s.narrow ? { ...s, ...s.narrow } : null; // the same station with its narrow chip
  const passes: { spot: ChipSpot; narrow: boolean; wide: boolean }[] = [
    { spot: usual, narrow: false, wide: false },
    ...(narrow ? [{ spot: narrow, narrow: true, wide: false }] : []),
    ...(wide ? [{ spot: usual, narrow: false, wide: true }] : []),
    ...(wide && narrow ? [{ spot: narrow, narrow: true, wide: true }] : []),
  ];
  const none: Cover = { hard: Number.POSITIVE_INFINITY, soft: Number.POSITIVE_INFINITY };
  let best: Placed = { offset: { dx: 0, dy: 0 }, narrow: false, cover: none };
  let bar: Cover = { hard: budget, soft: Number.POSITIVE_INFINITY }; // what a spot must beat
  for (const p of passes) {
    const found = placeWithin(p.spot, reachOf(p.spot, p.wide), p.wide ? reachOf(p.spot, false) : null, blocked, field, others, bar);
    if (found && less(found.cover, bar)) [best, bar] = [{ ...found, narrow: p.narrow }, found.cover];
    if (best.cover.hard === 0) break; // clear of every chip, guide and button: the narrow form and wide reach are for when it is not
  }
  return best;
}

/**
 * The nearest clear spot for one chip within a reach (skipping the part of it already tried), or the one
 * that covers least; null when nothing there covers less than `limit`. Inputs as `placeOne`. Changes nothing.
 */
function placeWithin(
  s: ChipSpot,
  r: Reach,
  skip: Reach | null,
  blocked: readonly Box[],
  field: ChipField,
  others: readonly ChipSpot[],
  limit: Cover,
): { offset: ChipOffset; cover: Cover } | null {
  let found: { offset: ChipOffset; cover: Cover } | null = null;
  let best = limit; // what a spot must beat
  const head = (g: ChipSpot) => ({ x: g.x, y: g.feetY - g.guide * FOCUS_GROW }); // the top of a guide's head
  const own = head(s);
  const heads = others.filter((g) => g.id !== s.id).map(head); // every other guide's head
  // Only what lies within the chip's reach can be covered: test those boxes alone (the cost is per nudge).
  const rest = chipBox(s, { dx: 0, dy: 0 });
  const reach = { x0: rest.x0 - r.side - CLEARANCE, y0: rest.y0 - r.up - CLEARANCE, x1: rest.x1 + r.side + CLEARANCE, y1: rest.y1 + r.down + CLEARANCE };
  const near = blocked.filter((x) => shared(reach, x) > 0);
  const soft = field.soft.filter((x) => shared(reach, x) > 0);
  const keys = nudges(s, r, skip, near, field.bounds);
  const b: Box = { x0: 0, y0: 0, x1: 0, y1: 0 }; // the chip at the nudge being tried, reused
  const around: Box = { x0: 0, y0: 0, x1: 0, y1: 0 }; // and with its small gap
  const ownArea = s.w * s.h;
  for (let i = 0; i < keys.length; i++) {
    const dx = nudgeDx(keys[i]);
    const dy = nudgeDy(keys[i], dx);
    b.x0 = rest.x0 + dx;
    b.y0 = rest.y0 + dy;
    b.x1 = rest.x1 + dx;
    b.y1 = rest.y1 + dy;
    around.x0 = b.x0 - CLEARANCE;
    around.y0 = b.y0 - CLEARANCE;
    around.x1 = b.x1 + CLEARANCE;
    around.y1 = b.y1 + CLEARANCE;
    let hard = outside(b, field.bounds) * 20; // off the screen counts most
    for (const x of near) {
      hard += shared(around, x) * 10; // a guide, another chip, the title, a button
      if (hard > best.hard) break; // already worse than a spot found: no need to add up the rest
    }
    if (hard > best.hard) continue; // worse than one found already
    // A chip nearer another guide's head than its own would read as that guide's label: as bad as covering it.
    const cx = (b.x0 + b.x1) / 2;
    const cy = (b.y0 + b.y1) / 2;
    const mine = (cx - own.x) ** 2 + (cy - own.y) ** 2; // squared distances compare the same as distances
    for (const h of heads) {
      if ((cx - h.x) ** 2 + (cy - h.y) ** 2 < mine) {
        hard += ownArea * 10;
        break;
      }
    }
    if (hard > best.hard) continue; // worse than one found already
    let over = 0; // the path and water under it
    if (dx !== 0 || dy !== 0) for (const f of soft) over += shared(b, f); // a nudge never lands on the path or water
    if (hard < best.hard || (hard === best.hard && over < best.soft)) {
      best = { hard, soft: over };
      found = { offset: { dx, dy }, cover: best };
    }
    if (hard === 0 && over === 0) break; // nearest first: the first clear spot is the one
  }
  return found;
}

/**
 * Places the chips in one order, each clear of those before it. Returns the placements and what they
 * cover in all, or null as soon as it covers more than `limit` (an arrangement already found is better).
 */
function placeInOrder(order: readonly ChipSpot[], guides: readonly Box[], field: ChipField, limit: Cover | null): { placements: Record<string, ChipPlacement>; cover: Cover } | null {
  const placed: Box[] = []; // the chips placed so far
  const placements: Record<string, ChipPlacement> = {};
  const total: Cover = { hard: 0, soft: 0 };
  for (const s of order) {
    if (s.w <= 0 || s.h <= 0) {
      placements[s.id] = { dx: 0, dy: 0, clear: true, narrow: false }; // not measured yet: nothing to place
      continue;
    }
    const budget = limit ? limit.hard - total.hard : Number.POSITIVE_INFINITY; // more than this and the arrangement found already wins
    const { offset, narrow, cover } = placeOne(s, [...guides, ...placed, ...field.hard], field, order, budget);
    placements[s.id] = { ...offset, clear: cover.hard === 0, narrow };
    placed.push(drawnBox(s, placements[s.id]));
    total.hard += cover.hard;
    total.soft += cover.soft;
    if (limit && total.hard > limit.hard) return null; // already worse than the best arrangement
  }
  return { placements, cover: total };
}

/**
 * The collision rule (architecture §3.2): each chip rests over its guide's head unless it would cover
 * another chip, any guide, the screen's chrome, leave the screen or end up nearer another guide's head
 * than its own (it would then read as that guide's label); then it takes the nearest nudge up or
 * sideways (down beside its head only when those are blocked) that is clear of all of those and of the
 * painting's path and water; when the only spots clear of the others lie over the path or water, it takes
 * the one that covers least of those. The chips are placed one at a time, starting from each station in
 * turn, and the arrangement that covers least is kept (the map order wins a tie). When nothing is clear (a
 * crowded phone), a chip takes the spot that covers least and is marked not clear. Inputs: the stations
 * and the field. Returns each station's placement. Pure.
 */
export function placeChips(spots: readonly ChipSpot[], field: ChipField): Record<string, ChipPlacement> {
  const guides = spots.map(guideBox); // every guide, its own included
  let best: { placements: Record<string, ChipPlacement>; cover: Cover } | null = null;
  for (let first = 0; first < Math.max(1, spots.length); first++) {
    const run = placeInOrder([...spots.slice(first), ...spots.slice(0, first)], guides, field, best?.cover ?? null); // start from station `first`
    if (run && (!best || less(run.cover, best.cover))) best = run;
    if (best && best.cover.hard === 0 && best.cover.soft === 0) break; // everything clear: no need to look further
  }
  return best?.placements ?? {};
}

/**
 * Where Newton's speech bubble goes: over his head, nudged like a chip, clear of every guide, chip and
 * the chrome. Inputs: the bubble as a spot (Newton's stop, his height, the bubble's size), the stations,
 * their chips' placements and the field. Returns its placement; the map draws it only when it is clear,
 * so on a crowded phone his words are heard and announced but never laid over a place. Pure.
 */
export function placeBubble(bubble: ChipSpot, spots: readonly ChipSpot[], chips: Readonly<Record<string, ChipOffset & { narrow?: boolean; shown?: boolean }>>, field: ChipField): ChipPlacement {
  const drawn = spots.filter((s) => s.w > 0 && chips[s.id]?.shown !== false); // the chips on screen
  const blocked = [...spots.map(guideBox), guideBox(bubble), ...drawn.map((s) => drawnBox(s, chips[s.id] ?? { dx: 0, dy: 0 })), ...field.hard];
  // A bubble may stand over the path or water, and keeps to the near reach: it belongs over Newton's head.
  const { offset, cover } = placeOne({ ...bubble, narrow: undefined }, blocked, { ...field, soft: [] }, [], Number.POSITIVE_INFINITY, false);
  return { ...offset, clear: cover.hard === 0, narrow: false };
}

/**
 * The painting's focal points a nudged chip keeps off, in painting units (`journey.ts`): the water,
 * measured on `public/sprites/jungle/map_<art>_wide.webp` as boxes around the pond and the river, and the
 * painted path's half-width around the trail.
 */
const FOCAL: Record<JourneyLayout["name"], { water: readonly [number, number, number, number][]; pathHalf: number }> = {
  landscape: {
    water: [
      [160, 100, 560, 270], // Lily Pond, round the giant lily pad
      [1460, 230, 204, 200], // the river coming in at the top right
      [1300, 430, 364, 110], // its first bend
      [1170, 540, 360, 90], // past the seesaw's rock
      [1020, 630, 520, 150], // the stepping stones
      [950, 780, 450, 148], // where it leaves the bottom edge
    ],
    pathHalf: 44,
  },
  portrait: {
    water: [
      [200, 0, 728, 110], // the river along the top
      [490, 110, 438, 310], // coming down the right side past the seesaw
      [236, 700, 582, 264], // Lily Pond
      [470, 1560, 458, 104], // the stream at the bottom right
    ],
    pathHalf: 50,
  },
};

/** The sound button the shell lays over the map's top-right corner, in CSS px: the chips keep clear of it. */
const SOUND_BUTTON_PX = 72;

/**
 * What the chips keep clear of on this screen, in CSS px of the journey layer: the visible screen, the
 * chrome (the measured title, buttons, globe and signposts, and the shell's sound button) and the
 * painting's path and water. Inputs: the layout, its trail, where the painting lies on screen, the
 * screen's size and the chrome's boxes in screen px. Changes nothing.
 */
export function chipField(
  layout: JourneyLayout,
  trail: Trail,
  rect: { left: number; top: number; width: number },
  view: { w: number; h: number },
  chrome: readonly Box[],
): ChipField {
  const scale = rect.width / layout.width; // CSS px per painting unit
  const toLayer = (b: Box): Box => ({ x0: b.x0 - rect.left, y0: b.y0 - rect.top, x1: b.x1 - rect.left, y1: b.y1 - rect.top }); // the screen to the journey layer
  const sound: Box = { x0: view.w - SOUND_BUTTON_PX, y0: 0, x1: view.w, y1: SOUND_BUTTON_PX }; // the shell's sound button
  const focal = FOCAL[layout.name];
  const half = focal.pathHalf * scale;
  const path = trail.points.filter((_, i) => i % 6 === 0).map((p) => ({ x0: p.x * scale - half, y0: p.y * scale - half, x1: p.x * scale + half, y1: p.y * scale + half }));
  const water = focal.water.map(([x, y, w, h]) => ({ x0: x * scale, y0: y * scale, x1: (x + w) * scale, y1: (y + h) * scale }));
  return { bounds: toLayer({ x0: 4, y0: 2, x1: view.w - 4, y1: view.h }), hard: [...chrome, sound].map(toLayer), soft: [...path, ...water] };
}

/** A chip's placement as drawn, and whether it shows. */
export interface ChipShown extends ChipPlacement {
  shown: boolean;
}

/**
 * Which chips show, and where (architecture §3.2). Away from calm mode a chip shows where the arrangement
 * found it a clear spot. The focused station's chip shows too when it has a spot clear of every guide and
 * button: when the arrangement gave it none, it is placed on its own (other chips aside) and any chip it
 * then covers is hidden while it is focused; when even that spot would meet a guide or a button it stays
 * hidden, since its name is spoken and in the station's accessible name, and a chip is never drawn over
 * another place. In calm mode only the focused station's chip may show, placed on its own the same way,
 * so with nothing focused the scenery is clear. Inputs: the stations, the field, the arrangement, the
 * focused station (a real focus, hover or touch in calm mode) and calm mode. Returns each station's chip. Pure.
 */
export function chipsShown(
  spots: readonly ChipSpot[],
  field: ChipField,
  placements: Readonly<Record<string, ChipPlacement>>,
  focused: string | null,
  calm: boolean,
): Record<string, ChipShown> {
  const at = (id: string): ChipPlacement => placements[id] ?? { dx: 0, dy: 0, clear: true, narrow: false };
  const out: Record<string, ChipShown> = {};
  const focusSpot = spots.find((s) => s.id === focused);
  let focusBox: Box | null = null; // the focused chip, when it had to be placed on its own
  if (focusSpot && focusSpot.w > 0 && (calm || !at(focusSpot.id).clear)) {
    const { offset, narrow, cover } = placeOne(focusSpot, [...spots.map(guideBox), ...field.hard], field, spots); // clear of every guide and button
    const placed = { ...offset, clear: cover.hard === 0, narrow };
    out[focusSpot.id] = { ...placed, shown: placed.clear };
    if (placed.clear) focusBox = drawnBox(focusSpot, placed);
  }
  for (const s of spots) {
    if (out[s.id]) continue; // the focused chip, placed above
    const p = at(s.id);
    const covered = focusBox !== null && s.w > 0 && shared(drawnBox(s, p), focusBox) > 0; // under the focused chip
    out[s.id] = { ...p, shown: !calm && p.clear && !covered };
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------
// Newton, the trail host
// ---------------------------------------------------------------------------------------------------

/**
 * Newton walking the trail. Each animation step writes his place and hop straight onto the element
 * (one shared clock, no re-render per frame); he greets the child when he arrives and says so through
 * `onArrive` (with null as he sets off). With reduced motion or calm mode he is simply at the station he
 * was sent to, greeting in a still pose.
 */
function TrailHost({
  layout,
  trail,
  target,
  station,
  size,
  still,
  calm,
  reducedMotion,
  onArrive,
}: {
  layout: JourneyLayout;
  trail: Trail;
  target: number;
  station: string;
  size: number;
  still: boolean;
  calm: boolean;
  reducedMotion: boolean;
  onArrive: (station: string | null) => void;
}) {
  const clock = useContext(ClockContext);
  const el = useRef<HTMLDivElement | null>(null);
  const body = useRef<HTMLDivElement | null>(null);
  const at = useRef(target);
  const [walking, setWalking] = useState(false);
  const [greet, setGreet] = useState<{ state: CharacterState; pulse: number }>({ state: "welcome", pulse: 0 });
  // Read in the effects below without making them restart: the station he is heading for, and the parent's callback.
  const stationRef = useRef(station);
  stationRef.current = station;
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;

  const place = useCallback(
    (s: number, lift: number, squash: number, facing: number) => {
      const p = pointAt(trail, s);
      const node = el.current;
      if (node) {
        node.style.left = pctX(layout, p.x);
        node.style.top = pctY(layout, p.y - lift);
      }
      if (body.current) {
        const sx = (1 + squash) * (facing < 0 ? -1 : 1);
        body.current.style.transform = `scale(${sx.toFixed(3)}, ${(1 - squash).toFixed(3)})`;
      }
    },
    [layout, trail],
  );

  // A new trail (the phone turned) seats Newton straight on his station; a new target makes him
  // walk instead (the effect below), so the target is read here but deliberately not a dependency.
  // The first time the map opens he walks in from the bottom of the trail to his station, so the
  // child sees him follow the path; with reduced motion or calm mode he is simply there.
  const entered = useRef(false);
  useLayoutEffect(() => {
    at.current = entered.current || still ? target : 0;
    entered.current = true;
    place(at.current, 0, 0, 1);
    if (at.current === target) arriveRef.current(stationRef.current); // seated: he has arrived
  }, [place]);

  useEffect(() => {
    const from = at.current;
    if (from === target) return;
    if (still) {
      at.current = target;
      place(target, 0, 0, target >= from ? 1 : -1);
      setGreet((g) => ({ state: "welcome", pulse: g.pulse + 1 }));
      arriveRef.current(stationRef.current); // there at once
      return;
    }
    const started = clock.now();
    setWalking(true);
    setGreet((g) => ({ state: "idle", pulse: g.pulse }));
    arriveRef.current(null); // on his way
    const unsubscribe = clock.subscribe((now) => {
      const f = walkFrame(trail, from, target, now - started);
      at.current = f.s;
      place(f.s, f.lift, f.squash, f.facing);
      if (f.done) {
        unsubscribe();
        setWalking(false);
        setGreet((g) => ({ state: "welcome", pulse: g.pulse + 1 }));
        arriveRef.current(stationRef.current); // he has arrived
      }
    });
    return () => {
      unsubscribe();
      setWalking(false);
    };
  }, [target, still, clock, trail, place]);

  return (
    <div
      ref={el}
      data-testid="map-host"
      data-station={station}
      data-walking={walking ? "true" : "false"}
      aria-hidden="true"
      // Under the stations, so a guide or a label chip is never hidden behind him where they meet on a phone.
      className="pointer-events-none absolute z-20"
      style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size * 0.95 }}
    >
      <span className="absolute block" style={GROUND_SHADOW} />
      <div ref={body} style={{ transformOrigin: "50% 95%" }}>
        <Character animal="newton" state={greet.state} pulse={greet.pulse} size={size} calm={calm} reducedMotion={reducedMotion} />
      </div>
    </div>
  );
}

/** The soft shadow a guide casts on its painted stage, so it stands in the world instead of floating. */
const GROUND_SHADOW: CSSProperties = {
  left: "16%",
  right: "16%",
  bottom: -3,
  height: "14%",
  borderRadius: "50%",
  background: "radial-gradient(closest-side, rgba(20, 40, 20, 0.5), rgba(20, 40, 20, 0))",
};

/**
 * The mark of Newton's pick, under the stations: a soft trail of glowing leaves from his stop on the
 * path to the suggested guide's stage, or, under reduced motion or calm mode, a still ring round that
 * stage. Inputs: the stop and the stage in CSS px of the journey layer, the guide's size and the layer's
 * size. Decorative; the station's description and Newton's words carry the meaning.
 */
function PickMark({ regionId, from, to, guide, width, height, still }: { regionId: string; from: { x: number; y: number }; to: { x: number; y: number }; guide: number; width: number; height: number; still: boolean }) {
  const ring = (
    // The ring round the guide's feet: a thick yellow band inside a thin ink edge, so it reads on any painting.
    <g>
      <ellipse cx={to.x} cy={to.y} rx={guide * 0.6} ry={guide * 0.2} fill="none" stroke={PALETTE.ink} strokeWidth={7} opacity={0.7} />
      <ellipse cx={to.x} cy={to.y} rx={guide * 0.6} ry={guide * 0.2} fill="none" stroke={OKABE_ITO.yellow} strokeWidth={4} />
    </g>
  );
  if (still) {
    return (
      <svg data-testid="pick-ring" data-region={regionId} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-[5]" width={width} height={height}>
        {ring}
      </svg>
    );
  }
  const leaves = 6; // leaves along the way from Newton's stop to the guide
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI; // each leaf points along the way
  return (
    <svg data-testid="pick-trail" data-region={regionId} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-[5]" width={width} height={height}>
      {Array.from({ length: leaves }, (_, i) => {
        const t = (i + 1) / (leaves + 1); // evenly spaced, clear of both ends
        const x = from.x + (to.x - from.x) * t;
        const y = from.y + (to.y - from.y) * t;
        return (
          <ellipse
            key={i} // the leaves are a fixed row, never reordered
            cx={x}
            cy={y}
            rx={Math.max(6, guide * 0.1)}
            ry={Math.max(3, guide * 0.05)}
            transform={`rotate(${angle.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`}
            fill={OKABE_ITO.yellow}
            stroke={PALETTE.ink}
            strokeWidth={1.5}
          >
            {/* A glow that runs along the leaves toward the guide, slowly. */}
            <animate attributeName="opacity" values="0.35;1;0.35" dur="2.4s" begin={`${(i * 0.3).toFixed(1)}s`} repeatCount="indefinite" />
          </ellipse>
        );
      })}
      {ring}
    </svg>
  );
}

interface StationProps {
  region: Region;
  index: number;
  layout: JourneyLayout;
  /** The guide's height on screen, in CSS px (a share of the map's drawn width). */
  guideSize: number;
  focused: boolean;
  /** Newton's pick: its description says so. */
  suggested: boolean;
  /** Reduced motion or calm mode: the focused place changes size at once instead of growing. */
  still: boolean;
  calm: boolean;
  reducedMotion: boolean;
  /** The chip's nudge from its resting spot over the guide's head, its form, and whether it shows. */
  offset: ChipShown;
  /** Calm mode, with the station not focused: its chip stays hidden so the scenery is clear. */
  calmHidden: boolean;
  /** Hands the chip's ruler (its usual form, never seen) to the solver, which measures it. */
  chipRef: (el: HTMLElement | null) => void;
  onChoose: () => void;
  /** The child points at the station: keyboard focus, a hover or a touch. */
  onFocusStation: () => void;
  /** The child stops pointing at it: focus leaves, or the pointer moves off. */
  onLeaveStation: () => void;
}

/** The label chip's plate: a 70% ink plate with a white edge, the topic in bold white Atkinson, centred. */
const CHIP_CLASS =
  "block w-max rounded-2xl border-2 border-white/80 bg-jg-ink/70 px-2 py-0.5 text-center font-bold leading-[1.15] text-white shadow-[0_2px_0_rgba(43,35,64,0.25)]";

/** The subject as a small white pill, its picture and its word (MATH), so it never rests on colour. */
function SubjectPill({ subject, word, fontPx, testId }: { subject: Place["subject"]; word: string; fontPx: number; testId?: string }) {
  return (
    <span
      data-testid={testId}
      className="mr-[0.25em] inline-flex items-center gap-[0.2em] rounded-full border border-jg-ink bg-white px-1 align-[0.12em] font-black uppercase leading-[1.3] tracking-wide text-jg-ink"
      style={{ fontSize: `${PILL_SCALE}em` }}
    >
      <SubjectIcon subject={subject} size={Math.round(fontPx * PILL_SCALE * 1.25)} />
      {word}
    </span>
  );
}

/**
 * One place on the map, like a storybook adventure map: the region's guide stands on the stage
 * painted for it (Rhythm on the giant lily pad, Beaker on the grove's platform), with its label chip
 * over its head saying what it teaches. The whole place is the button (the chip included, so tapping
 * the words plays too), and every place is always open. In calm mode the chip shows only while the
 * station is focused, so the scenery is clear.
 */
function Station({ region, index, layout, guideSize, focused, suggested, still, calm, reducedMotion, offset, calmHidden, chipRef, onChoose, onFocusStation, onLeaveStation }: StationProps) {
  const look = STATION_LOOK[region.id] ?? STATION_LOOK.number_meadow; // the sentence a screen reader hears
  const label = { ...stationLabel(region.id), topic: chipTopic(stationLabel(region.id).topic) }; // the subject word and topic on the chip
  const subject = JUNGLE_PLACES.get(region.id)?.subject ?? "math"; // the chip's subject picture
  const stage = layout.stages[region.id];
  const guide = ANIMALS[region.guide];
  // The guide waves each time the child comes to the place.
  const [pulse, setPulse] = useState(0);
  const wasFocused = useRef(focused);
  useEffect(() => {
    if (focused && !wasFocused.current) setPulse((p) => p + 1);
    wasFocused.current = focused;
  }, [focused]);
  const guideState: CharacterState = focused && pulse > 0 ? "welcome" : "idle";
  const fontPx = chipFontPx(guideSize);
  // A chip shows unless calm mode keeps the scenery clear, or (a crowded screen) it found no spot clear of
  // the other chips and guides even in its narrow form; every name is spoken all the same.
  const hidden = !offset.shown;
  const usualWidth = chipMaxWidth(guideSize, label.topic, fontPx); // the chip's usual widest
  // Drawn narrow, the chip is exactly its narrowest two-line width (its words are wider, so they wrap).
  const drawnWidth = offset.narrow ? chipNarrowWidth(label.topic, fontPx) : usualWidth;

  const style = {
    left: pctX(layout, stage.x),
    top: pctY(layout, stage.y),
    transform: "translate(-50%, -100%)",
    "--i": index,
  } as CSSProperties;
  // The focused guide grows a little from its feet; its chip does not, so the solver's spacing holds.
  const grow: CSSProperties = {
    width: guideSize,
    height: guideSize,
    transform: focused ? `scale(${FOCUS_GROW})` : undefined,
    transformOrigin: "50% 100%",
    transition: still ? "none" : "transform 260ms cubic-bezier(.34,1.56,.64,1)",
  };

  return (
    <button
      type="button"
      data-testid={`region-${region.id}`}
      data-focused={focused ? "true" : "false"}
      data-suggested={suggested ? "true" : "false"}
      data-wiggle=""
      // Read aloud as the place and what it teaches, e.g. "Banana Grove. Math, counting." (the label's spoken form).
      aria-label={spokenLabel(region.id)}
      aria-describedby={`practise-${region.id}`}
      onClick={onChoose}
      onMouseEnter={onFocusStation}
      onMouseLeave={onLeaveStation}
      onTouchStart={onFocusStation}
      onFocus={onFocusStation}
      onBlur={onLeaveStation}
      className={`jg-station jg-card-in absolute flex cursor-pointer flex-col items-center border-0 bg-transparent p-0 ${focused ? "z-30" : "z-[25]"}`}
      style={style}
    >
      {/* The label chip over the guide's head, nudged clear of its neighbours by the solver. */}
      <span
        data-testid={`chip-${region.id}`}
        data-clear={offset.clear ? "true" : "false"}
        data-shown={offset.shown ? "true" : "false"}
        data-narrow={offset.narrow ? "true" : "false"}
        className="absolute bottom-full left-1/2"
        style={{ marginBottom: CHIP_GAP + (FOCUS_GROW - 1) * guideSize, transform: `translate(calc(-50% + ${offset.dx}px), ${offset.dy}px)`, visibility: hidden ? "hidden" : "visible" }}
      >
        <span
          data-testid={`topic-${region.id}`}
          data-calm-hidden={calmHidden ? "true" : "false"}
          data-crowded={!calmHidden && !offset.shown ? "true" : "false"}
          aria-hidden="true" // the button's own label already says all of this aloud
          className={`${CHIP_CLASS} ${focused ? "jg-pulse" : ""}`}
          style={{ maxWidth: drawnWidth, fontSize: fontPx }}
        >
          <SubjectPill subject={subject} word={label.subject} fontPx={fontPx} testId={`subject-${region.id}`} />
          {label.topic}
        </span>
      </span>
      {/* The chip's ruler: the chip in its usual form, never seen, which the solver measures (the drawn chip may be narrow). */}
      <span ref={chipRef} data-chip-ruler="" aria-hidden="true" className={`${CHIP_CLASS} pointer-events-none invisible absolute top-0 left-0`} style={{ maxWidth: usualWidth, fontSize: fontPx }}>
        <SubjectPill subject={subject} word={label.subject} fontPx={fontPx} />
        {label.topic}
      </span>
      <span id={`practise-${region.id}`} className="sr-only">
        {look.practise} with {guide.name}.{suggested ? " Newton suggests this place." : ""}
      </span>
      {/* the guide on its stage */}
      <span aria-hidden="true" className="relative block" style={grow}>
        <span className="absolute block" style={GROUND_SHADOW} />
        <span className="relative block">
          <Character animal={region.guide} state={guideState} pulse={pulse} size={guideSize} calm={calm} reducedMotion={reducedMotion} />
        </span>
      </span>
    </button>
  );
}

/** True while the element or any of its ancestors is `inert` (the shell makes the map inert under a story moment). */
function useInert(ref: RefObject<HTMLElement | null>): boolean {
  const [inert, setInert] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof MutationObserver === "undefined") return;
    const read = () => setInert(el.closest("[inert]") !== null);
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.body, { attributes: true, attributeFilter: ["inert"], subtree: true });
    return () => observer.disconnect();
  }, [ref]);
  return inert;
}

/** The longest Newton holds a tap while he says the station's label and welcome, in ms (a second tap goes at once). */
export const TAP_HOLD_MAX_MS = 4000;

/** Newton's latest words on the map: the offer at his pick, or the welcome after a tap. */
interface Said {
  text: string;
  regionId: string;
}

export default function WorldMapView({
  mastery,
  onStartRegion,
  onOpenCollection,
  onOpenJournal,
  onOpenSettings,
  onOpenSandbox,
  reducedMotion = false,
  calmMode = false,
  returnTo = null,
  onOpenWorld,
  onSignpost,
  audioEnabled = false,
  greeting = "Tap a place to play!", // the instruction when the shell gives none
  buddy,
  suggested,
  offerWait = false,
}: WorldMapViewProps) {
  // Newton's pick: the shell's, or one worked out from mastery alone when the shell gives none.
  const fallbackPick = useMemo(() => (suggested === undefined ? (newtonsPick(mastery, { lastSeenAt: {}, now: 0 }, [])?.regionId ?? null) : null), [suggested, mastery]);
  const pick = suggested === undefined ? fallbackPick : suggested;

  const layout = useLayout();
  const trail = useMemo(() => buildTrail(layout.controls), [layout]);
  const still = usePoseOnly(reducedMotion, calmMode);
  const [active, setActive] = useState(() => pick ?? startStation(mastery));
  const childMoved = useRef(false); // the child has pointed at a station: Newton follows them, not the pick
  useEffect(() => {
    if (pick && !childMoved.current) setActive(pick); // a pick that arrives later still draws Newton there
  }, [pick]);

  // The station the child is pointing at right now (keyboard focus, a hover or a touch), apart from Newton's
  // stop: in calm mode only its chip shows, and keyboard focus put back on a station counts too.
  const [pointed, setPointed] = useState<string | null>(null);
  // Back from a region: focus its station again, so a keyboard player keeps their place. Newton stays on
  // his way to the pick: only the child's own pointing moves him.
  const restoring = useRef(false);
  useEffect(() => {
    if (!returnTo) return;
    restoring.current = true;
    document.querySelector<HTMLElement>(`[data-testid="region-${returnTo}"]`)?.focus({ preventScroll: true });
    restoring.current = false;
  }, [returnTo]);
  const pointAtStation = useCallback((id: string) => {
    setPointed(id);
    if (restoring.current) return; // focus put back by the map, not the child: Newton stays where he is
    childMoved.current = true;
    setActive(id);
  }, []);
  // Pointing stops: the station still holding keyboard focus, if any, is the one pointed at.
  const leaveStation = useCallback((id: string) => {
    const held = document.activeElement?.getAttribute("data-testid")?.match(/^region-(.+)$/)?.[1] ?? null; // the focused station
    setPointed((p) => (p === id ? (held !== id ? held : p) : p));
  }, []);

  const stopIndex = layout.stops[active] ?? 1;
  // The painting fills the screen (`mapPlacement`); the stations are laid over the same rectangle, and
  // guides are drawn at a share of the painting's width, so they stand on their stages on every screen.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null); // the button bar along the bottom, measured so the south arrow stands above it
  const [view, setView] = useState({ w: 1280, h: 800 });
  const [navTop, setNavTop] = useState(72); // how far the button bar's top edge is from the bottom of the map, in CSS px
  // A sideways phone: compact header, one-row buttons and smaller banners give the map more height.
  const shortScreen = useShortScreen() && layout.name === "landscape";
  const rect = useMemo(
    () => mapPlacement(layout, view.w, view.h, shortScreen ? SHORT_FRAME : undefined),
    [layout, view.w, view.h, shortScreen],
  );
  const guideSize = Math.max(56, Math.round(rect.width * layout.guideShare));
  const target = lengthAtControl(trail, stopIndex);

  // The chip solver's measurements: each chip's size, and the screen's chrome (title, buttons, arrows) in CSS px of the map.
  const chipEls = useRef(new Map<string, HTMLElement>());
  const [chipSizes, setChipSizes] = useState<Record<string, { w: number; h: number }>>({});
  const [chrome, setChrome] = useState<Box[]>([]);
  const measure = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    setView((v) => (v.w === (el.clientWidth || 1280) && v.h === (el.clientHeight || 800) ? v : { w: el.clientWidth || 1280, h: el.clientHeight || 800 }));
    const root = el.getBoundingClientRect();
    const nav = navRef.current; // the button bar
    if (nav && el.clientHeight) setNavTop(Math.round(root.bottom - nav.getBoundingClientRect().top)); // its top edge, measured from the map's bottom
    const sizes: Record<string, { w: number; h: number }> = {};
    for (const [id, chip] of chipEls.current) sizes[id] = { w: chip.offsetWidth, h: chip.offsetHeight }; // unaffected by the nudge's transform
    setChipSizes((old) => (REGIONS.every((r) => old[r.id]?.w === sizes[r.id]?.w && old[r.id]?.h === sizes[r.id]?.h) ? old : sizes));
    const boxes = [...el.querySelectorAll<HTMLElement>('header, nav, [data-testid="globe-button"], [data-testid^="signpost-"]')]
      .map((n) => n.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
      .map((r) => ({ x0: r.left - root.left, y0: r.top - root.top, x1: r.right - root.left, y1: r.bottom - root.top }));
    setChrome((old) => (JSON.stringify(old) === JSON.stringify(boxes) ? old : boxes));
  }, []);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const chip of chipEls.current.values()) ro.observe(chip); // a chip grows when its font loads
    return () => ro.disconnect();
  }, [measure]);
  useLayoutEffect(measure, [measure, guideSize, layout.name, calmMode]); // new sizes after a turn or a resize
  useEffect(() => {
    void document.fonts?.ready.then(measure); // Atkinson Hyperlegible arriving widens the chips
  }, [measure]);

  const scale = rect.width / layout.width; // CSS px per painting unit
  // Every station as the solver sees it, and what the chips keep clear of, in CSS px of the journey layer.
  const { spots, field } = useMemo(() => {
    const spots: ChipSpot[] = REGIONS.map((r) => {
      const stage = layout.stages[r.id];
      const size = chipSizes[r.id] ?? { w: 0, h: 0 };
      return { id: r.id, x: stage.x * scale, feetY: stage.y * scale, guide: guideSize, w: size.w, h: size.h, narrow: narrowChip(guideSize, chipTopic(stationLabel(r.id).topic), size) };
    });
    return { spots, field: chipField(layout, trail, rect, view, chrome) };
  }, [chipSizes, chrome, guideSize, layout, rect, scale, trail, view]);
  const offsets = useMemo(() => placeChips(spots, field), [spots, field]);
  // The chip that must show if it can: the station pointed at, or (away from calm mode) Newton's stop.
  const chipFocus = calmMode ? pointed : (pointed ?? active);
  const shownChips = useMemo(() => chipsShown(spots, field, offsets, chipFocus, calmMode), [spots, field, offsets, chipFocus, calmMode]);

  // Newton's words: the offer when he first stands at his pick, the welcome after a tap.
  const [arrivedAt, setArrivedAt] = useState<string | null>(null);
  const [said, setSaid] = useState<Said | null>(null);
  const inert = useInert(rootRef);
  const offered = useRef(false);
  useEffect(() => {
    if (offered.current || !pick || arrivedAt !== pick || offerWait || inert) return; // not yet: on his way, or another voice has the floor
    offered.current = true; // once per visit to the map
    const line = offerLine(pick);
    setSaid({ text: line, regionId: pick });
    if (audioEnabled) void speakText(line, MAP_VOICE);
  }, [pick, arrivedAt, offerWait, inert, audioEnabled]);

  // A tap: Newton welcomes the child there, the same for every place, and reads the station's label. With
  // its recorded clip ready he holds the start until he has said it, at most `TAP_HOLD_MAX_MS` (the welcome
  // comes first, so a cut never lands in it); a second tap goes at once. With no clip (a line still waiting
  // in the narration ledger, or the sprite not loaded) he says nothing and the place opens straight away:
  // the device voice gives no end signal, so the line would be cut by the activity's first ask a moment
  // later, and that ask is the better first thing to hear.
  const holding = useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  useEffect(() => () => {
    if (holding.current) clearTimeout(holding.current.timer); // leaving the map: nothing starts late
  }, []);
  const choose = useCallback(
    (id: string) => {
      const start = (regionId: string) => {
        if (holding.current) clearTimeout(holding.current.timer);
        holding.current = null;
        onStartRegion(regionId); // every place is open: a tap always plays
      };
      if (holding.current) return start(id); // tapped again while Newton talks: go now
      childMoved.current = true;
      setActive(id);
      setSaid({ text: welcomeLine(id), regionId: id });
      if (!audioEnabled) return start(id);
      const line = tapLine(id);
      const hold = narrationDurationMs(line, MAP_VOICE); // the clip's length, or null with no clip yet
      if (hold === null) return start(id); // nothing said: a line that would be cut is not started
      void speakText(line, MAP_VOICE);
      holding.current = { id, timer: setTimeout(() => start(id), Math.min(hold, TAP_HOLD_MAX_MS)) };
    },
    [audioEnabled, onStartRegion],
  );

  // Where Newton's words are drawn: a bubble over his head while he stands at the station they are
  // about, placed like a chip and shown only where it covers no place, chip or button.
  const showBubble = said !== null && arrivedAt === said.regionId && active === said.regionId;
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const [bubbleSize, setBubbleSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = bubbleRef.current; // the bubble, once it is drawn
    const size = el ? { w: el.offsetWidth, h: el.offsetHeight } : { w: 0, h: 0 };
    setBubbleSize((old) => (old.w === size.w && old.h === size.h ? old : size));
  }, [showBubble, said, guideSize]);
  const bubble = useMemo(() => {
    if (!showBubble || !said) return null;
    const stop = pointAt(trail, lengthAtControl(trail, layout.stops[said.regionId] ?? 1)); // where Newton stands
    const spot: ChipSpot = { id: "newton", x: stop.x * scale, feetY: stop.y * scale + guideSize * 0.05, guide: guideSize, ...bubbleSize };
    const placed = placeBubble(spot, spots, shownChips, field); // clear of every guide and every chip on screen
    return { box: chipBox(spot, placed), clear: placed.clear && bubbleSize.w > 0 };
  }, [showBubble, said, trail, layout, scale, guideSize, bubbleSize, spots, shownChips, field]);

  // The pick's mark: from Newton's stop on the path to the guide's stage, in CSS px of the journey layer.
  const pickMark = useMemo(() => {
    if (!pick) return null;
    const stop = pointAt(trail, lengthAtControl(trail, layout.stops[pick] ?? 1));
    const stage = layout.stages[pick];
    if (!stage) return null;
    return { from: { x: stop.x * scale, y: stop.y * scale }, to: { x: stage.x * scale, y: stage.y * scale } };
  }, [pick, trail, layout, scale]);

  // On an upright phone the buttons stand in one row, each friend above its word; on a sideways
  // phone each friend sits beside its word, so the row stays one button tall and covers no place.
  const compact = layout.name === "portrait" || shortScreen;
  const navIcon = shortScreen ? 36 : compact ? 40 : 50;
  const navButton = shortScreen
    ? `${jungleButton.secondary} min-w-0 flex-1 gap-1 px-2 text-base leading-tight`
    : compact
      ? `${jungleButton.secondary} min-w-0 flex-1 flex-col gap-0 px-1 py-1 text-sm leading-tight`
      : `${jungleButton.secondary} pl-2`;

  return (
    <div
      ref={rootRef}
      data-testid="world-map"
      data-still={still ? "true" : "false"}
      data-suggested={pick ?? ""}
      onAnimationEnd={measure} // the arrows and buttons slide in: measure where they rest
      className="relative h-[100dvh] w-full select-none overflow-hidden"
    >
      <MapBackdrop layout={layout} rect={rect} calm={calmMode} reducedMotion={reducedMotion} />

      {/* The World map button, always in the top-left corner (the sound button has the top-right). */}
      {onOpenWorld && (
        <div className="absolute top-2 left-3 z-30 short:top-1 short:left-2">
          <GlobeButton onOpen={onOpenWorld} /> {/* opens the World map */}
        </div>
      )}
      {/* A small see-through title in the top-left corner (beside the globe), so the painting, not the words, fills the screen. */}
      <header className={`absolute top-2 z-20 flex items-baseline gap-2 whitespace-nowrap max-[480px]:flex-col max-[480px]:items-start max-[480px]:gap-0 ${onOpenWorld ? "left-[4.5rem] short:left-[4.25rem]" : "left-3"} rounded-2xl border-2 border-jg-ink/50 bg-white/70 px-3 py-1 text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.2)] backdrop-blur-sm short:top-1 ${onOpenWorld ? "" : "short:left-2"} short:px-2 short:py-0.5`}>
        {/* the game's name, with the child's buddy beside it when one is picked */}
        <h1 className="m-0 flex items-center gap-1 text-xl font-black tracking-tight md:text-2xl short:text-base!">
          {buddy && buddy.src !== "" && <img data-testid="map-buddy" src={buddy.src} alt={`${buddy.name}, your buddy`} className="h-7 w-7 object-contain short:h-5 short:w-5" />} {/* the buddy, small */}
          {buddy && buddy.src === "" && (
            // A Mathling with no picture yet: its name on a small card, never a made-up drawing.
            <span data-testid="map-buddy" data-name-card="true" className="rounded-full border-2 border-jg-ink bg-jg-lemon px-1.5 text-sm leading-tight short:text-xs">
              {buddy.name}
              <span className="sr-only">, your buddy</span>
            </span>
          )}
          Mathlings Jungle
        </h1>
        {/* the one instruction, smaller, with the child's name when there is one */}
        <p data-testid="map-greeting" className="m-0 text-sm font-bold opacity-80 md:text-base short:text-xs!">{greeting}</p>
      </header>

      {/* What Newton says on the map, for a screen reader (his offer, then the welcome after a tap). */}
      <output data-testid="map-voice" className="sr-only">
        {said?.text ?? ""}
      </output>

      <div
        data-testid="journey"
        data-layout={layout.name}
        className="absolute z-10"
        style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
      >
        {pick && pickMark && (
          <PickMark regionId={pick} from={pickMark.from} to={pickMark.to} guide={guideSize} width={rect.width} height={rect.height} still={still} />
        )}
        <TrailHost layout={layout} trail={trail} target={target} station={active} size={guideSize} still={still} calm={calmMode} reducedMotion={reducedMotion} onArrive={setArrivedAt} />
        {REGIONS.map((region, index) => (
          <Station
            key={region.id}
            region={region}
            index={index}
            layout={layout}
            guideSize={guideSize}
            focused={active === region.id}
            suggested={pick === region.id}
            still={still}
            calm={calmMode}
            reducedMotion={reducedMotion}
            offset={shownChips[region.id] ?? { dx: 0, dy: 0, clear: true, narrow: false, shown: true }}
            calmHidden={calmMode && pointed !== region.id}
            chipRef={(el) => {
              if (el) chipEls.current.set(region.id, el);
              else chipEls.current.delete(region.id);
            }}
            onFocusStation={() => pointAtStation(region.id)}
            onLeaveStation={() => leaveStation(region.id)}
            onChoose={() => choose(region.id)}
          />
        ))}
        {/* Newton's words over his head (the status line above says them to a screen reader). */}
        {said && bubble && (
          <div
            ref={bubbleRef}
            data-testid="map-offer"
            data-region={said.regionId}
            data-clear={bubble.clear ? "true" : "false"}
            aria-hidden="true"
            className="pointer-events-none absolute z-40 w-max"
            style={{ left: bubble.box.x0, top: bubble.box.y0, maxWidth: Math.min(view.w - 16, 340), visibility: bubble.clear ? "visible" : "hidden" }}
          >
            <div key={said.text} className="jg-pop rounded-[20px] border-[3px] border-jg-ink bg-white px-3 py-1 text-center text-base font-bold leading-snug text-jg-ink shadow-[0_4px_0_rgba(43,35,64,0.2)]">
              {said.text}
            </div>
          </div>
        )}
      </div>

      {/* The Jungle's signposts at the map's edges, placed clear of the title, the sound button, the stations and the button bar. */}
      {onSignpost && (
        <Signposts
          landId={HOME_LAND}
          onGo={onSignpost}
          audioEnabled={audioEnabled}
          calm={calmMode}
          reducedMotion={reducedMotion}
          edgeStyle={{
            // The north arrow stands at the top right, clear of the stations' cards in the middle: upright below the sound button, sideways left of it.
            top: layout.name === "portrait" ? { top: 64, right: 4, left: "auto", translate: "none" } : { top: shortScreen ? 2 : 6, right: 72, left: "auto", translate: "none" },
            // The south arrow stands just above the button bar; upright it moves to the right corner, clear of the first station.
            bottom: layout.name === "portrait" ? { bottom: navTop + 4, right: 4, left: "auto", translate: "none" } : { bottom: navTop + 4 },
            right: { right: 4 }, // a little in from the right edge
            left: { left: 4 }, // a little in from the left edge
          }}
        />
      )}

      <nav ref={navRef} aria-label="More" className={`absolute inset-x-3 bottom-3 z-20 flex justify-center short:bottom-2 ${compact ? "gap-2" : "flex-wrap gap-3"}`}>
        {onOpenSandbox && (
          <button type="button" data-testid="open-sandbox" data-wiggle="" onClick={onOpenSandbox} className={navButton}>
            <span aria-hidden="true" className="-my-2 block">
              <Character animal="palette" state="idle" size={navIcon} calm={calmMode} reducedMotion />
            </span>
            Free play
          </button>
        )}
        <button
          type="button"
          data-testid="open-collection"
          data-wiggle=""
          onClick={onOpenCollection}
          className={navButton}
          style={{ background: PALETTE.peach }}
        >
          <span aria-hidden="true" className="-my-2 block">
            <Character animal="journey" state="idle" size={navIcon} calm={calmMode} reducedMotion />
          </span>
          Jungle Friends
        </button>
        {onOpenJournal && (
          <button
            type="button"
            data-testid="open-journal"
            data-wiggle=""
            onClick={onOpenJournal}
            className={navButton}
            style={{ background: PALETTE.mint }}
          >
            <span aria-hidden="true" className="-my-2 block">
              <Character animal="echo" state="idle" size={navIcon} calm={calmMode} reducedMotion />
            </span>
            My Journal
          </button>
        )}
        <button
          type="button"
          data-testid="open-settings"
          data-wiggle=""
          aria-label="Grown-ups"
          onClick={onOpenSettings}
          className={navButton}
          style={{ background: PALETTE.lavender }}
        >
          <span aria-hidden="true" className="-my-2 block">
            <Character animal="sage" state="idle" size={navIcon} calm={calmMode} reducedMotion />
          </span>
          Grown-ups
        </button>
      </nav>
    </div>
  );
}
