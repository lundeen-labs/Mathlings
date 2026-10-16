import { useCallback, useEffect, useRef, useState } from "react";
import type { IDBPDatabase } from "idb";
import type { Activity } from "../core/types";
import { ActivityPlayer } from "../player/ActivityPlayer";
import type { Grade } from "../player/kernel";
import { registerRenderer } from "../player/registry";
import { useReducedMotion } from "../a11y/motion";
import TenFrame from "../manipulatives/TenFrame";
import NumberLine from "../manipulatives/NumberLine";
import BaseTenBlocks from "../manipulatives/BaseTenBlocks";
import BalanceScale from "../manipulatives/BalanceScale";
import Counters from "../manipulatives/Counters";
import MakeTen from "../manipulatives/MakeTen";
import FactRecall from "../manipulatives/FactRecall";
import { createSession, type Session } from "./session";
import { wouldMaster } from "./masteryPreview";
import { openMathlingsDB, getCollection, type MathlingsDB } from "../persistence/db";
import { exportSnapshot, importSnapshot } from "../persistence/transfer";
import { loadSettings, saveSettings, DEFAULT_SETTINGS, type Settings } from "../settings/settings";
import SettingsView from "../settings/SettingsView";
import WorldMapView from "../worldmap/WorldMapView";
import CollectionView from "../rewards/CollectionView";
import ParentalGate from "../parent/ParentalGate";
import ParentArea from "../parent/ParentArea";
import CoPlayCards from "../parent/CoPlayCards";
import PlacementView from "../placement/PlacementView";
import { needsPlacement, seedPlacement } from "../placement/placement";
import SandboxView from "../sandbox/SandboxView";
import type { MasteryState } from "../mastery/select";
import type { Mathling } from "../rewards/index";
import type { SkillId } from "../core/types";
import { AUDIO_FEATURE_ENABLED } from "../core/constants";

// Register the renderers this build ships with. Adding a manipulative = one line
// here + one renderer component (spec §7). gradeAnswer already covers all 7 types.
registerRenderer("ten_frame_build", TenFrame);
registerRenderer("number_line_jump", NumberLine);
registerRenderer("base_ten_compose", BaseTenBlocks);
registerRenderer("balance_equation", BalanceScale);
registerRenderer("compare_quantity", Counters);
registerRenderer("make_ten", MakeTen);
registerRenderer("fact_recall", FactRecall);

type View = "placement" | "home" | "activity" | "sandbox" | "collection" | "parent" | "settings";

/**
 * App shell — a dep-free view-state machine over one shared IndexedDB connection.
 *   [first launch only] placement (Pip's silent warm-up, or Skip) → home
 *   home (world map) → activity (a region's items) → back to map
 *   home → sandbox (free play: picker ↔ board; writes nothing) → back to map
 *   home → collection (kid-facing, ungated)
 *   home → [parental gate] → parent hub (play-together cards) → settings / export-restore
 * The session reuses the shared db, so it is never `close()`d here (that would
 * close the shared connection); the shell closes the db once on unmount.
 */
export default function App() {
  const osReducedMotion = useReducedMotion();
  const dbRef = useRef<IDBPDatabase<MathlingsDB> | null>(null);
  const sessionRef = useRef<Session | null>(null);

  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [mastery, setMastery] = useState<MasteryState>({});
  const [owned, setOwned] = useState<ReadonlySet<string>>(new Set());
  const [view, setView] = useState<View>("home");
  const [gateOpen, setGateOpen] = useState(false);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [celebration, setCelebration] = useState<Mathling[]>([]);
  // Items served in this session: the first one opens with the guide's demonstration.
  const [served, setServed] = useState(0);

  // Boot: open the DB once, load settings + mastery + collection for the home screen.
  useEffect(() => {
    let live = true;
    (async () => {
      const database = await openMathlingsDB();
      const loadedSettings = await loadSettings(database);
      const masteryRows = await database.getAll("mastery");
      const m: MasteryState = {};
      for (const row of masteryRows) m[row.skill] = { pKnown: row.pKnown };
      const collected = await getCollection(database);
      const attempts = await database.count("attempts");
      if (!live) {
        database.close();
        return;
      }
      dbRef.current = database;
      setSettings(loadedSettings);
      setMastery(m);
      setOwned(new Set(collected.map((c) => c.id)));
      if (
        needsPlacement({
          placementDone: loadedSettings.placementDone,
          masteryRows: masteryRows.length,
          attempts,
        })
      ) {
        setView("placement");
      }
      setReady(true);
    })();
    return () => {
      live = false;
      dbRef.current?.close();
      dbRef.current = null;
      sessionRef.current = null;
    };
  }, []);

  const reducedMotion = osReducedMotion || settings.reducedMotion;

  // Calm mode → data attribute consumed by the a11y CSS (html[data-calm="true"]).
  useEffect(() => {
    document.documentElement.setAttribute("data-calm", settings.calmMode ? "true" : "false");
  }, [settings.calmMode]);

  // Reduced motion (OS request OR the in-app toggle) → data attribute the a11y CSS
  // reads to stop ALL animation, including the world-map island float. Without this
  // the in-app toggle was ignored at the map level (only the OS media query fired).
  useEffect(() => {
    document.documentElement.setAttribute("data-reduce-motion", reducedMotion ? "true" : "false");
  }, [reducedMotion]);

  const startRegion = useCallback(async (regionId: string) => {
    const db = dbRef.current;
    if (!db) return;
    const s = await createSession(db, regionId, undefined, settings.bypassLocks);
    sessionRef.current = s;
    setActivity(s.current());
    setCelebration([]);
    setServed(0);
    setView("activity");
  }, [settings.bypassLocks]);

  const goHome = useCallback(() => {
    const s = sessionRef.current;
    if (s) {
      setMastery({ ...s.mastery() });
      setOwned(new Set(s.owned()));
    }
    sessionRef.current = null;
    setActivity(null);
    setCelebration([]);
    setView("home");
  }, []);

  const handleComplete = useCallback(async (_grade: Grade, firstTry: boolean) => {
    const s = sessionRef.current;
    if (!s) return;
    try {
      // The child always lands on the correct answer (retry-until-right, spec §8),
      // so the mastery signal is whether they got it on the first try. A miss-then-
      // correct is a slip → BKT sees correct:false and the skill stays in rotation.
      const earned = await s.submit({ correct: firstTry });
      setServed((n) => n + 1);
      setCelebration(earned); // empty array clears any prior banner
      setMastery({ ...s.mastery() });
      setOwned(new Set(s.owned()));
      setActivity(s.current());
    } catch (err) {
      console.error("Critical error in game session loop during handleComplete:", err);
      // Attempt to advance to avoid locking the UI
      try {
        setActivity(s.current());
      } catch (nestedErr) {
        console.error("Failed to recover session activity:", nestedErr);
      }
    }
  }, []);

  const persistSettings = useCallback((next: Settings) => {
    setSettings(next);
    const db = dbRef.current;
    if (db) void saveSettings(db, next);
  }, []);

  // The warm-up ran to its end: seed the passed gates' prerequisites (the only
  // mastery write it makes), mark placement done, go to the map. A failed seed is
  // logged and skipped, never a dead "Go to the map" button: the child always
  // reaches the map, and an unseeded learner just starts at the prior.
  const finishPlacement = useCallback(
    async (passedGates: SkillId[]) => {
      const db = dbRef.current;
      if (db) {
        try {
          const seeded = await seedPlacement(db, passedGates);
          setMastery((m) => ({ ...m, ...seeded }));
        } catch (err) {
          console.error("Placement seeding failed; continuing to the map unseeded:", err);
        }
      }
      persistSettings({ ...settings, placementDone: true });
      setView("home");
    },
    [persistSettings, settings],
  );

  // Skip: placement is done, nothing is seeded.
  const skipPlacement = useCallback(() => {
    persistSettings({ ...settings, placementDone: true });
    setView("home");
  }, [persistSettings, settings]);

  const handleExport = useCallback(async () => {
    const db = dbRef.current;
    if (!db) return;
    const snap = await exportSnapshot(db);
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mathlings-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleRestoreFile = useCallback(async (file: File) => {
    const db = dbRef.current;
    if (!db) return;
    await importSnapshot(db, JSON.parse(await file.text()));
    // Re-read everything the restore replaced.
    const masteryRows = await db.getAll("mastery");
    const m: MasteryState = {};
    for (const row of masteryRows) m[row.skill] = { pKnown: row.pKnown };
    setMastery(m);
    const collected = await getCollection(db);
    setOwned(new Set(collected.map((c) => c.id)));
    setSettings(await loadSettings(db));
  }, []);

  if (!ready) {
    return <main className="p-8 text-base">Loading…</main>;
  }

  // The parental gate overlays any grown-up destination (settings + backup).
  if (gateOpen) {
    return (
      <main className="p-8">
        <ParentalGate
          onPass={() => {
            setGateOpen(false);
            setView("parent");
          }}
          onCancel={() => {
            setGateOpen(false);
            setView("home");
          }}
        />
      </main>
    );
  }

  if (view === "placement") {
    return (
      <main className="p-8">
        <PlacementView
          reducedMotion={reducedMotion}
          calmMode={settings.calmMode}
          onFinish={finishPlacement}
          onSkip={skipPlacement}
        />
      </main>
    );
  }

  if (view === "sandbox") {
    // Free play gets no db and no session: nothing it does can be saved.
    return (
      <main className="p-8">
        <SandboxView reducedMotion={reducedMotion} calmMode={settings.calmMode} onExit={goHome} />
      </main>
    );
  }

  if (view === "collection") {
    return (
      <main className="p-8">
        <CollectionView owned={owned} onBack={goHome} />
      </main>
    );
  }

  if (view === "settings") {
    return (
      <main className="p-8">
        <SettingsView
          settings={settings}
          onChange={persistSettings}
          onBack={() => setView("parent")}
          soundAvailable={AUDIO_FEATURE_ENABLED}
        />
      </main>
    );
  }

  if (view === "parent") {
    return (
      <main className="p-8">
        <section data-testid="parent-hub" className="flex flex-col items-center gap-6">
          <h1 className="m-0 text-3xl font-black">Grown-ups</h1>
          <button
            type="button"
            data-testid="parent-open-settings"
            onClick={() => setView("settings")}
            className="min-h-14 min-w-44 cursor-pointer rounded-2xl border-3 border-[#1f2937] bg-white px-6 text-xl font-black text-[#1f2937]"
          >
            Settings
          </button>
          <CoPlayCards />
          <ParentArea onExport={handleExport} onRestoreFile={handleRestoreFile} onBack={goHome} />
        </section>
      </main>
    );
  }

  if (view === "activity") {
    if (!activity) {
      return (
        <main className="p-8 text-base">
          <output className="block">
            <span aria-hidden="true">🎉 </span>Nothing to practice here right now — come back
            later and there’ll be more to review!
          </output>
          <button type="button" onClick={goHome}>
            Back to the map
          </button>
        </main>
      );
    }
    return (
      <main className="p-8">
        <button type="button" data-testid="activity-back" onClick={goHome}>
          <span aria-hidden="true">← </span>Map
        </button>
        {celebration.length > 0 && (
          <output data-testid="celebration" style={{ display: "block", color: "var(--color-correct)" }}>
            <span aria-hidden="true">✨ </span>You earned {celebration.map((m) => m.name).join(", ")}!
          </output>
        )}
        <ActivityPlayer
          key={activity.id}
          activity={activity}
          reducedMotion={reducedMotion}
          audioEnabled={AUDIO_FEATURE_ENABLED && settings.audio}
          calmMode={settings.calmMode}
          skillMastery={activity.skills.length ? mastery[activity.skills[0]]?.pKnown : undefined}
          firstOfSession={served === 0}
          masteredBy={(firstTry) => wouldMaster(activity, sessionRef.current?.mastery() ?? mastery, firstTry)}
          onComplete={handleComplete}
        />
      </main>
    );
  }

  // view === "home"
  return (
    <main className="p-8">
      <WorldMapView
        mastery={mastery}
        onStartRegion={startRegion}
        onOpenCollection={() => setView("collection")}
        onOpenSandbox={() => setView("sandbox")}
        onOpenSettings={() => setGateOpen(true)}
        bypassLocks={settings.bypassLocks}
      />
    </main>
  );
}
