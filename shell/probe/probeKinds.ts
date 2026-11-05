import type { Activity, CpaLevel } from "../../core/types";
import { ALL_KINDS, KIND_TIERS, type KindKey, kindKey, tiersFor } from "../../core/kind";
import { CONTENT } from "../../content/index";
import { KIND_META } from "../../content/kinds";
import { correctionFor } from "../../content/misconceptions";
import { kindLadders, skillLadders } from "../../mastery/evidence";
import { answerSpace } from "../../player/answerSpace";
import { type Answer, gradeAnswer, keyAnswer } from "../../player/kernel";
import { REGIONS } from "../../rewards/catalog";
import { regionOf } from "../../game/guides";
import { demonstrable, type SessionOffer } from "../session";
import { OFFER_SPEAKER, offerLine, sessionLines } from "../sessionLines";

/**
 * What the kind probe opens (contract wave-1b.md E23, F6), worked out from the content alone: which items
 * stand for each kind at each tier, the wrong answer its `miss` state opens with, and the offer its `offer`
 * state docks. Pure; `shell/probe/ProbeView.tsx` is the screen and `npm run check:kinds` the measurement.
 */

/** The three states the probe opens an item in. */
export const PROBE_STATES = ["fresh", "miss", "offer"] as const;
export type ProbeState = (typeof PROBE_STATES)[number];

/** One kind at one tier: its demonstration rung and two more items along its ladder, by id. */
export interface ProbeKind {
  kind: KindKey;
  tier: CpaLevel;
  /** The rung a first visit to the kind demonstrates (the session's choice), or the nearest one drawn at this tier. */
  demo: string;
  /** Up to two more items drawn at this tier: the ladder's middle and its last (hardest) rung. */
  more: string[];
}

/** The skill most of a kind's items list first: the kind's home skill, whose ladder orders it. */
function homeSkill(items: readonly Activity[]): Activity["skills"][number] {
  const count = new Map<Activity["skills"][number], number>();
  for (const item of items) count.set(item.skills[0], (count.get(item.skills[0]) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * For every kind that has shipped (not `pending`) and every tier its kind is drawn at, the demonstration
 * rung and two more items spread along the kind's ladder (its home skill's band order, split by kind, as
 * the session reads it). Only items drawn at that tier are used (`tiersFor`: a balance item with the
 * unknown first is played only as the sentence, a climb by tens from 0 never is). The demonstration rung
 * is the session's (`KindLadder.demo`) when it is drawn at the tier, else the first demonstrable item that
 * is, else the first item that is. A tier no item of the kind is drawn at is left out. Input: the content
 * (CONTENT by default). Changes nothing.
 */
export function probeKinds(content: readonly Activity[] = CONTENT): ProbeKind[] {
  const ladders = kindLadders(skillLadders(content), content, demonstrable);
  const byId = new Map(content.map((a) => [a.id, a] as const));
  const out: ProbeKind[] = [];
  for (const kind of ALL_KINDS) {
    if (KIND_META[kind].pending) continue;
    const items = content.filter((a) => kindKey(a) === kind);
    if (items.length === 0) continue;
    const ladder = ladders.get(homeSkill(items))?.get(kind);
    if (ladder === undefined) continue;
    for (const tier of KIND_TIERS[kind]) {
      const drawn = ladder.ids.filter((id) => tiersFor(byId.get(id) as Activity).includes(tier));
      if (drawn.length === 0) continue;
      const session = ladder.ids[ladder.demo];
      const demo = drawn.includes(session) ? session : (drawn.find((id) => demonstrable(byId.get(id) as Activity)) ?? drawn[0]);
      const rest = drawn.filter((id) => id !== demo);
      const picks = rest.length <= 2 ? rest : [rest[Math.floor((rest.length - 1) / 2)], rest[rest.length - 1]];
      out.push({ kind, tier, demo, more: picks });
    }
  }
  return out;
}

/**
 * The wrong answer the probe's `miss` state opens an item with: an answer of the kind its board commits
 * (the key answer's kind), from `player/answerSpace.ts`, that the grader marks wrong. The first such
 * answer whose misconception has a correction is chosen, so Newton's correction and hint both show (the
 * largest bubble a miss opens); with none, the first wrong one. Deterministic. Input: the item. Throws
 * when the item has no wrong answer of its board's kind (none does today).
 */
export function missAnswer(activity: Activity): Answer {
  const kind = keyAnswer(activity).kind;
  const wrong = answerSpace(activity).filter((a) => a.kind === kind && !gradeAnswer(activity, a).correct);
  const corrected = wrong.find((a) => correctionFor(gradeAnswer(activity, a).misconceptionTag) !== undefined);
  const answer = corrected ?? wrong[0];
  if (answer === undefined) throw new Error(`${activity.id}: no wrong ${kind} answer to open the miss state with`);
  return answer;
}

/**
 * The stub of Newton's offer the probe's `offer` state docks: one of the offers the session can really
 * make (`sessionLines`, "Want to try … for a bit?"), the one naming the place with the longest name other
 * than the item's own, so the card is as tall as any offer the child can meet. Input: the item. Changes
 * nothing.
 */
export function offerStub(activity: Activity): SessionOffer {
  const home = regionOf(activity);
  const said = new Set(sessionLines().map((line) => line.text)); // every offer line the session can say
  const others = REGIONS.filter((r) => r.id !== home && said.has(offerLine(r.name)));
  const place = others.reduce((longest, r) => (r.name.length > longest.name.length ? r : longest), others[0]);
  return { placeId: place.id, placeName: place.name, line: offerLine(place.name), speaker: OFFER_SPEAKER };
}

/** What a probe URL asks for: `?probe=<activity id>&tier=<concrete|pictorial|abstract>&state=<fresh|miss|offer>`. */
export interface ProbeQuery {
  /** The item's id; null for `?probe` alone (the index of kinds). */
  id: string | null;
  /** The tier to open at; undefined for the item's own (authored) tier. */
  tier: CpaLevel | undefined;
  state: ProbeState;
}

const TIERS: readonly CpaLevel[] = ["concrete", "pictorial", "abstract"];

/**
 * Reads a probe URL's query. An unknown tier opens at the authored one and an unknown state is `fresh`.
 * Input: `location.search`. Changes nothing.
 */
export function readProbeQuery(search: string): ProbeQuery {
  const params = new URLSearchParams(search);
  const id = params.get("probe") || null;
  const tier = params.get("tier");
  const state = params.get("state");
  return {
    id,
    tier: TIERS.includes(tier as CpaLevel) ? (tier as CpaLevel) : undefined,
    state: PROBE_STATES.includes(state as ProbeState) ? (state as ProbeState) : "fresh",
  };
}
