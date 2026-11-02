import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deleteDB } from "idb";
import App from "./App";
import { openMathlingsDB, putMastery } from "../persistence/db";
import { exportSnapshot } from "../persistence/transfer";
import { loadSettings } from "../settings/settings";
import { SANDBOX_BOARDS } from "../sandbox/boards";

beforeEach(async () => {
  await deleteDB("mathlings");
});

afterEach(() => {
  vi.restoreAllMocks();
});

type User = ReturnType<typeof userEvent.setup>;

/** A fresh install opens on the warm-up; skip it to reach the map. */
async function skipWarmup(user: User) {
  await user.click(await screen.findByTestId("placement-skip"));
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
  it("first launch opens Newton's warm-up before the world map", async () => {
    render(<App />);
    expect(await screen.findByTestId("placement")).toBeInTheDocument();
    expect(screen.queryByTestId("world-map")).not.toBeInTheDocument();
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

  it("an existing learner (mastery rows, no placement flag) never sees the warm-up", async () => {
    const db = await openMathlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.5 });
    db.close();
    render(<App />);
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
    expect(screen.queryByTestId("placement")).not.toBeInTheDocument();
  });

  it("finishing the warm-up seeds the passed gates' prerequisites at 0.6 and writes nothing else", async () => {
    const user = userEvent.setup();
    render(<App />);
    await passTwoGatesThenMiss(user);
    await user.click(await screen.findByTestId("placement-finish"));
    await screen.findByTestId("world-map");

    const snap = await snapshot();
    expect(snap.mastery).toEqual([
      { skill: "fluency.make_ten", pKnown: 0.6 },
      { skill: "number_sense.cardinality", pKnown: 0.6 },
      { skill: "number_sense.count", pKnown: 0.6 },
    ]);
    expect(snap.attempts).toEqual([]);
    expect(snap.facts).toEqual([]);
    expect(snap.collection).toEqual([]);
    expect(snap.settings?.map((s) => s.key)).toEqual(["appSettings"]);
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
