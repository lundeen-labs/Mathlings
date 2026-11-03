/**
 * Where the child is in the story, derived from skill mastery, the stamps already earned and which
 * skills have items to play, and nothing else (so the story can never disagree with the learning
 * engine or the rewards), and which story moment is due on the map.
 *
 * Place states: `helped` (every skill it asks for mastered: a stamp), `open` (playable now; every live
 * place of an open land is, since nothing is ever locked), `charted` (its land is still being built,
 * or the place is a charted area of an open land). A land is helped when every live place that asks
 * for something is: a charted area (`Place.charted`) counts toward nothing until it ships.
 *
 * What a place asks for is its goal (`placeGoal`): its skills that have at least one item to play
 * (`content/index.ts` `SKILLS_WITH_ITEMS`). A skill with nothing to play yet (Quick looks, until its
 * kinds ship in Wave 1b) asks nothing, so it never blocks a stamp, and a place with nothing to play
 * yet is never named as the next one to visit. A goal grows as items ship, so a stamp once earned is
 * kept: the places and lands whose thank-you sticker, background or land sticker the child owns stay
 * helped (`placesKept`, `landsKept`, from `rewards/earn.ts` `stampsKept`). Nothing is ever taken back.
 *
 * Story moments (beats), shown one at a time on the map, each once:
 *   prologue      Newton tells why the Mathlings are hiding and points at the first place.
 *   arrive_land   arriving in a newly opened land (after the Jungle).
 *   place_helped  the guide says thank you, a stamp goes in the journal, Newton points onward.
 *   land_helped   the souvenir, and a glimpse of the next land's vehicle.
 *   visit_back    a friend asks the child back when a mastered skill is due for review
 *                 ("Beaker misses you!", never "you forgot"); keyed by day, so at most one a day.
 * Mastery decides the order; nothing is gated by time, and nothing is lost by skipping a moment.
 */

import { SKILLS_WITH_ITEMS } from "../content/index"; // the skills with at least one item to play
import { MASTERY_THRESHOLD } from "../core/constants";
import type { SkillId } from "../core/types";
import type { AnimalId } from "../game/characters/types";
import { LANDS, livePlaces } from "./lands"; // the World's lands, and the filter that skips charted areas
import type { Beat, Land, Place } from "./types";

export type PlaceState = "helped" | "open" | "charted";

export interface StoryInput {
  /** P(known) per skill. */
  pKnown: Readonly<Record<SkillId, number>>;
  /** Mastered skills now due for review (mastery/retention.ts `isDueForReview`). */
  dueReview?: ReadonlySet<SkillId>;
  /**
   * Skills mastered at some point (their Mathling is in the collection). P(known) can dip below the
   * mastery bar after one review slip; a stamp, once earned, is never taken back.
   */
  earned?: ReadonlySet<SkillId>;
  /**
   * Places whose stamp was earned before (the child owns their thank-you sticker or background). They
   * stay helped when their goal later grows, because a skill that had nothing to play gained items.
   */
  placesKept?: ReadonlySet<string>;
  /** Lands helped before (the child owns their land sticker or map): helped for good. */
  landsKept?: ReadonlySet<string>;
  /** Skills with at least one item to play; `SKILLS_WITH_ITEMS` by default. Tests pass a later wave's set. */
  playable?: ReadonlySet<SkillId>;
  /** Today's date as YYYY-MM-DD, for the once-a-day review visit. */
  today?: string;
}

export interface StoryState {
  places: Record<string, PlaceState>;
  /** Lands whose places are all helped. */
  helpedLands: string[];
  /** The land the child is in: the first open land not yet helped (the last open one when all are). */
  currentLand: Land;
  /** Places with a stamp, in story order. */
  stamps: string[];
  /** Souvenirs earned, in story order. */
  souvenirs: string[];
}

export function masteredSkills(pKnown: Readonly<Record<SkillId, number>>): Set<SkillId> {
  return new Set(Object.entries(pKnown).filter(([, p]) => p >= MASTERY_THRESHOLD).map(([s]) => s));
}

/**
 * What a place asks the child to master today: its skills that have at least one item to play, in
 * the place's own order. Inputs: the place and the playable skills (`SKILLS_WITH_ITEMS` by default).
 * Returns an empty list for a place with nothing to play yet. Changes nothing.
 */
export function placeGoal(place: Place, playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS): SkillId[] {
  return place.skills.filter((s) => playable.has(s)); // a skill with nothing to play asks nothing
}

export function placeState(land: Land, place: Place, mastered: ReadonlySet<SkillId>, playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS): PlaceState {
  if (land.status !== "open" || place.charted) return "charted"; // a land being built, or a designed area not playable yet
  const goal = placeGoal(place, playable); // what the place asks for today
  if (goal.length > 0 && goal.every((s) => mastered.has(s))) return "helped";
  return "open"; // nothing is locked: every live place of an open land can be played
}

export function storyState(input: StoryInput, lands: readonly Land[] = LANDS): StoryState {
  const mastered = masteredSkills(input.pKnown);
  for (const s of input.earned ?? []) mastered.add(s);
  const playable = input.playable ?? SKILLS_WITH_ITEMS;
  const places: Record<string, PlaceState> = {};
  const helpedLands: string[] = [];
  const stamps: string[] = [];
  const souvenirs: string[] = [];
  for (const land of lands) {
    for (const p of land.places) {
      const state = placeState(land, p, mastered, playable);
      places[p.id] = state === "open" && input.placesKept?.has(p.id) ? "helped" : state; // a stamp once earned is kept
      if (places[p.id] === "helped") stamps.push(p.id);
    }
    // The places that count: live ones that ask for something today, or whose stamp is kept. Charted
    // areas never count, and neither does a place with nothing to play yet.
    const asking = livePlaces(land).filter((p) => places[p.id] === "helped" || placeGoal(p, playable).length > 0);
    const helped = asking.length > 0 && asking.every((p) => places[p.id] === "helped");
    if (land.status === "open" && (helped || input.landsKept?.has(land.id))) {
      helpedLands.push(land.id);
      souvenirs.push(land.souvenir);
    }
  }
  const open = lands.filter((l) => l.status === "open");
  const currentLand = open.find((l) => !helpedLands.includes(l.id)) ?? open[open.length - 1] ?? lands[0];
  return { places, helpedLands, currentLand, stamps, souvenirs };
}

const speakerOf = (place: Place): AnimalId => place.guide.sprite ?? "newton";

/**
 * The next place in story order that is open, not yet helped, and has something to play: a place
 * whose skills have no items yet is never named (the child would find nothing there).
 */
function nextOpenPlace(state: StoryState, lands: readonly Land[], playable: ReadonlySet<SkillId>): Place | undefined {
  for (const land of lands) for (const p of land.places) if (state.places[p.id] === "open" && placeGoal(p, playable).length > 0) return p;
  return undefined;
}

/** The local calendar day, YYYY-MM-DD, for the once-a-day review visit. */
export function localDay(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Every story moment that is due now, in the order they should be shown. */
export function dueBeats(input: StoryInput, lands: readonly Land[] = LANDS): Beat[] {
  const state = storyState(input, lands);
  const playable = input.playable ?? SKILLS_WITH_ITEMS;
  const beats: Beat[] = [];
  const first = lands[0];
  const firstPlace = nextOpenPlace(state, lands, playable);
  beats.push({
    key: "prologue",
    kind: "prologue",
    landId: first.id,
    speaker: "newton",
    lines: [
      "Hello, explorer! I'm Newton.",
      "A big storm blew the Mathlings out of the sky.",
      "They are hiding all over the jungle.",
      firstPlace ? `${firstPlace.guide.name.split(" ")[0]} needs help. Then a Mathling can come home!` : "Every friend helps a Mathling come home!",
    ],
    ...(firstPlace ? { ask: { say: `Tap ${firstPlace.name} to help!`, button: "Let's go!", placeId: firstPlace.id } } : {}),
  });

  for (const land of lands) {
    if (land.status !== "open") continue;
    const before = lands.find((l) => l.order === land.order - 1);
    if (land.order > first.order && before && state.helpedLands.includes(before.id)) {
      beats.push({
        key: `arrive_land:${land.id}`,
        kind: "arrive_land",
        landId: land.id,
        speaker: "newton",
        lines: [land.arrival],
      });
    }
    for (const place of land.places) {
      if (state.places[place.id] !== "helped") continue;
      const next = nextOpenPlace(state, lands, playable);
      beats.push({
        key: `place_helped:${place.id}`,
        kind: "place_helped",
        landId: land.id,
        placeId: place.id,
        speaker: speakerOf(place),
        lines: [place.thanks, `A ${place.name} stamp goes in your journal!`],
        ...(next ? { ask: { say: `${next.guide.name.split(" ")[0]} needs you next, at ${next.name}.`, button: "Let's go!", placeId: next.id } } : {}),
      });
    }
    if (state.helpedLands.includes(land.id)) {
      const after = lands.find((l) => l.order === land.order + 1);
      beats.push({
        key: `land_helped:${land.id}`,
        kind: "land_helped",
        landId: land.id,
        speaker: "newton",
        lines: [
          land.farewell,
          `You earned ${land.souvenir}!`,
          ...(after ? [after.status === "open" ? `${after.name} is ready for us.` : `${after.name} is being painted for us now.`] : []),
        ],
      });
    }
  }

  // At most one review visit a day: the first place (story order) with a skill due for review.
  if (input.dueReview && input.dueReview.size > 0 && input.today) {
    const place = lands
      .filter((l) => l.status === "open")
      .flatMap(livePlaces) // only places that play today can ask the child back
      .find((p) => p.skills.some((s) => input.dueReview?.has(s)));
    if (place) {
      const land = lands.find((l) => l.places.includes(place));
      beats.push({
        key: `visit_back:${input.today}`,
        kind: "visit_back",
        landId: land?.id ?? first.id,
        placeId: place.id,
        speaker: speakerOf(place),
        lines: [`${place.guide.sound} I miss you!`, `Come and play at ${place.name} again?`],
        ask: { say: `Tap ${place.name} to visit.`, button: "Let's visit!", placeId: place.id },
      });
    }
  }
  return beats;
}

/** The one story moment to show now: the first due beat the child has not seen. */
export function nextBeat(input: StoryInput, seen: ReadonlySet<string>, lands: readonly Land[] = LANDS): Beat | null {
  return dueBeats(input, lands).find((b) => !seen.has(b.key)) ?? null;
}

/** What a story moment says aloud: its lines, then its ask. */
export function beatSpeech(beat: Beat): string {
  return [...beat.lines, ...(beat.ask ? [beat.ask.say] : [])].join(" ");
}

/**
 * Every story moment the open lands can show, for the narration renderer: each combination of
 * helped places, and a review visit to each place. The moments are built by the same `dueBeats`,
 * so what is rendered is exactly what is said. Only places with something to play take part (a
 * place with no items yet is never helped, named or visited), so a place's moments join the
 * narration when its first items ship. Inputs: the lands and the playable skills (both default to
 * today's). Changes nothing.
 */
export function allStoryBeats(lands: readonly Land[] = LANDS, playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS): Beat[] {
  const open = lands
    .filter((l) => l.status === "open")
    .flatMap(livePlaces) // live places of open lands: charted areas say nothing yet
    .filter((p) => placeGoal(p, playable).length > 0); // and only those with something to play
  const byKey = new Map<string, Beat>();
  for (let mask = 0; mask < 1 << open.length; mask++) {
    const helped = open.filter((_, i) => mask & (1 << i));
    const pKnown = Object.fromEntries(helped.flatMap((p) => p.skills.map((s) => [s, 0.99])));
    for (const due of [null, ...open]) {
      const input: StoryInput = { pKnown, playable, today: "day", ...(due ? { dueReview: new Set(due.skills) } : {}) };
      for (const beat of dueBeats(input, lands)) byKey.set(`${beat.speaker}|${beatSpeech(beat)}`, beat);
    }
  }
  return [...byKey.values()];
}
