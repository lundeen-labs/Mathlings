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
import { createSession, type Session, type SessionProgress } from "./session";
import LevelBanner from "./LevelBanner";
import { openMathlingsDB, getCollection, type MathlingsDB } from "../persistence/db";
import { exportSnapshot, importSnapshot } from "../persistence/transfer";
import { loadSettings, saveSettings, DEFAULT_SETTINGS, type Settings } from "../settings/settings";
import SettingsView from "../settings/SettingsView";
import WorldMapView from "../worldmap/WorldMapView";
import CollectionView from "../rewards/CollectionView";
import ParentalGate from "../parent/ParentalGate";
import ParentArea from "../parent/ParentArea";
import type { MasteryState } from "../mastery/select";
import type { Mathling } from "../rewards/index";
import { AUDIO_FEATURE_ENABLED } from "../core/constants";
import { auth, firestore } from "../src/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { progressDocSegments } from "./progressPath";

// Register the renderers this build ships with. Adding a manipulative = one line
// here + one renderer component (spec §7). gradeAnswer already covers all 7 types.
registerRenderer("ten_frame_build", TenFrame);
registerRenderer("number_line_jump", NumberLine);
registerRenderer("base_ten_compose", BaseTenBlocks);
registerRenderer("balance_equation", BalanceScale);
registerRenderer("compare_quantity", Counters);
registerRenderer("make_ten", MakeTen);
registerRenderer("fact_recall", FactRecall);

type View = "home" | "activity" | "collection" | "parent" | "settings";

/**
 * App shell — a dep-free view-state machine over one shared IndexedDB connection.
 *   home (world map) → activity (a region's items) → back to map
 *   home → collection (kid-facing, ungated)
 *   home → [parental gate] → parent hub → settings / export-restore
 * The session reuses the shared db, so it is never `close()`d here (that would
 * close the shared connection); the shell closes the db once on unmount.
 */
export default function App() {
  const osReducedMotion = useReducedMotion();
  const dbRef = useRef<IDBPDatabase<MathlingsDB> | null>(null);
  const sessionRef = useRef<Session | null>(null);

  const [ready, setReady] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [mastery, setMastery] = useState<MasteryState>({});
  const [owned, setOwned] = useState<ReadonlySet<string>>(new Set());
  const [view, setView] = useState<View>("home");
  const [gateOpen, setGateOpen] = useState(false);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [celebration, setCelebration] = useState<Mathling[]>([]);
  const [progress, setProgress] = useState<SessionProgress | null>(null);
  /** The level just reached (drives the level-up banner), or null. */
  const [levelUp, setLevelUp] = useState<number | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUid(user ? user.uid : null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (ready && uid) {
      setDoc(doc(firestore, ...progressDocSegments(uid)), {
        mastery,
        owned: Array.from(owned),
        settings
      }, { merge: true }).catch(console.error);
    }
  }, [mastery, owned, settings, ready, uid]);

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
      if (!live) {
        database.close();
        return;
      }
      dbRef.current = database;
      setSettings(loadedSettings);
      setMastery(m);
      setOwned(new Set(collected.map((c) => c.id)));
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
    setProgress(s.progress());
    setLevelUp(null);
    setCelebration([]);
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
    setProgress(null);
    setLevelUp(null);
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
      const before = s.progress().level;
      const earned = await s.submit({ correct: firstTry });
      const after = s.progress();
      setCelebration(earned); // empty array clears any prior banner
      setLevelUp(after.level > before ? after.level : null);
      setProgress(after);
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
        <section data-testid="parent-hub">
          <h1 className="text-xl">Grown-ups</h1>
          <button type="button" data-testid="parent-open-settings" onClick={() => setView("settings")}>
            Settings
          </button>
          <ParentArea onExport={handleExport} onRestoreFile={handleRestoreFile} onBack={goHome} />
        </section>
      </main>
    );
  }

  if (view === "activity") {
    if (!activity) {
      return (
        <main className="p-8 text-base">
          <p role="status">
            <span aria-hidden="true">🔒 </span>This place is still locked. Keep playing the open
            places and it will open up!
          </p>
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
        {progress && <LevelBanner progress={progress} levelUp={levelUp} />}
        {celebration.length > 0 && (
          <p role="status" data-testid="celebration" style={{ color: "var(--color-correct)" }}>
            <span aria-hidden="true">✨ </span>You earned {celebration.map((m) => m.name).join(", ")}!
          </p>
        )}
        <ActivityPlayer
          key={activity.id}
          activity={activity}
          reducedMotion={reducedMotion}
          audioEnabled={AUDIO_FEATURE_ENABLED && settings.audio}
          calmMode={settings.calmMode}
          skillMastery={activity.skills.length ? mastery[activity.skills[0]]?.pKnown : undefined}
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
        onOpenSettings={() => setGateOpen(true)}
        bypassLocks={settings.bypassLocks}
      />
    </main>
  );
}
