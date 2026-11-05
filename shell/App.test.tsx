import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deleteDB } from "idb";
import App from "./App";
import { getSetting, openMathlingsDB, putChoice, putMastery, putOwnedReward, putProfile, putSetting } from "../persistence/db";
import { exportSnapshot } from "../persistence/transfer";
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings } from "../settings/settings";
import { RECENT_AREAS_KEY } from "../settings/recentAreas";
import { SANDBOX_BOARDS } from "../sandbox/boards";
import { CONTENT } from "../content/index";
import { REGIONS } from "../rewards/catalog";
import type { Presentation, Session } from "./session";
import { COUNT_ON } from "../player/wave1bSamples";

// The session App opens, passed through untouched unless a test wraps it (to give an item Newton's offer).
const sessionHook = vi.hoisted(() => ({ wrap: null as null | ((s: Session, regionId?: string) => Session) }));
vi.mock("./session", async () => {
  const actual = await vi.importActual<typeof import("./session")>("./session");
  return {
    ...actual,
    createSession: async (...args: Parameters<typeof actual.createSession>) => {
      const s = await actual.createSession(...args);
      return sessionHook.wrap ? sessionHook.wrap(s, args[1]) : s;
    },
  };
});

// Newton's "Welcome back, {name}!": said at once, unless a test holds it to see what waits for it.
const welcomeHook = vi.hoisted(() => ({ hold: false, release: () => {} }));
vi.mock("../audio/speakWithName", () => ({
  speakTextWithName: () =>
    welcomeHook.hold
      ? new Promise<void>((resolve) => {
          welcomeHook.release = resolve; // the test ends the line when it chooses
        })
      : Promise.resolve(), // the line is over straight away
}));

beforeEach(async () => {
  await deleteDB("mathlings");
});

afterEach(() => {
  vi.restoreAllMocks();
  sessionHook.wrap = null;
  welcomeHook.hold = false;
});

type User = ReturnType<typeof userEvent.setup>;

/** A fresh install first asks a grown-up for the child's name: "Skip for now" goes on without one. */
async function skipName(user: User) {
  await user.click(await screen.findByTestId("name-skip")); // no name: lines are said without it
}

/** A fresh install opens on the name screen, then the warm-up; skip both to reach the map. */
async function skipWarmup(user: User) {
  await skipName(user); // the grown-up's name screen
  await user.click(await screen.findByTestId("placement-skip")); // the child's warm-up
  await screen.findByTestId("world-map");
}

/** Read the whole database through a second connection (the app keeps its own open). */
async function snapshot() {
  const db = await openMathlingsDB();
  try {
    return await exportSnapshot(db);
  } finally {
    db.close();
  }
}

function piece(id: string) {
  return screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === id)!;
}

/**
 * Play the warm-up from its intro: gates 1 (counting) and 2 (adding) all right,
 * then a miss on gate 3 (place value), which ends it. Leaves the end screen up.
 */
async function passTwoGatesThenMiss(user: User) {
  await skipName(user); // past the grown-up's name screen
  await user.click(await screen.findByTestId("placement-start"));

  const next = async () => user.click(await screen.findByTestId("placement-next"));
  const berries = async (n: number) => {
    for (let i = 0; i < n; i++) {
      piece(`counter-${i}`).focus();
      await user.keyboard("{Enter}{Enter}");
    }
    await user.click(screen.getByTestId("tenframe-done"));
  };

  // Gate 1 (counting): 3 berries, hop the frog to 4, 5 berries — all right.
  await berries(3);
  await next();
  piece("marker").focus();
  await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
  await user.click(screen.getByTestId("numberline-done"));
  await next();
  await berries(5);
  await next();
  // Gate 2 (adding): 5 + 3 = 8 — right.
  await user.click(screen.getByTestId("pad-8"));
  await user.click(screen.getByTestId("fact-done"));
  await next();
  // Gate 3 (place value): build 23 — Done with an empty board, a miss. The warm-up ends.
  await user.click(screen.getByTestId("baseten-done"));
  await next();
}

/**
 * Shell smoke/integration: navigation between the ungated views (home / collection /
 * free play), the first-launch warm-up, and the parental-gate-guarded grown-up area.
 */
describe("App shell", () => {
  it("first launch asks a grown-up for the child's name, then opens Newton's warm-up before the world map", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByTestId("name-view")).toBeInTheDocument(); // the name comes first
    expect(screen.queryByTestId("placement")).not.toBeInTheDocument(); // the warm-up waits for it
    await skipName(user); // "Skip for now"
    expect(await screen.findByTestId("placement")).toBeInTheDocument(); // then the warm-up
    expect(screen.queryByTestId("world-map")).not.toBeInTheDocument();
  });

  it("a saved name stays on the device (profile store, never settings), greets on the map and is asked only once", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.type(await screen.findByTestId("name-input"), "Mia"); // the grown-up types it
    await user.click(screen.getByTestId("name-save")); // and saves it
    await user.click(await screen.findByTestId("placement-skip")); // the child skips the warm-up
    expect(await screen.findByTestId("map-greeting")).toHaveTextContent("Tap a place to play, Mia!"); // the name on the map
    unmount();

    const snap = await snapshot();
    expect(snap.profile?.name).toBe("Mia"); // kept in the profile store
    expect(JSON.stringify(snap.settings)).not.toContain("Mia"); // never in settings
    render(<App />); // a second launch
    expect(await screen.findByTestId("world-map")).toBeInTheDocument(); // straight to the map
    expect(screen.queryByTestId("name-view")).not.toBeInTheDocument(); // not asked again
  });

  it("My Jungle opens from the map, and picking a colour theme sets it on the page and keeps it", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByRole("button", { name: /jungle friends/i })); // the map's My Jungle button
    expect(await screen.findByTestId("screen")).toHaveAttribute("data-view", "collection"); // My Jungle is open
    unmount();
    const db = await openMathlingsDB();
    await putChoice(db, "theme", "theme.calm"); // a saved pick, as the chooser writes it
    db.close();
    render(<App />); // the next launch
    await screen.findByTestId("world-map");
    expect(document.documentElement.getAttribute("data-theme")).toBe("calm"); // applied from the first frame
  });

  it("Skip warm-up goes to the map with zero progress, saves the flag and seeds nothing", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await skipWarmup(user);
    // The map is up and says what Banana Grove teaches (no counter is shown; the snapshot below proves zero progress).
    expect(screen.getByTestId("topic-number_meadow")).toHaveTextContent("Counting");
    unmount();

    const snap = await snapshot();
    expect(snap.mastery).toEqual([]);
    expect(snap.attempts).toEqual([]);
    const db = await openMathlingsDB();
    expect((await loadSettings(db)).placementDone).toBe(true);
    db.close();

    // A second launch goes straight to the map.
    render(<App />);
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
    expect(screen.queryByTestId("placement")).not.toBeInTheDocument();
  });

  it("an existing learner (mastery rows, no placement flag) is asked for the name once but never sees the warm-up", async () => {
    const user = userEvent.setup();
    const db = await openMathlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.5 });
    db.close();
    render(<App />);
    await skipName(user); // the name screen is new to them, so it is offered once
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
    expect(screen.queryByTestId("placement")).not.toBeInTheDocument();
  });

  it("keeps a place's stamp in the journal when the child owns its thank-you sticker, whatever mastery says now", async () => {
    const user = userEvent.setup();
    const db = await openMathlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.5 }); // Banana Grove is not helped by mastery today
    await putOwnedReward(db, { id: "sticker.place.number_meadow", kind: "sticker", earnedAt: 1 }); // but it was helped once
    db.close();
    render(<App />);
    await skipName(user);
    await user.click(await screen.findByTestId("open-journal"));
    expect(await screen.findByTestId("journal-place-number_meadow")).toHaveAttribute("data-state", "helped"); // the stamp stays
    expect(screen.getByTestId("journal-place-fact_forest")).not.toHaveAttribute("data-state", "helped"); // nothing else is stamped
  });

  it("finishing the warm-up seeds the passed gates' prerequisites at 0.6 and writes nothing else", async () => {
    const user = userEvent.setup();
    render(<App />);
    await passTwoGatesThenMiss(user);
    await user.click(await screen.findByTestId("placement-finish"));
    await screen.findByTestId("world-map");

    const snap = await snapshot();
    // Adding within 20 sits on make ten, which sits on cardinality and on Hammock Hollow's number bonds, and on
    // counting on (Wave 1b E7), which sits on counting from any number and on adding to and taking from.
    expect(snap.mastery).toEqual([
      { skill: "fluency.count_on", pKnown: 0.6 },
      { skill: "fluency.make_ten", pKnown: 0.6 },
      { skill: "number_sense.cardinality", pKnown: 0.6 },
      { skill: "number_sense.count", pKnown: 0.6 },
      { skill: "number_sense.count_sequence", pKnown: 0.6 },
      { skill: "operations.join_separate_10", pKnown: 0.6 },
      { skill: "operations.number_bonds_10", pKnown: 0.6 },
    ]);
    expect(snap.attempts).toEqual([]);
    expect(snap.facts).toEqual([]);
    expect(snap.collection).toEqual([]);
    expect(snap.settings?.map((s) => s.key)).toEqual(["appSettings", "nameAsked"]); // the settings and the "name screen shown" flag, nothing else
    expect((snap.settings?.[0].value as { placementDone: boolean }).placementDone).toBe(true);
    // Seeded, not mastered (pKnown 0.6 is below the 95% mastery line, and no Mathling was earned above);
    // the map shows the place's topic, not a counter.
    expect(screen.getByTestId("topic-number_meadow")).toHaveTextContent("Counting");
  });

  it("a seeding failure never traps the child: Go to the map still reaches the map", async () => {
    const user = userEvent.setup();
    render(<App />);
    await passTwoGatesThenMiss(user);
    // Every mastery read inside seedPlacement now fails (as a broken or full store would).
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis.IDBObjectStore.prototype, "get").mockImplementation(() => {
      throw new DOMException("store unavailable", "UnknownError");
    });
    await user.click(await screen.findByTestId("placement-finish"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
    expect(error).toHaveBeenCalled();
    vi.restoreAllMocks();
    expect((await snapshot()).mastery).toEqual([]);
  });

  it("free play writes nothing to IndexedDB: play every board, clear, go back", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    const before = await snapshot();

    // Count every write path: object-store mutations and read-write transactions.
    const store = globalThis.IDBObjectStore.prototype;
    const writes = [
      vi.spyOn(store, "put"),
      vi.spyOn(store, "add"),
      vi.spyOn(store, "delete"),
      vi.spyOn(store, "clear"),
    ];
    const tx = vi.spyOn(globalThis.IDBDatabase.prototype, "transaction");

    await user.click(screen.getByTestId("open-sandbox"));
    for (const b of SANDBOX_BOARDS) {
      await user.click(await screen.findByTestId(`sandbox-pick-${b.kind}`));
      const nodes = screen.getAllByTestId("entity-node").slice(0, 4);
      for (const n of nodes) {
        n.focus();
        await user.keyboard("{Enter}{Enter}");
      }
      if (b.kind === "number_line") {
        piece("marker").focus();
        await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{Enter}");
      }
      await user.click(screen.getByTestId("sandbox-clear"));
      await user.click(screen.getByTestId("sandbox-back"));
    }
    await user.click(screen.getByTestId("sandbox-exit"));
    await screen.findByTestId("world-map");

    for (const w of writes) expect(w).not.toHaveBeenCalled();
    expect(tx.mock.calls.filter(([, mode]) => mode === "readwrite" || mode === "versionchange")).toEqual([]);
    vi.restoreAllMocks();
    await waitFor(async () => expect(await snapshot()).toEqual(before));
  }, 15_000); // plays all five boards: about 3 s alone, over the 5 s default when the full suite shares a busy CPU

  it("opens the collection (ungated) and returns home", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);

    await user.click(screen.getByTestId("open-collection"));
    expect(await screen.findByTestId("collection")).toBeInTheDocument();
    expect(screen.getByTestId("collection-count").textContent).toMatch(/0 of 10 friends met/);

    await user.click(screen.getByTestId("collection-back"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
  });

  it("opens a place whose activities have not shipped yet on the empty-state screen, never another place's items", async () => {
    // Jaguar Rocks and Hammock Hollow opened with Wave 1a before their families ship their items.
    const empty = REGIONS.filter((r) => !CONTENT.some((c) => c.skills.some((s) => r.skills.includes(s))));
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    for (const region of empty) {
      await user.click(screen.getByTestId(`region-${region.id}`));
      expect(await screen.findByText(/Nothing to practise here right now/), region.id).toBeInTheDocument();
      expect(screen.queryByTestId("board"), region.id).not.toBeInTheDocument(); // no item borrowed from another place
      await user.click(screen.getByRole("button", { name: "Back to the map" }));
      expect(await screen.findByTestId("world-map"), region.id).toBeInTheDocument();
    }
    await user.click(screen.getByTestId("region-number_meadow")); // a place with items still plays
    expect(await screen.findByTestId("board")).toBeInTheDocument();
  });

  it("plays an unready area's on-ramp as the session presents it: a demonstrated warm-up, concrete, hints from the strategy, on Atlas's crates", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByTestId("region-place_valley")); // Tower Cliffs on a fresh profile: its skills are not ready
    await screen.findByTestId("board");
    const section = screen.getByRole("region", { name: "activity" });
    expect(section).toHaveAttribute("data-host", "place_valley"); // a warm-up from Banana Grove, drawn here
    expect(section).toHaveAttribute("data-guide", "beaker"); // asked by its own guide, in its own voice
    expect(section).toHaveAttribute("data-demonstrate", "true"); // a kind this child has never played
    expect(section).toHaveAttribute("data-hint-start", "strategy");
    expect(section).toHaveAttribute("data-cpa-level", "concrete");
    expect(section.querySelector("[data-theme]")).toHaveAttribute("data-theme", "crate");
    expect(screen.queryByTestId("session-offer")).not.toBeInTheDocument(); // no offer before any miss
  });

  it("Banana Grove plays as before: no on-ramp, no host, hints from the nudge", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByTestId("region-number_meadow"));
    await screen.findByTestId("board");
    const section = screen.getByRole("region", { name: "activity" });
    expect(section).not.toHaveAttribute("data-host");
    expect(section).toHaveAttribute("data-hint-start", "nudge");
    expect(section.querySelector("[data-theme]")).toHaveAttribute("data-theme", "basket");
  });

  /** Give every Tower Cliffs item the offer the session makes after three first-try misses in a row. */
  const OFFER = { placeId: "number_meadow", placeName: "Banana Grove", line: "Want to try Banana Grove for a bit?", speaker: "newton" };
  /** How many times the play screen told a Tower Cliffs session its offer was turned down. */
  const declined = { count: 0 };
  function offerAtTowerCliffs(current?: () => ReturnType<Session["current"]>) {
    declined.count = 0;
    sessionHook.wrap = (s, regionId) => {
      if (regionId !== "place_valley") return s;
      const withOffer = new Map<string, Presentation>();
      const now = current ?? (() => s.current());
      return {
        ...s,
        current: now,
        declineOffer: () => {
          declined.count += 1;
          s.declineOffer();
        },
        presentation: () => {
          const p = s.presentation();
          const item = now();
          if (!p || !item) return p;
          const memo = withOffer.get(item.id) ?? { ...p, offer: OFFER };
          withOffer.set(item.id, memo);
          return memo;
        },
      };
    };
  }

  it("shows Newton's offer in a row above the board; Keep playing closes it, Let's go starts the offered place", async () => {
    offerAtTowerCliffs();
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByTestId("region-place_valley"));
    const offer = await screen.findByTestId("session-offer");
    expect(offer).toHaveTextContent("Want to try Banana Grove for a bit?");
    expect(offer).toHaveAttribute("data-place", "number_meadow");
    expect(screen.getByTestId("board")).toBeInTheDocument(); // never blocking: the board is still there to play
    expect(screen.getByTestId("board-aside")).toContainElement(offer); // laid out above the board, in the flow
    expect(screen.getByTestId("board")).not.toContainElement(offer);
    expect(declined.count).toBe(0);
    // a picture on each answer for a child who cannot read: an arrow to go, this board's own picture to stay
    expect(screen.getByTestId("offer-go-icon")).toHaveTextContent("➡️");
    expect(screen.getByTestId("offer-stay-icon").textContent?.trim()).not.toBe("");
    expect(screen.getByRole("button", { name: "Keep playing" })).toBe(screen.getByTestId("offer-stay")); // the picture is not read out
    await user.click(screen.getByTestId("offer-stay"));
    expect(screen.queryByTestId("session-offer")).not.toBeInTheDocument();
    expect(declined.count, "Keep playing tells the session, so the next offer waits longer").toBe(1);
    expect(document.activeElement).toBe(screen.getByTestId("story-ask")); // focus goes to the question, never the page
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-host", "place_valley"); // still at Tower Cliffs

    await user.click(screen.getByTestId("activity-back")); // back to the map, and in again: a new session, a new offer
    await user.click(await screen.findByTestId("region-place_valley"));
    await user.click(await screen.findByTestId("offer-go"));
    await waitFor(() => expect(screen.getByRole("region", { name: "activity" })).not.toHaveAttribute("data-host")); // Banana Grove's own item
    expect(screen.getAllByRole("region", { name: "activity", hidden: true })).toHaveLength(1); // the Tower Cliffs player is gone
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-region", "number_meadow");
    expect(screen.queryByTestId("session-offer")).not.toBeInTheDocument();
  });

  it("Keep playing by keyboard keeps focus on the play screen", async () => {
    offerAtTowerCliffs();
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByTestId("region-place_valley"));
    (await screen.findByTestId("offer-stay")).focus(); // reached by Tab
    await user.keyboard("{Enter}");
    expect(screen.queryByTestId("session-offer")).not.toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(screen.getByTestId("story-ask"));
  });

  it("Let's go onto the very item on screen still mounts a fresh player for the new session, and records nothing", async () => {
    // Tower Cliffs shows Banana Grove's first item, the one a new Banana Grove session opens on (its
    // demonstration of two bananas).
    const first = CONTENT.find((c) => c.id === "ten_frame_build:2")!;
    offerAtTowerCliffs(() => first);
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByTestId("region-place_valley"));
    await screen.findByTestId("session-offer");
    const before = screen.getByRole("region", { name: "activity" });
    expect(before).toHaveAttribute("data-region", "number_meadow"); // the borrowed item's own region
    await user.click(screen.getByTestId("offer-go"));
    await waitFor(() => expect(screen.queryByTestId("session-offer")).not.toBeInTheDocument());
    const after = screen.getByRole("region", { name: "activity" });
    expect(after).not.toBe(before); // a new player, not the old one carried over on the same item id
    expect(screen.getAllByRole("region", { name: "activity", hidden: true })).toHaveLength(1);
    expect((await snapshot()).attempts).toHaveLength(0); // nothing was answered, nothing recorded
  });

  it("passes the first try's strategy to the session's mastery check and its record (contract wave-1b.md §2.3 item 11)", async () => {
    // Lily Pond serves a Count On From the Bigger item (synthetic until its package ships them), played plainly.
    const seen: { wouldMaster: unknown[][]; submit: unknown[] } = { wouldMaster: [], submit: [] };
    sessionHook.wrap = (s, regionId) => {
      if (regionId !== "fact_forest") return s;
      return {
        ...s,
        current: () => COUNT_ON,
        presentation: () => ({ ...s.presentation()!, demonstrate: false, onRamp: false, warmUp: false, host: null, offer: null, hintStart: "nudge", cpa: "concrete" }),
        wouldMaster: (...args: Parameters<Session["wouldMaster"]>) => {
          seen.wouldMaster.push(args);
          return false;
        },
        submit: async (answered) => {
          seen.submit.push(answered);
          return [];
        },
      };
    };
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByTestId("region-fact_forest"));
    await screen.findByTestId("board");
    // Rhythm stands on the first addend, 2: hop him to the sum, 9, and press Done. No start card was chosen
    // and he never left 2 for a start of his own, so the start is "other" (the board as built today).
    piece("marker").focus();
    await user.keyboard(`{Enter}${"{ArrowRight}".repeat(7)}{Enter}`);
    await user.click(screen.getByTestId("numberline-done"));
    await waitFor(() => expect(seen.submit).toHaveLength(1));
    expect(seen.submit[0]).toEqual({ correct: true, guided: false, strategy: "count_on.other-start" });
    expect(seen.wouldMaster).toContainEqual([true, false, "count_on.other-start"]);
  });

  it("travels the World: Jungle -> globe -> World map -> Coral Reef -> east arrow -> Jungle map", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);

    await user.click(screen.getByRole("button", { name: "World map" })); // the globe on the Jungle map
    expect(await screen.findByTestId("world-view")).toBeInTheDocument(); // the World map
    expect(screen.getByTestId("land-jungle")).toHaveAttribute("data-here", "true"); // Newton is in the Jungle

    await user.click(screen.getByTestId("land-reef")); // Coral Reef
    expect(await screen.findByTestId("land-view")).toHaveAttribute("data-land", "reef"); // the Reef's page
    expect(screen.getByRole("heading", { name: "Coral Reef" })).toBeInTheDocument(); // its name in the header

    await user.click(screen.getByTestId("signpost-jungle")); // the Reef's east arrow
    expect(await screen.findByTestId("world-map")).toBeInTheDocument(); // back on the Jungle's journey map

    await user.click(screen.getByRole("button", { name: "World map" })); // the globe again
    expect(await screen.findByTestId("world-view")).toBeInTheDocument(); // the World map
    expect(screen.getByTestId("land-jungle")).toHaveAttribute("data-here", "true"); // Newton came home with the child
  });

  it("guards the grown-up area behind the parental gate; cancel returns home", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);

    await user.click(screen.getByTestId("open-settings"));
    expect(await screen.findByTestId("parental-gate")).toBeInTheDocument();

    await user.click(screen.getByTestId("gate-cancel"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
  });

  it("passing the gate reaches the parent hub (with the play-together cards) and then settings", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);

    await user.click(screen.getByTestId("open-settings"));
    const gate = await screen.findByTestId("parental-gate");

    // Solve the challenge by reading the rendered "a × b" question.
    const match = gate.textContent?.match(/(\d+)\s*[×x*]\s*(\d+)/);
    expect(match).not.toBeNull();
    const product = Number(match![1]) * Number(match![2]);
    await user.type(screen.getByTestId("gate-input"), String(product));
    await user.click(screen.getByTestId("gate-submit"));

    expect(await screen.findByTestId("parent-hub")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Play together" })).toBeInTheDocument();

    await user.click(screen.getByTestId("parent-open-settings"));
    expect(await screen.findByTestId("settings")).toBeInTheDocument();
  });
});

/** Pass the parental gate from the map by reading its "a × b" question, and reach the grown-ups' hub. */
async function passGate(user: User) {
  await user.click(screen.getByTestId("open-settings"));
  const gate = await screen.findByTestId("parental-gate");
  const [, a, b] = gate.textContent?.match(/(\d+)\s*[×x*]\s*(\d+)/) ?? [];
  await user.type(screen.getByTestId("gate-input"), String(Number(a) * Number(b)));
  await user.click(screen.getByTestId("gate-submit"));
  await screen.findByTestId("parent-hub");
}

/**
 * A returning learner: the warm-up is done, the name was asked, the story's prologue was seen (so no
 * story moment sits over the map), motion is reduced (so Newton stands at his pick at once), and the given
 * skills are known. Optionally a saved name.
 */
async function seedReturning(known: string[], name?: string) {
  const db = await openMathlingsDB();
  await putSetting(db, SETTINGS_KEY, { ...DEFAULT_SETTINGS, placementDone: true, reducedMotion: true });
  await putSetting(db, "nameAsked", true);
  await putSetting(db, "storySeen", ["prologue", "arrive_land:jungle"]);
  for (const skill of known) await putMastery(db, skill as never, { pKnown: 0.97 });
  if (name) await putProfile(db, { name, updatedAt: 1 });
  db.close();
}

/** Open a place from the map and come straight back, answering nothing. */
async function visit(user: User, regionId: string) {
  await user.click(screen.getByTestId(`region-${regionId}`));
  await user.click(await screen.findByTestId("activity-back"));
  await screen.findByTestId("world-map");
}

describe("App shell: Newton's pick", () => {
  it("a fresh profile gets the on-ramp pick, Banana Grove, and the grown-ups' hub shows why", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-suggested", "number_meadow"); // counting is the only skill ready
    await passGate(user);
    expect(screen.getByTestId("newtons-pick")).toHaveAttribute("data-region", "number_meadow");
    expect(screen.getByTestId("pick-reason")).toHaveTextContent("Newton suggests Banana Grove because your child is ready for counting.");
  });

  it("the pick changes after playing a place: the place just played loses its variety part", async () => {
    const user = userEvent.setup();
    // Four places have a skill ready; Banana Grove wins the tie. Wave 1b's doubles and heavier and lighter are
    // known too, so a package that lands either kind's items alone (doubles is a ready root while counting on
    // has none) leaves the tie as it is (contract wave-1b.md §2.3 item 3).
    await seedReturning(["number_sense.count", "number_sense.cardinality", "fluency.doubles_near", "measurement.attributes"]);
    render(<App />);
    expect(await screen.findByTestId("world-map")).toHaveAttribute("data-suggested", "number_meadow");
    await visit(user, "number_meadow");
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-suggested", "place_valley"); // the next tied place on the path
    await passGate(user);
    expect(screen.getByTestId("pick-reason")).toHaveTextContent("Newton suggests Tower Cliffs because your child is ready for teen numbers.");
  });

  it("saves the recent places newest first, at most two, and reads them again on the next launch", async () => {
    const user = userEvent.setup();
    await seedReturning(["number_sense.count", "number_sense.cardinality"]);
    const first = render(<App />);
    await screen.findByTestId("world-map");
    await visit(user, "number_meadow");
    await visit(user, "jaguar_rocks");
    await visit(user, "place_valley");
    first.unmount();

    const db = await openMathlingsDB();
    expect(await getSetting(db, RECENT_AREAS_KEY)).toEqual(["place_valley", "jaguar_rocks"]); // capped, newest first
    expect((await loadSettings(db)).placementDone).toBe(true); // appSettings untouched beside it
    db.close();

    render(<App />); // a second launch: the last two places still lose their variety part
    expect(await screen.findByTestId("world-map")).toHaveAttribute("data-suggested", "number_meadow"); // first of the tied places not just played
  });

  it("Newton's offer waits for his hello with the child's name, then speaks", async () => {
    welcomeHook.hold = true; // "Welcome back, Mia!" is still being said
    await seedReturning([], "Mia");
    render(<App />);
    const map = await screen.findByTestId("world-map");
    expect(map).toHaveAttribute("data-suggested", "number_meadow");
    await waitFor(() => expect(screen.getByTestId("map-host")).toHaveAttribute("data-station", "number_meadow")); // he is at his pick
    await new Promise((r) => setTimeout(r, 100)); // time enough for an offer that did not wait
    expect(screen.getByTestId("map-voice").textContent).toBe(""); // but quiet while the hello plays
    act(() => welcomeHook.release()); // the hello ends
    await waitFor(() => expect(screen.getByTestId("map-voice")).toHaveTextContent("Want to visit Banana Grove?"));
  });
});
