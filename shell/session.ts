import type { IDBPDatabase } from "idb";
import type { Activity, CpaLevel, SkillId } from "../core/types";
import { kindKey, type KindKey } from "../core/kind";
import { CONTENT, SKILLS_WITH_ITEMS } from "../content/index";
import { facetLookup, mastersSkill } from "../content/kinds"; // which kinds can master a skill, and the range facets
import { initBkt, isMastered, updateBkt } from "../mastery/bkt";
import {
  countsAs,
  gatedPKnown,
  inefficientRight,
  kindLadders,
  kindsReachingRange,
  rangeShown,
  reachCost,
  recordSolved,
  rungCost,
  skillLadders,
  skillsShownBy,
  solvedFromAttempts,
  STRATEGY_EVIDENCE,
} from "../mastery/evidence";
import {
  bktParamsFor,
  factKey,
  KIND_HOLD_COST,
  kindCost,
  kindRunsFromAttempts,
  kindsBySkill,
  kindSharesBySkill,
  kindsSeenFromAttempts,
  recordKind,
  rotationCost,
} from "../mastery/kinds";
import { blendedSuccess, masteredSet, type MasteryState, playableGraph, predictSuccess, readinessCost, readyFor, selectNextItem } from "../mastery/select";
import { SKILL_DAG } from "../mastery/dag";
import { retrievability, isDueForReview } from "../mastery/retention";
import { initFact, reviewFact, factRetrievability, type FactState } from "../mastery/facts";
import { fromAttempts, updateElo, expectedSuccess, type EloModel } from "../mastery/calibration";
import type { HintStart } from "../player/lifecycle";
import { answerKey, keyAnswer } from "../player/kernel"; // what a right answer is (a demonstration needs one of 2 or more)
import {
  openMathlingsDB,
  putMastery,
  putCollected,
  putAttempt,
  putFact,
  getAllFacts,
  getAllAttempts,
  getOwnedRewards,
  putOwnedReward,
  type MathlingsDB,
} from "../persistence/db";
import { REGIONS, newlyEarned, type Mathling } from "../rewards/index";
import { earnedItems } from "../rewards/earn"; // the reward catalogue's deterministic earning rules
import { isWarmUpItem, junglePlace, OFFER_SPEAKER, offerLine, offerPlaceFor } from "./sessionLines"; // the warm-up skills and Newton's offer

/** Serve a spaced review roughly every Nth new-learning item while reviews are
 *  due, so practice interleaves old and new (the spacing/interleaving that makes
 *  review effective) instead of front-loading or starving either. */
const REVIEW_CADENCE = 4;

/** Items not served again until this many others have come between. */
const RECENT_WINDOW = 3;

/**
 * The on-ramp's warm-up rule (`docs/curriculum/architecture.md` §3.3 step 4): in an area whose skills
 * are not ready yet, when even the area's easiest item is predicted below this success, a warm-up from
 * the place's `warmUp` skills (a nearer prerequisite) comes first.
 */
export const WARM_UP_BELOW = 0.5;

/**
 * Warm-ups never run more than this many in a row: then the area's own lowest-rung item is served
 * again, so the area's own skills keep getting evidence and the area never stalls on warm-ups.
 */
export const MAX_WARM_UPS_IN_ROW = 2;

/**
 * First-try misses in a row, in an area whose skills are not ready, before Newton offers another place.
 * Each offer the child turns down (Keep playing, or playing on the item it came with) doubles the misses
 * the next one waits for, so Newton never nags: 3, then 6 more, then 12 more.
 */
export const OFFER_AFTER_MISSES = 3;

/**
 * Whether an item makes a real worked example for the guide's demonstration of its kind: a choice
 * (which side has more, or a judge kind's verdict), a match whose target card shows at least 2 (the key
 * is the card's place in the row, not a number to count to), or a number answer of at least 2, so
 * Newton never counts "one, two, all the way to 1" over a single banana. A kind's demonstration is its
 * easiest such item (`KindLadder.demo`).
 */
export function demonstrable(item: Activity): boolean {
  const key = answerKey(item);
  if (typeof key !== "number") return true;
  if (keyAnswer(item).kind === "match") return item.type === "compare_quantity" && item.a >= 2;
  return key >= 2;
}

/**
 * Count one answered item towards its kind's re-demonstration ({@link REDEMO_AFTER_INEFFICIENT}): on a
 * kind with a strategy rule, a right first try answered the slow way adds one, and anything else (an
 * efficient start, a miss, a demonstrated try) starts the count again. The same rule live and when the
 * count is rebuilt from the log. Inputs: the counts (changed in place), the item, whether it was right on
 * the first try, whether it was guided, and its strategy.
 */
function countStart(counts: Map<KindKey, number>, item: Activity, correct: boolean, guided: boolean, strategy?: string): void {
  const kind = kindKey(item);
  if (STRATEGY_EVIDENCE[kind] === undefined) return;
  counts.set(kind, !guided && inefficientRight(item, correct, strategy) ? (counts.get(kind) ?? 0) + 1 : 0);
}

/** No kinds per skill: a warm-up's cost with no lean toward another kind (warm-ups stay on familiar kinds). */
const NO_ROTATION: ReadonlyMap<SkillId, ReadonlySet<KindKey>> = new Map();

/**
 * The pool item served longest ago (never-served items first, then pool order), or null for an
 * empty pool. The session's last resort, so a non-empty pool always has something to play.
 */
export function leastRecentlyServed(pool: readonly Activity[], servedAt: ReadonlyMap<string, number>): Activity | null {
  let best: Activity | null = null;
  let bestAt = Infinity;
  for (const c of pool) {
    const at = servedAt.get(c.id) ?? -1; // never served: before every serve
    if (at < bestAt) {
      bestAt = at;
      best = c;
    }
  }
  return best;
}

/** Which stream served the current item. */
export type ServedFrom =
  /** New learning in the area (selectNextItem, at the success band). */
  | "learn"
  /** A warm-up from the place's `warmUp` skills, while the area's own item is still too hard. */
  | "warm-up"
  /** A mastered skill (or fact) due for spaced review. */
  | "review"
  /** Practice past mastery in a finished area. */
  | "stretch"
  /** The last resort: the item served longest ago. */
  | "replay";

/** Newton's offer to play somewhere easier for a while. */
export interface SessionOffer {
  /** The region to start if the child says yes. */
  placeId: string;
  placeName: string;
  /** What Newton says ("Want to try Banana Grove for a bit?"); listed for narration by `sessionLines()`. */
  line: string;
  /** Who says it. */
  speaker: string;
}

/** How the current item is presented: everything the shell passes on to the activity player. */
export interface Presentation {
  servedFrom: ServedFrom;
  /**
   * The area's skills are not ready yet (none of its unmastered skills with items has its prerequisites
   * known), and this item was served by the on-ramp: the area's own lowest rung, or a warm-up.
   */
  onRamp: boolean;
  /** This item is a warm-up from another place, drawn on this area's board (`host`). */
  warmUp: boolean;
  /** The tier to start the item at instead of its authored one (the on-ramp's concrete start), or undefined. */
  cpa?: CpaLevel;
  /** Where the hint ladder starts: "strategy" on the on-ramp (worked still needs 4 misses), else "nudge". */
  hintStart: HintStart;
  /**
   * The first item of a kind the learner has never played: the guide demonstrates it before the first
   * try, and the attempt is recorded as guided, which BKT, Elo and the solved sets skip.
   */
  demonstrate: boolean;
  /** Newton's offer after three first-try misses in a row on the on-ramp; null otherwise. Never forced. */
  offer: SessionOffer | null;
  /** The region whose board a warm-up is drawn on (the session's area); null for an item of the area. */
  host: string | null;
}

/** What the player reports about an answered item. */
export interface Answered {
  /** Right on the first try (a miss-then-correct is a slip). */
  correct: boolean;
  /**
   * Whether the worked demonstration was shown before the first try. Only read for an item the session
   * asked to demonstrate; omitted, that item counts as guided.
   */
  guided?: boolean;
  /**
   * The first try's strategy tag (`Grade.strategy`: where a count on started), when its kind names one.
   * It decides, with `correct`, what the answer is evidence for (`mastery/evidence.ts` `countsAs`), and it
   * is logged on the attempt so a reload decides the same.
   */
  strategy?: string;
}

/**
 * Right first tries in a row, answered the slow way on a kind with a strategy rule (`STRATEGY_EVIDENCE`:
 * a count on started on the smaller addend, from 0 or elsewhere), after which the next item of that kind
 * opens with the guide's demonstration again, logged guided (contract wave-1b.md E16 (g), E14). Anything
 * else on the kind (an efficient start, a miss, a demonstration) starts the count again.
 */
export const REDEMO_AFTER_INEFFICIENT = 2;

export interface Session {
  /** The activity the learner should see now; null only when the session's pool holds no items. */
  current(): Activity | null;
  /** How to present the current activity (null when there is none). */
  presentation(): Presentation | null;
  /**
   * Record the outcome of the current activity: update BKT + the spaced-review
   * schedule, log the attempt, persist, award, advance. Returns any Mathlings
   * newly earned by this answer (a skill crossing the mastery threshold).
   * A demonstrated item (`presentation().demonstrate`) is logged as guided and
   * leaves the evidence (BKT, Elo, solved sets, fact schedules) as it was, unless
   * the player says the demonstration never opened (`guided: false`: the child
   * answered before Newton showed it), which counts as an ordinary attempt.
   * `guided` is ignored on an item the session did not ask to demonstrate.
   */
  submit(grade: Answered): Promise<Mathling[]>;
  /** Live read of per-skill mastery (for shell UI / debugging). */
  mastery(): Readonly<MasteryState>;
  /**
   * Whether answering the current activity right on the first try would master one of its skills.
   * `guided` as in {@link Session.submit}: a guided try never masters anything. `strategy` as in
   * {@link Answered}: an inefficient start never masters counting on.
   */
  wouldMaster(correct: boolean, guided?: boolean, strategy?: string): boolean;
  /**
   * The child turned down the current item's offer ("Keep playing"): the next offer waits for twice as
   * many misses. Answering the item an offer came with turns it down as well; either way it counts once.
   * Does nothing when the current item carries no offer.
   */
  declineOffer(): void;
  /** Live read of collected Mathling ids. */
  owned(): ReadonlySet<string>;
  /** Close the IndexedDB connection (call on unmount / before deleteDB in tests). */
  close(): void;
}

/**
 * The continuous-learning loop. Hydrate mastery + spaced-review state from local
 * storage, then on each `pick` interleave two streams:
 *   - NEW learning: a DAG-fringe item at the [0.75,0.85] success band (selectNextItem),
 *     preferring ready skills (readinessCost), climbing each kind's range ladder (rungCost)
 *     and holding a skill on its current kind until two first-try successes (kindCost). In a
 *     region it trains one of the region's own skills still to master, while one is left.
 *   - REVIEW: a once-mastered skill whose retention has decayed below the review
 *     bar, or a fact whose spaced-repetition slot is due.
 * In an area whose skills are not ready yet, new learning is the on-ramp: the area's
 * own items at the lowest rung of their ladders, started concrete with the hints from
 * "strategy", and warm-ups from the place's `warmUp` skills while even those are
 * predicted below 50% (at most two warm-ups in a row). Warm-ups climb their own ladder
 * from its lowest rung, one rung per success, and stay on kinds the child has played.
 * After three first-try misses in a row there, Newton offers a warm-up place, never
 * forcing it; each offer turned down doubles the misses the next one waits for.
 * When nothing is learnable or due, it serves stretch practice from the region's
 * mastered skills, so a learner who has "finished" a region keeps playing instead
 * of dead-ending. Nothing is locked: every region serves an item from a cold start,
 * and if every other stream comes up empty the least recently served item is played
 * again, so `current()` is null only for an empty pool. An optional `regionId` scopes
 * the pool to one world-map cluster; an injectable `now` clock makes the time-based
 * review logic deterministic in tests.
 */
export async function createSession(
  db?: IDBPDatabase<MathlingsDB>,
  regionId?: string,
  now: () => number = () => Date.now(),
): Promise<Session> {
  const database = db ?? (await openMathlingsDB());

  const rows = await database.getAll("mastery");
  const mastery: MasteryState = {};
  const lastSeen: Record<SkillId, number> = {};
  for (const row of rows) {
    mastery[row.skill] = { pKnown: row.pKnown };
    if (row.lastSeenAt !== undefined) lastSeen[row.skill] = row.lastSeenAt;
  }

  const factStates = new Map<string, FactState>();
  for (const f of await getAllFacts(database)) factStates.set(f.factId, f);

  // Online difficulty/ability model, reconstructed from the attempts trace (the
  // trace is the single source of truth; no separate persistence). Updated live
  // on each submit so selection uses observed item difficulty within a session.
  const attempts = await getAllAttempts(database);
  let elo: EloModel = fromAttempts(attempts);
  const itemById = new Map(CONTENT.map((c) => [c.id, c] as const));
  // Which items of each skill were answered right on the first try (the range behind mastery), each judged
  // with its logged strategy as the live session judged it (an inefficient start solves no count on).
  const solved = solvedFromAttempts(attempts, itemById);
  // Each skill's current kind and its first-try successes, and every kind already played.
  const kindRuns = kindRunsFromAttempts(attempts, itemById, mastersSkill); // only a kind that can master a skill holds its run
  const kindsSeen = kindsSeenFromAttempts(attempts, itemById);
  // Right first tries in a row answered the slow way, per strategy kind (the re-demonstration's count).
  const inefficientInRow = new Map<KindKey, number>();
  for (const a of [...attempts].sort((x, y) => x.ts - y.ts)) {
    const item = itemById.get(a.activityId);
    if (item) countStart(inefficientInRow, item, a.correct, a.guided === true, a.strategy);
  }

  const collectionRows = await database.getAll("collection");
  const owned = new Set<string>(collectionRows.map((c) => c.id));
  const ownedRewards = new Set<string>((await getOwnedRewards(database)).map((r) => r.id)); // every reward already owned (stickers, characters, backgrounds, themes)

  // Region scope: restrict the pool to activities touching the region's skills.
  // No region (or an unknown id) → the full content pool.
  const regionSkills = regionId
    ? new Set(REGIONS.find((r) => r.id === regionId)?.skills ?? [])
    : null;
  const basePool =
    regionSkills && regionSkills.size > 0
      ? CONTENT.filter((c) => c.skills.some((s) => regionSkills.has(s)))
      : CONTENT;

  // Each skill's ladder, easiest band first, split per kind (the rung the learner tries next, and the rung
  // a first visit demonstrates).
  const ladders = skillLadders(CONTENT);
  const ladderByKind = kindLadders(ladders, CONTENT, demonstrable);
  // A skill is mastered only with right answers on kinds of its own (content/kinds.ts mastersSkill).
  const masters = (skill: SkillId, id: string) => {
    const item = itemById.get(id);
    return item !== undefined && mastersSkill(item, skill);
  };
  const reaching = kindsReachingRange(ladders, CONTENT, masters); // the kinds of each skill that can show its hardest third
  // The skills this pool can master: its own items alone show their range. A skill homed elsewhere that the
  // pool only supports (Coconut Countdown's number order at Banana Grove and Jaguar Rocks, Under the Leaf's
  // making ten at Hammock Hollow) counts as done here, so a finished place goes on to stretch practice over
  // all its kinds instead of looping on a few items it can never finish (fix-verify, 2026-11-05).
  const facetOf = facetLookup(CONTENT); // a skill with facets needs one own solve in each (contract wave-1b.md E24)
  const masterable = skillsShownBy(basePool, ladders, masters, facetOf);
  /** Whether the session has nothing left to teach of a skill: mastered, or not masterable in this pool. */
  const doneHere = (s: SkillId, mastered: ReadonlySet<SkillId>) => mastered.has(s) || !masterable.has(s);

  // The area's skills that something here trains and can master (the on-ramp reads only these: a skill with
  // no items can never be practised, so it neither makes an area ready nor keeps it on the on-ramp).
  const areaSkills = regionSkills ? [...regionSkills].filter((s) => masterable.has(s)) : [];
  // The on-ramp's warm-ups: items whose skills are all among the place's warm-up skills, from all the content.
  const warmUp = regionId ? (junglePlace(regionId)?.warmUp ?? []) : [];
  const warmPool = CONTENT.filter((c) => isWarmUpItem(c, warmUp)); // the same rule narration lists the hosted asks by
  // The skill graph without prerequisites nothing trains: they can neither make a skill unready nor keep
  // an area on its on-ramp (a child can never practise them).
  const dag = playableGraph(SKILL_DAG, SKILLS_WITH_ITEMS);
  // The kinds each skill can move to once it has left its hold: only kinds that can master it, so a skill
  // whose own range is still to show is never rotated onto a supporting kind (bare numerals for comparing
  // groups, a spill for a bond) that can never finish it (fix-verify, 2026-11-05).
  const poolKinds = kindsBySkill(basePool, mastersSkill);
  const poolShares = kindSharesBySkill(basePool); // the share of each skill's items each kind holds (the rotation order)
  const recent: string[] = [];
  let sinceReview = 0;
  const servedAt = new Map<string, number>(); // item id -> the serve count when it was last served
  const kindServedAt = new Map<KindKey, number>(); // kind -> the serve count when it was last served
  let serves = 0;
  let warmUpsInRow = 0;
  let missesInRow = 0; // first-try misses in a row, guided attempts aside
  let offerAfter = OFFER_AFTER_MISSES; // the misses in a row the next offer waits for
  let offerNext: SessionOffer | null = null; // Newton's offer, shown with the next item
  let offerOpen = false; // the current item's offer has not been turned down yet

  const eloFor = (a: Activity) => expectedSuccess(elo, a.id);

  /**
   * BKT's update for one skill, held under the threshold until its range is shown. `evidence` is the
   * answer as evidence for this skill (`countsAs`): right, and for a strategy skill answered efficiently.
   */
  function nextState(skill: SkillId, item: Activity, evidence: boolean, solvedNow: typeof solved) {
    const before = mastery[skill] ?? initBkt();
    const after = updateBkt(before, evidence, bktParamsFor(kindKey(item), skill)); // the kind's guess for this skill
    return { pKnown: gatedPKnown(before.pKnown, after.pKnown, rangeShown(skill, solvedNow, ladders, masters, facetOf)) };
  }

  /** The skills of `item` a first-try answer is evidence for (`countsAs`, with its strategy). */
  function evidenceFor(item: Activity, correct: boolean, strategy?: string): SkillId[] {
    return item.skills.filter((s) => countsAs(item, s, correct, strategy));
  }

  /** The solved sets as they would be after `item` is answered (right or not, with its strategy). */
  function solvedAfter(item: Activity, correct: boolean, strategy?: string): typeof solved {
    const skills = evidenceFor(item, correct, strategy);
    if (skills.length === 0) return solved;
    const copy: typeof solved = new Map([...solved].map(([k, v]) => [k, new Set(v)]));
    recordSolved(copy, item.id, skills);
    return copy;
  }

  /**
   * Whether the area's skills are not ready yet: it has a skill with items still to master, and none of
   * those is ready, by its own P(known) or by its prerequisites that have items (`readyFor`). False
   * without a region, and for a finished area.
   */
  function onRampNow(): boolean {
    const toLearn = areaSkills.filter((s) => !isMastered(mastery[s] ?? initBkt()));
    return toLearn.length > 0 && !toLearn.some((s) => readyFor(s, mastery, dag));
  }

  /**
   * The new-learning distance of an item: its rung (the lowest one on the on-ramp, and for a kind never
   * played), kind rotation, whether its kind can finish the skill's range, and readiness. Inputs: the
   * item, the on-ramp floor, the kinds per skill in the pool it is chosen from and the skills mastered now.
   */
  function learnCost(item: Activity, floor: boolean, kinds: ReadonlyMap<SkillId, ReadonlySet<KindKey>>, mastered: ReadonlySet<SkillId>): number {
    const fresh = !kindsSeen.has(kindKey(item));
    return (
      rungCost(item, solved, ladderByKind, { floor, fresh, skills: regionSkills ?? undefined }) + // the area's own skills set the climb
      kindCost(item, kindRuns, kinds, mastered) +
      (kinds.size > 0 ? rotationCost(item, kindRuns, poolShares, kindsSeen, mastered) : 0) + // warm-ups do not rotate
      reachCost(item, solved, ladders, reaching, mastered, masters) +
      readinessCost(item, mastery, dag)
    );
  }

  /**
   * The distance of a warm-up: on the floor (its ladder climbed from the lowest rung, one rung per
   * success, never by the skill's height), with no lean toward another kind, and a kind the child has
   * never played only when no played kind of the warm-up skills has an item to give. A warm-up is
   * there because the area was too hard: it is never a new mechanic, or a harder rung, on top.
   */
  function warmCost(item: Activity, mastered: ReadonlySet<SkillId>): number {
    return learnCost(item, true, NO_ROTATION, mastered) + (kindsSeen.has(kindKey(item)) ? 0 : KIND_HOLD_COST);
  }

  /** Staleness of a candidate as a review item (lower = more urgent), or null if
   *  it is not review-eligible right now. Facts are due by their DSR schedule;
   *  non-fact items are due when a mastered skill they exercise has decayed. */
  function reviewScore(c: Activity, nowMs: number): number | null {
    if (recent.includes(c.id)) return null;
    if (c.type === "fact_recall") {
      const fs = factStates.get(factKey(c));
      if (fs && fs.reps > 0 && fs.dueAt <= nowMs) return factRetrievability(fs, nowMs);
      return null;
    }
    let best: number | null = null;
    for (const s of c.skills) {
      const st = mastery[s];
      if (!st) continue;
      const elapsed = nowMs - (lastSeen[s] ?? nowMs);
      if (isDueForReview(st, elapsed)) {
        const r = retrievability(st, elapsed);
        best = best === null ? r : Math.min(best, r);
      }
    }
    return best;
  }

  function pickReview(nowMs: number): Activity | null {
    let best: Activity | null = null;
    let bestScore = Infinity;
    for (const c of basePool) {
      const score = reviewScore(c, nowMs);
      if (score === null) continue;
      // Most-forgotten first; ties broken by id so selection is deterministic.
      if (score < bestScore || (score === bestScore && best !== null && c.id < best.id)) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  /**
   * Practice past mastery, so a finished region never dead-ends: the items whose every skill is done here
   * (mastered, or homed elsewhere and not masterable in this pool), those not yet answered right first.
   * Among them the kind served longest ago leads (a kind never served first), then the item served longest
   * ago (never served first), then pool order (easiest first), so stretch goes round every kind of the
   * place and, once all is answered, round every item. It never gates or unlocks anything.
   */
  function pickStretch(): Activity | null {
    const mastered = masteredSet(mastery);
    const open = basePool.filter((c) => !recent.includes(c.id) && c.skills.every((s) => doneHere(s, mastered)));
    const fresh = open.filter((c) => !c.skills.every((s) => solved.get(s)?.has(c.id)));
    let best: Activity | null = null;
    let bestKind = Infinity;
    let bestItem = Infinity;
    for (const c of fresh.length > 0 ? fresh : open) {
      const kindAt = kindServedAt.get(kindKey(c)) ?? -1; // never served: before every serve
      const itemAt = servedAt.get(c.id) ?? -1;
      if (kindAt < bestKind || (kindAt === bestKind && itemAt < bestItem)) {
        bestKind = kindAt;
        bestItem = itemAt;
        best = c;
      }
    }
    return best;
  }

  const inPool = new Set(basePool.map((c) => c.id));
  /**
   * The demonstration rung of an item's kind (its easiest item that makes a real worked example), when it
   * is in this session's pool and not just played; null otherwise. Used when the first item of a kind
   * would be one with nothing to demonstrate (a review or stretch of "1 + 2 = 2 + ?", whose answer is 1).
   */
  function demoRungFor(item: Activity): Activity | null {
    const kind = kindKey(item);
    for (const skill of item.skills) {
      const ladder = ladderByKind.get(skill)?.get(kind);
      const id = ladder?.ids[ladder.demo];
      const rung = id === undefined ? undefined : itemById.get(id);
      if (rung && demonstrable(rung) && inPool.has(rung.id) && !recent.includes(rung.id)) return rung;
    }
    return null;
  }

  /** The next item to serve, remembered as served now, with how to present it. */
  function pick(): { item: Activity; presentation: Presentation } | null {
    const chosen = choose();
    if (!chosen) return null;
    const { from, ramp } = chosen;
    let { item } = chosen;
    // The first item of a kind never played is demonstrated, so it must make a real example: a review,
    // stretch or warm-up that lands on one with an answer of 1 is swapped for the kind's demonstration rung.
    const fresh = !kindsSeen.has(kindKey(item));
    if (fresh && !demonstrable(item)) item = demoRungFor(item) ?? item;
    // A strategy kind answered right the slow way twice in a row shows its demonstration again, on its
    // demonstration rung (E16 g): the guide counts on from the bigger number once more.
    const kind = kindKey(item);
    const redemo = !fresh && (inefficientInRow.get(kind) ?? 0) >= REDEMO_AFTER_INEFFICIENT;
    if (redemo) item = demoRungFor(item) ?? item;
    kindServedAt.set(kindKey(item), serves);
    servedAt.set(item.id, serves++);
    warmUpsInRow = from === "warm-up" ? warmUpsInRow + 1 : 0;
    const onRamp = ramp && (from === "learn" || from === "warm-up");
    const presentation: Presentation = {
      servedFrom: from,
      onRamp,
      warmUp: from === "warm-up",
      hintStart: onRamp ? "strategy" : "nudge",
      demonstrate: (fresh || redemo) && demonstrable(item), // never "one, two, all the way to 1"; with no rung to swap to, it is played plainly
      offer: null,
      host: from === "warm-up" && regionId ? regionId : null,
    };
    if (redemo && presentation.demonstrate) inefficientInRow.set(kind, 0); // shown again: the count starts over
    if (onRamp) presentation.cpa = "concrete";
    // An offer is made once, with the next item after the third miss that is not a demonstration (Newton
    // says one thing at a time: a demonstration's worked example would talk over the offer).
    if (offerNext && !presentation.demonstrate) {
      presentation.offer = offerNext;
      offerNext = null;
    }
    offerOpen = presentation.offer !== null;
    return { item, presentation };
  }

  /** The current item's offer is turned down (once): the next offer waits for twice the misses. */
  function turnDownOffer(): void {
    if (!offerOpen) return;
    offerOpen = false;
    offerAfter *= 2;
  }

  function choose(): { item: Activity; from: ServedFrom; ramp: boolean } | null {
    const nowMs = now();
    const ramp = onRampNow();
    const mastered = masteredSet(mastery);
    // New learning trains a skill this pool can still master (doneHere), and one of the area's own skills
    // while one is left: an item that only adds a skill homed elsewhere (Coconut Countdown's number order,
    // at Jaguar Rocks, once one more and one less is known) cannot hold the area, where the on-ramp's floor
    // would serve its lowest rungs over and over. A skill this pool cannot master is never new learning
    // here, so a finished area goes on to stretch.
    const learnable = basePool.filter((c) => !recent.includes(c.id) && c.skills.some((s) => !doneHere(s, mastered)));
    const own = regionSkills ? learnable.filter((c) => c.skills.some((s) => regionSkills.has(s) && !doneHere(s, mastered))) : learnable;
    let newItem = selectNextItem(own.length > 0 ? own : learnable, mastery, undefined, eloFor, (a) => learnCost(a, ramp, poolKinds, mastered));
    let from: ServedFrom = "learn";
    // The on-ramp: while even the area's easiest item is predicted below 50%, a warm-up of a nearer
    // prerequisite comes first, at most two in a row.
    if (ramp && newItem && warmUpsInRow < MAX_WARM_UPS_IN_ROW && blendedSuccess(newItem, mastery, undefined, eloFor) < WARM_UP_BELOW) {
      const warm = selectNextItem(
        warmPool.filter((c) => !recent.includes(c.id)),
        mastery,
        undefined,
        eloFor,
        (a) => warmCost(a, mastered),
      );
      if (warm) {
        newItem = warm;
        from = "warm-up";
      }
    }
    const reviewItem = pickReview(nowMs);

    // Inject a review when one is due and either new learning is exhausted or the
    // interleave cadence has come round; otherwise keep teaching new material.
    if (reviewItem && (newItem === null || sinceReview >= REVIEW_CADENCE)) {
      sinceReview = 0;
      return { item: reviewItem, from: "review", ramp };
    }
    if (newItem) {
      sinceReview += 1;
      return { item: newItem, from, ramp };
    }
    // Nothing learnable or due: keep practising the region's mastered skills, and when every
    // item has just been played (a pool no bigger than the recent window), replay the oldest.
    const stretch = pickStretch();
    if (stretch) return { item: stretch, from: "stretch", ramp };
    const replay = leastRecentlyServed(basePool, servedAt);
    return replay ? { item: replay, from: "replay", ramp } : null;
  }

  let served = pick();

  /**
   * Whether the current item's answer is a guided one: the session asked for a demonstration and the
   * player did not say it never opened. Input: the player's report (undefined when it says nothing).
   */
  function isGuided(reported: boolean | undefined): boolean {
    return (served?.presentation.demonstrate ?? false) && reported !== false;
  }

  return {
    current: () => served?.item ?? null,
    presentation: () => served?.presentation ?? null,
    mastery: () => mastery,
    owned: () => owned,
    close: () => database.close(),
    declineOffer: turnDownOffer,
    wouldMaster(correct, guided, strategy) {
      if (!served || !correct || isGuided(guided)) return false; // a demonstrated item is no evidence
      const item = served.item;
      const after = solvedAfter(item, true, strategy);
      return item.skills.some(
        (s) => !isMastered(mastery[s] ?? initBkt()) && isMastered(nextState(s, item, countsAs(item, s, true, strategy), after)),
      );
    },
    async submit(grade) {
      if (!served) return [];
      const answered = served.item;
      const guided = isGuided(grade.guided); // Newton showed the answer before the first try
      const nowMs = now();

      // Predicted success at serve time (mean over the item's skills) — logged so
      // the calibration pass can compare prediction vs. outcome.
      const preds = answered.skills.map((s) => predictSuccess(mastery[s] ?? initBkt()));
      const predicted = preds.reduce((a, b) => a + b, 0) / preds.length;

      if (!guided) {
        // Each skill learns from the answer as evidence for it (countsAs): a right sum counted on from the
        // smaller addend is a miss for counting on and a success for adding within 20.
        const solvedNow = solvedAfter(answered, grade.correct, grade.strategy);
        for (const skill of answered.skills) {
          const next = nextState(skill, answered, countsAs(answered, skill, grade.correct, grade.strategy), solvedNow);
          mastery[skill] = next;
          lastSeen[skill] = nowMs;
          await putMastery(database, skill, next, nowMs);
        }

        // Fact_recall items also advance their DSR spaced-repetition slot, shared by every kind that asks the fact.
        if (answered.type === "fact_recall") {
          const key = factKey(answered);
          const prev = factStates.get(key) ?? initFact(key, nowMs);
          const updated = reviewFact(prev, grade.correct, nowMs);
          factStates.set(key, updated);
          await putFact(database, updated);
        }
      }

      // Append the raw attempt to the on-device trace (continuous-learning substrate).
      await putAttempt(database, {
        activityId: answered.id,
        skills: answered.skills,
        correct: grade.correct,
        predicted,
        ts: nowMs,
        ...(guided ? { guided: true as const } : {}),
        ...(grade.strategy !== undefined ? { strategy: grade.strategy } : {}),
      });

      if (!guided) {
        // Advance the online Elo model with this outcome (Birdbrain-style). Elo, the misses in a row, the
        // hints, Newton's offer and the fact schedule stay on correctness; only the evidence reads the strategy.
        elo = updateElo(elo, answered.id, grade.correct);
        recordSolved(solved, answered.id, evidenceFor(answered, grade.correct, grade.strategy));
      }
      // The kind is current now for every skill it can master (a guided try counts no success, nor does an
      // inefficient start for counting on; a skill it only supports keeps its run), and it has been seen.
      recordKind(kindRuns, answered, grade.correct && !guided, mastersSkill, grade.strategy);
      countStart(inefficientInRow, answered, grade.correct, guided, grade.strategy);
      kindsSeen.add(kindKey(answered));
      recent.push(answered.id);
      if (recent.length > RECENT_WINDOW) recent.shift();

      // Newton's offer: three first-try misses in a row while the area's skills are not ready. An item
      // answered with an offer on screen means the child stayed: that offer is turned down.
      turnDownOffer();
      if (!guided) missesInRow = grade.correct ? 0 : missesInRow + 1;
      if (missesInRow >= offerAfter && regionId && onRampNow()) {
        const place = offerPlaceFor(regionId, mastery);
        if (place) {
          offerNext = { ...place, line: offerLine(place.placeName), speaker: OFFER_SPEAKER };
          missesInRow = 0; // the next offer counts its misses from here
        }
      }

      // Award any Mathlings whose skill just crossed the mastery threshold.
      const fresh = newlyEarned(mastery, owned);
      if (fresh.length > 0) {
        for (const m of fresh) {
          owned.add(m.id);
          await putCollected(database, m.id, nowMs);
        }
      }
      // Save every reward this answer earned (stickers, backgrounds, themes, and the Mathlings as characters).
      for (const item of earnedItems(mastery, ownedRewards)) { // only rewards not owned yet, in catalogue order
        ownedRewards.add(item.id); // owned from now on, so it is never earned twice
        await putOwnedReward(database, { id: item.id, kind: item.kind, earnedAt: nowMs }); // kept on this device
      }

      served = pick();
      return fresh;
    },
  };
}
