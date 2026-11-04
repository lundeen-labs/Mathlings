/**
 * What the Jungle map says, and every line it speaks of its own, for narration (`docs/curriculum/architecture.md`
 * §3.1 and §3.3):
 *
 * - Each station's label: the subject word and topic on its chip ("Math", "Counting"), read from its place
 *   in `story/lands.ts`, and the label's spoken form, "Banana Grove. Math, counting.", which is the
 *   station's accessible name.
 * - Newton's offer when he stands at his pick: "Want to visit Lily Pond?"
 * - What Newton says when a station is tapped: the welcome every place gets alike, the pick or not, then
 *   its label ("Let's explore Tower Cliffs! Math, tens and ones."). It never says a place is not ready.
 *
 * `audio/lines.ts` lists `mapLines()` with every other line, so these enter the pending-render ledger and
 * are rendered like the rest instead of staying in the on-device voice. The map package owns this module,
 * so it never edits `audio/lines.ts`. The World's own lines are `world/state.ts` `worldLines()`.
 */

import { REGIONS, type Region } from "../rewards/catalog";
import { landById } from "../story/lands"; // the Jungle's places: each station's subject and topic
import type { Place } from "../story/types";
import { HOME_LAND, SUBJECT_LOOK } from "../world/graph"; // the Jungle's land id, and each subject's word
import { hasSomethingToPlay } from "../world/pick"; // a place Newton can suggest has something to play

/** Who speaks the map's lines: Newton the Elephant, the Jungle's host. */
export const MAP_VOICE = "newton";

/** The Jungle's places by id: each station's subject and topic are read from its place. */
const JUNGLE_PLACES: ReadonlyMap<string, Place> = new Map((landById(HOME_LAND)?.places ?? []).map((p) => [p.id, p]));

/** A region by id. Throws for an id that is not a Jungle station, which the catalogue test rules out. */
function region(regionId: string): Region {
  const found = REGIONS.find((r) => r.id === regionId); // the station
  if (!found) throw new Error(`mapLines: no Jungle station ${regionId}`);
  return found;
}

/**
 * What a station's chip says: the subject word and the topic, from the station's place in
 * `story/lands.ts` ("Math", "Counting"). Input: a region id. Throws for a region with no Jungle place,
 * which the story test rules out. Changes nothing.
 */
export function stationLabel(regionId: string): { subject: string; topic: string } {
  const place = JUNGLE_PLACES.get(regionId);
  if (!place) throw new Error(`mapLines: region ${regionId} has no place in the Jungle`);
  return { subject: SUBJECT_LOOK[place.subject].word, topic: place.topic };
}

/** The chip's subject and topic as they are said, "Math, counting." ("&" is said "and"). Input: a region id. */
function saidLabel(regionId: string): string {
  const { subject, topic } = stationLabel(regionId);
  return `${subject}, ${topic.replace(/\s*&\s*/g, " and ").toLowerCase()}.`; // "Tens & Ones" is said "tens and ones"
}

/**
 * The label's spoken form, the station's accessible name: its name, then the subject and the topic as
 * they are said, "Banana Grove. Math, counting." Input: a region id. Changes nothing.
 */
export function spokenLabel(regionId: string): string {
  return `${region(regionId).name}. ${saidLabel(regionId)}`;
}

/** Newton's offer at his pick: "Want to visit Lily Pond?" Input: a region id. Changes nothing. */
export function offerLine(regionId: string): string {
  return `Want to visit ${region(regionId).name}?`;
}

/** The welcome every chosen place gets, the pick or not: "Let's explore Tower Cliffs!" Input: a region id. */
export function welcomeLine(regionId: string): string {
  return `Let's explore ${region(regionId).name}!`;
}

/**
 * What Newton says when a station is tapped: the welcome, then the label (the place named in the welcome,
 * then its subject and topic), "Let's explore Banana Grove! Math, counting." The welcome comes first
 * because the map holds the start for at most `TAP_HOLD_MAX_MS` and the activity's own opening line then
 * takes over: a cut lands in the topic, which the station's name already says, never in the welcome every
 * place gets alike. Input: a region id. Changes nothing.
 */
export function tapLine(regionId: string): string {
  return `${welcomeLine(regionId)} ${saidLabel(regionId)}`;
}

/**
 * Every line the Jungle map can speak, in Newton's voice: the tap line of every station, and the offer
 * of every station Newton can suggest (one with something to play: a place's offer joins the narration
 * when its first items ship, as its story moments do). In map order. Changes nothing.
 */
export function mapLines(): { text: string; speaker: string }[] {
  const out: { text: string; speaker: string }[] = [];
  for (const r of REGIONS) {
    if (hasSomethingToPlay(r)) out.push({ text: offerLine(r.id), speaker: MAP_VOICE }); // only a place Newton can suggest
    out.push({ text: tapLine(r.id), speaker: MAP_VOICE }); // every station can be tapped
  }
  return out;
}
