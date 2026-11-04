import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { getSetting, openMathlingsDB, putSetting } from "../persistence/db";
import { VARIETY_WINDOW } from "../world/pick";
import {
  RECENT_AREAS_KEY,
  RECENT_AREAS_MAX,
  loadRecentAreas,
  saveRecentAreas,
  tidyRecentAreas,
  withRecentArea,
} from "./recentAreas";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("recent places (Newton's pick's variety history)", () => {
  it("keeps exactly as many places as the pick's variety window reads", () => {
    expect(RECENT_AREAS_MAX).toBe(VARIETY_WINDOW);
  });

  it("puts the place just started first, keeps each place once and drops the oldest past two", () => {
    let recent: string[] = [];
    recent = withRecentArea(recent, "number_meadow");
    expect(recent).toEqual(["number_meadow"]);
    recent = withRecentArea(recent, "fact_forest");
    expect(recent).toEqual(["fact_forest", "number_meadow"]); // newest first
    recent = withRecentArea(recent, "place_valley");
    expect(recent).toEqual(["place_valley", "fact_forest"]); // the oldest falls off
    recent = withRecentArea(recent, "fact_forest");
    expect(recent).toEqual(["fact_forest", "place_valley"]); // a replay moves to the front, never twice
  });

  it("does not change the list it is given", () => {
    const before = ["fact_forest", "number_meadow"];
    withRecentArea(before, "balance_bay");
    expect(before).toEqual(["fact_forest", "number_meadow"]);
  });

  it("reads a missing, old or damaged record as no recent places", () => {
    expect(tidyRecentAreas(undefined)).toEqual([]);
    expect(tidyRecentAreas("number_meadow")).toEqual([]);
    expect(tidyRecentAreas({ ids: ["number_meadow"] })).toEqual([]);
    expect(tidyRecentAreas([1, 2])).toEqual([]);
    expect(tidyRecentAreas(["number_meadow", ""])).toEqual([]); // one bad entry: the record is not trusted
  });

  it("tidies a valid record: each place once, newest first, at most two", () => {
    expect(tidyRecentAreas(["a", "a", "b", "c"])).toEqual(["a", "b"]);
  });

  it("round-trips through the settings store under its own key, beside appSettings", async () => {
    const db = await openMathlingsDB();
    expect(await loadRecentAreas(db)).toEqual([]); // a fresh profile
    await saveRecentAreas(db, ["fact_forest", "number_meadow", "place_valley"]);
    expect(await getSetting(db, RECENT_AREAS_KEY)).toEqual(["fact_forest", "number_meadow"]); // never more than two written
    expect(await loadRecentAreas(db)).toEqual(["fact_forest", "number_meadow"]);
    await putSetting(db, RECENT_AREAS_KEY, { broken: true });
    expect(await loadRecentAreas(db)).toEqual([]); // a damaged record starts over
    db.close();
  });
});
