/**
 * The session's strategy evidence and re-demonstration (contract wave-1b.md E14, E16 (f) and (g), E24), on
 * synthetic Count On From the Bigger items before Q3 ships real ones: CONTENT is replaced, for this file
 * only, by the twelve items of `player/wave1bSamples.ts` `COUNT_ON_LADDER` (skills counting on, then adding
 * within 20), so every item the session serves is one of them. INT-2 adds the same checks with real items
 * (SIM-8).
 */
import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { deleteDB } from "idb";

vi.mock("../content/index", async (importOriginal) => {
  const real = await importOriginal<typeof import("../content/index")>();
  const { COUNT_ON_LADDER: ladder } = await import("../player/wave1bSamples");
  return { ...real, CONTENT: [...ladder], SKILLS_WITH_ITEMS: new Set(ladder.flatMap((a) => a.skills)) };
});

import { CONTENT } from "../content/index"; // the mocked pool: a test may narrow it (the session reads it on creation)
import { createSession, REDEMO_AFTER_INEFFICIENT, type Session } from "./session";
import { mastersSkill } from "../content/kinds";
import { MASTERY_THRESHOLD } from "../core/constants";
import type { Activity } from "../core/types";
import { countsAs, rangeShown, recordSolved, skillLadders, type Solved, solvedFromAttempts } from "../mastery/evidence";
import { type KindRuns, kindRunsFromAttempts, recordKind } from "../mastery/kinds";
import { getAllAttempts, openMathlingsDB, putAttempt, putMastery } from "../persistence/db";
import { COUNT_ON_LADDER } from "../player/wave1bSamples";

const COUNT = "fluency.count_on";
const ADD = "fluency.add_within_20";
const itemById = new Map<string, Activity>(COUNT_ON_LADDER.map((a) => [a.id, a]));
const smallerFirst = (a: Activity) => a.type === "number_line_jump" && a.start < (a.step ?? 0);

const open: Session[] = [];
const track = (s: Session): Session => (open.push(s), s);
beforeEach(async () => {
  await deleteDB("mathlings");
  CONTENT.splice(0, CONTENT.length, ...COUNT_ON_LADDER);
});
afterEach(() => {
  while (open.length) open.pop()!.close();
});

/** Answer the guide's demonstration (the first count on item ever served is one): right, guided. */
async function pastTheDemo(s: Session): Promise<void> {
  expect(s.presentation()?.demonstrate).toBe(true);
  await s.submit({ correct: true });
}

describe("an inefficient start (E14)", () => {
  it("is a miss for counting on and an ordinary success for adding within 20", async () => {
    const after = async (strategy: string) => {
      await deleteDB("mathlings");
      const s = track(await createSession());
      await pastTheDemo(s);
      const item = s.current()!;
      const before = { ...s.mastery() };
      await s.submit({ correct: true, strategy });
      const m = { item: item.id, before, count: s.mastery()[COUNT].pKnown, add: s.mastery()[ADD].pKnown };
      s.close();
      open.pop();
      return m;
    };
    const fast = await after("count_on.from-bigger");
    const slow = await after("count_on.started-smaller");
    expect(slow.item).toBe(fast.item); // the same item, served the same way
    expect(slow.count).toBeLessThan(fast.count);
    expect(slow.count).toBeLessThan(slow.before[COUNT]?.pKnown ?? 0.2); // a miss: below where it was
    expect(slow.add).toBe(fast.add); // adding within 20 learns the same from either start
  });

  it("is logged with its strategy, and the rebuild from the log matches the rule the live session used", async () => {
    let now = 1000; // a clock that moves, so the log replays in the order it was played
    const s = track(await createSession(undefined, undefined, () => (now += 10)));
    // The live rule, applied to exactly what was answered: what the session must have recorded.
    const expectedSolved: Solved = new Map();
    const expectedRuns: KindRuns = new Map();
    const submitted: (string | undefined)[] = [];
    const script = ["count_on.from-bigger", "count_on.started-smaller", "count_on.direct", undefined, "count_on.counted-all", "count_on.from-bigger", "count_on.other-start"];
    for (let i = 0; submitted.length < script.length; i += 1) {
      const item = s.current()!;
      if (s.presentation()?.demonstrate) {
        await s.submit({ correct: true }); // the guide's demonstration (the first, or a re-demonstration): guided, no evidence
        recordKind(expectedRuns, item, false, mastersSkill);
        continue;
      }
      const strategy = script[submitted.length];
      const correct = submitted.length !== 3; // one miss among them
      submitted.push(strategy);
      await s.submit(strategy === undefined ? { correct } : { correct, strategy });
      recordSolved(expectedSolved, item.id, item.skills.filter((sk) => countsAs(item, sk, correct, strategy)));
      recordKind(expectedRuns, item, correct, mastersSkill, strategy);
    }
    const db = await openMathlingsDB();
    const log = (await getAllAttempts(db)).sort((x, y) => x.ts - y.ts);
    db.close();
    // Every strategy reached the log, and none was invented where the player gave none.
    expect(log.filter((a) => !a.guided).map((a) => a.strategy)).toEqual(submitted);
    expect(log.filter((a) => a.guided).every((a) => a.strategy === undefined)).toBe(true);
    // The rebuild judges each row as the live session did.
    expect(solvedFromAttempts(log, itemById)).toEqual(expectedSolved);
    expect(kindRunsFromAttempts(log, itemById, mastersSkill)).toEqual(expectedRuns);
    // Counting on was solved only by the efficient starts; adding within 20 by every right one.
    expect(expectedSolved.get(COUNT)?.size ?? 0).toBeLessThan(expectedSolved.get(ADD)?.size ?? 0);
  });
});

describe("range facets in the session (E24)", () => {
  it("hold counting on back until a sum written bigger first is solved too", async () => {
    // Six sums written smaller first and one written bigger first (4 + 1). The child has counted on right
    // from the bigger addend on four of the six, the hardest among them, and P(known) is just under the
    // threshold: the range is there, the second facet is not.
    const pool = [...COUNT_ON_LADDER.filter(smallerFirst), COUNT_ON_LADDER[1]];
    expect(pool.at(-1)?.id).toBe("number_line_jump:count_on-4-1");
    CONTENT.splice(0, CONTENT.length, ...pool);
    const done = pool.filter(smallerFirst).slice(2); // 3 + 6, 2 + 9, 3 + 12, 1 + 17
    const db = await openMathlingsDB();
    for (const [i, a] of done.entries()) {
      await putAttempt(db, { activityId: a.id, skills: a.skills, correct: true, predicted: 0.5, ts: 1000 + i, strategy: "count_on.from-bigger" });
    }
    await putMastery(db, COUNT, { pKnown: MASTERY_THRESHOLD - 0.01 }, 1000);
    db.close();
    const solved = solvedFromAttempts(
      done.map((a) => ({ activityId: a.id, skills: a.skills, correct: true, strategy: "count_on.from-bigger" })),
      itemById,
    );
    expect(rangeShown(COUNT, solved, skillLadders(pool), () => true)).toBe(true); // without facets it would be shown

    const s = track(await createSession());
    let sawSmaller = 0;
    for (let i = 0; i < 12; i += 1) {
      const item = s.current()!;
      expect(s.presentation()?.demonstrate, item.id).toBe(false); // the kind has been played
      const masters = s.wouldMaster(true, false, "count_on.from-bigger");
      await s.submit({ correct: true, strategy: "count_on.from-bigger" });
      const mastered = s.mastery()[COUNT].pKnown >= MASTERY_THRESHOLD;
      expect(masters, item.id).toBe(mastered);
      if (smallerFirst(item)) {
        sawSmaller += 1;
        expect(mastered, `${item.id}: one facet only`).toBe(false);
        continue;
      }
      expect(mastered, `${item.id}: the second facet solved`).toBe(true);
      break;
    }
    expect(s.mastery()[COUNT].pKnown).toBeGreaterThanOrEqual(MASTERY_THRESHOLD);
    expect(sawSmaller, "a sum written smaller first came first, and did not master it").toBeGreaterThan(0);
  });

  it("an inefficient start never solves a facet: the slow way on every bigger-first sum leaves it held", async () => {
    const db = await openMathlingsDB();
    for (const [i, a] of COUNT_ON_LADDER.filter(smallerFirst).entries()) {
      await putAttempt(db, { activityId: a.id, skills: a.skills, correct: true, predicted: 0.5, ts: 1000 + i, strategy: "count_on.from-bigger" });
    }
    await putMastery(db, COUNT, { pKnown: MASTERY_THRESHOLD - 0.01 }, 1000);
    db.close();
    const s = track(await createSession());
    for (let i = 0; i < 12; i += 1) {
      const item = s.current()!;
      const strategy = smallerFirst(item) ? "count_on.from-bigger" : "count_on.started-smaller"; // always starts on the second number
      expect(s.wouldMaster(true, s.presentation()?.demonstrate ? undefined : false, strategy), item.id).toBe(false);
      await s.submit(s.presentation()?.demonstrate ? { correct: true } : { correct: true, strategy });
      expect(s.mastery()[COUNT].pKnown, item.id).toBeLessThan(MASTERY_THRESHOLD);
    }
  });
});

describe("re-demonstration (E16 g)", () => {
  /** Answer right with `strategy` until the session asks to demonstrate; how many answers that took. */
  async function untilDemo(s: Session, strategy: string, limit = 6): Promise<number> {
    for (let n = 0; n < limit; n += 1) {
      if (s.presentation()?.demonstrate) return n;
      await s.submit({ correct: true, strategy });
    }
    return -1;
  }

  it("shows the demonstration again once after two inefficient right starts in a row, on the kind's demonstration rung", async () => {
    expect(REDEMO_AFTER_INEFFICIENT).toBe(2);
    const s = track(await createSession());
    const demoRung = s.current()!.id; // the first demonstration is the kind's demonstration rung
    await pastTheDemo(s);
    // Three efficient starts first, so the demonstration rung is no longer among the items just played
    // (a rung played within the last three is not served again; then the item chosen is demonstrated).
    for (let i = 0; i < 3; i += 1) await s.submit({ correct: true, strategy: "count_on.from-bigger" });
    expect(s.presentation()?.demonstrate).toBe(false);
    expect(await untilDemo(s, "count_on.started-smaller")).toBe(2);
    expect(s.current()!.id).toBe(demoRung);
    await s.submit({ correct: true }); // the demonstration, guided
    const db = await openMathlingsDB();
    const last = (await getAllAttempts(db)).sort((x, y) => x.ts - y.ts).at(-1)!;
    db.close();
    expect(last.guided).toBe(true); // logged guided
    expect(s.presentation()?.demonstrate).toBe(false); // it fired once, and the count starts over
    expect(await untilDemo(s, "count_on.started-smaller")).toBe(2);
  });

  it("an efficient start or a miss in between starts the count again", async () => {
    const s = track(await createSession());
    await pastTheDemo(s);
    await s.submit({ correct: true, strategy: "count_on.counted-all" });
    await s.submit({ correct: true, strategy: "count_on.from-bigger" }); // efficient: starts over
    await s.submit({ correct: true, strategy: "count_on.other-start" });
    expect(s.presentation()?.demonstrate).toBe(false);
    await s.submit({ correct: false, strategy: "count_on.started-smaller" }); // a miss: starts over
    await s.submit({ correct: true, strategy: "count_on.started-smaller" });
    expect(s.presentation()?.demonstrate).toBe(false);
    await s.submit({ correct: true }); // no start traced: inefficient, the second in a row
    expect(s.presentation()?.demonstrate).toBe(true);
  });

  it("an efficient learner is never shown it again", async () => {
    const s = track(await createSession());
    await pastTheDemo(s);
    expect(await untilDemo(s, "count_on.from-bigger", 10)).toBe(-1);
  });

  it("rebuilds the count from the log, so a reload still shows it", async () => {
    const s = track(await createSession());
    await pastTheDemo(s);
    await s.submit({ correct: true, strategy: "count_on.started-smaller" });
    await s.submit({ correct: true, strategy: "count_on.started-smaller" });
    expect(s.presentation()?.demonstrate).toBe(true);
    s.close();
    open.pop();
    const again = track(await createSession());
    expect(again.presentation()?.demonstrate).toBe(true);
  });
});
