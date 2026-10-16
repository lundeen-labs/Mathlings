import { useCallback, useEffect, useLayoutEffect, useState, useRef } from "react";
import { REGIONS } from "../rewards/catalog";
import type { SkillId } from "../core/types";
import { isMastered, type BktState } from "../mastery/bkt";
import type { MasteryState } from "../mastery/select";
import { CONTENT } from "../content/index";
import { isUnlocked, prerequisitesOf } from "../mastery/dag";
import { masteredSet } from "../mastery/select";
export interface WorldMapViewProps {
  mastery: MasteryState;
  onStartRegion: (regionId: string) => void;
  onOpenCollection: () => void;
  onOpenSettings: () => void;
  /** Open free play (the no-fail sandbox). The button only shows when this is given. */
  onOpenSandbox?: () => void;
  /** Grown-up override: every region playable regardless of prerequisites. */
  bypassLocks?: boolean;
}

/**
 * Is a region playable? Mirrors the item selector exactly: an item is offered only
 * when ALL its skills are unlocked, so a region is open when at least one of its
 * skills is unlocked (or the grown-up bypass is on). A locked region used to look
 * tappable and open a dead-end "nothing to practice" page.
 */
export function regionUnlocked(skills: SkillId[], mastery: MasteryState, bypassLocks = false): boolean {
  if (bypassLocks) return true;
  const mastered = masteredSet(mastery);
  return skills.some((s) => isUnlocked(s, mastered));
}

/** The region a locked region is waiting on (the home of its first unmet prerequisite). */
export function blockingRegion(skills: SkillId[], mastery: MasteryState): string | null {
  const mastered = masteredSet(mastery);
  for (const s of skills) {
    for (const pre of prerequisitesOf(s)) {
      if (mastered.has(pre)) continue;
      const home = REGIONS.find((r) => r.skills.includes(pre));
      if (home) return home.name;
    }
  }
  return null;
}

/** Count region skills the learner has mastered. */
function regionProgress(mastery: MasteryState, skills: SkillId[]): number {
  return skills.reduce((count, skill) => {
    const state: BktState | undefined = mastery[skill];
    return state && isMastered(state) ? count + 1 : count;
  }, 0);
}

/** Region emoji — decorative (aria-hidden); name + progress carry meaning. */
const REGION_ICONS: Record<string, string> = {
  number_meadow: "🌼",
  fact_forest: "🌲",
  place_valley: "🏔️",
  balance_bay: "⚖️",
};

/** Coordinate positions (percentages) for widescreen desktop layout. */
const DESKTOP_COORDS: Record<string, { x: number; y: number; floatClass: string }> = {
  number_meadow: { x: 15, y: 65, floatClass: "animate-island-1" },
  fact_forest: { x: 38, y: 28, floatClass: "animate-island-2" },
  place_valley: { x: 62, y: 25, floatClass: "animate-island-3" },
  balance_bay: { x: 85, y: 60, floatClass: "animate-island-4" },
};

/** Coordinate positions (percentages) for vertical mobile phone layout. */
const MOBILE_COORDS: Record<string, { x: number; y: number; floatClass: string }> = {
  number_meadow: { x: 50, y: 80, floatClass: "animate-island-1" },
  fact_forest: { x: 25, y: 55, floatClass: "animate-island-2" },
  place_valley: { x: 75, y: 30, floatClass: "animate-island-3" },
  balance_bay: { x: 50, y: 10, floatClass: "animate-island-4" },
};

/** Themes per biome. */
const REGION_THEMES: Record<
  string,
  {
    bg: string;
    border: string;
    glow: string;
    accent: string;
    label: string;
    starsFilled: string;
  }
> = {
  number_meadow: {
    bg: "linear-gradient(135deg, #fef9c3 0%, #fde68a 40%, #fbbf24 100%)",
    border: "#d97706",
    glow: "rgba(251, 191, 36, 0.3)",
    accent: "#78350f",
    label: "Count & Compare",
    starsFilled: "#d97706",
  },
  fact_forest: {
    bg: "linear-gradient(135deg, #dcfce7 0%, #86efac 40%, #22c55e 100%)",
    border: "#15803d",
    glow: "rgba(34, 197, 94, 0.3)",
    accent: "#14532d",
    label: "Addition Facts",
    starsFilled: "#15803d",
  },
  place_valley: {
    bg: "linear-gradient(135deg, #f3e8ff 0%, #d8b4fe 40%, #a855f7 100%)",
    border: "#7e22ce",
    glow: "rgba(168, 85, 247, 0.3)",
    accent: "#4c1d95",
    label: "Tens & Ones",
    starsFilled: "#7e22ce",
  },
  balance_bay: {
    bg: "linear-gradient(135deg, #e0f2fe 0%, #7dd3fc 40%, #0ea5e9 100%)",
    border: "#0369a1",
    glow: "rgba(14, 165, 233, 0.3)",
    accent: "#0c4a6e",
    label: "Equations & Equal",
    starsFilled: "#0369a1",
  },
};

const DEFAULT_THEME = REGION_THEMES.number_meadow;

function Stars({ filled, total, color }: { filled: number; total: number; color: string }) {
  return (
    <div className="flex gap-1 items-center" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <svg key={i} aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 1l2.47 5.01L18 6.87l-4 3.9.94 5.5L10 13.4l-4.94 2.87.94-5.5-4-3.9 5.53-.86L10 1z"
            fill={i < filled ? color : "#d1d5db"}
            stroke={i < filled ? color : "#9ca3af"}
            strokeWidth="1"
          />
        </svg>
      ))}
    </div>
  );
}

function ProgressBar({ mastered, total, color }: { mastered: number; total: number; color: string }) {
  const pct = total === 0 ? 0 : Math.round((mastered / total) * 100);
  const complete = mastered >= total && total > 0;
  return (
    <div
      role="progressbar"
      aria-valuenow={mastered}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={`${mastered} of ${total} mastered`}
      className="relative w-full h-3 rounded-full overflow-hidden"
      style={{ background: "rgba(255,255,255,0.4)" }}
    >
      <div
        aria-hidden="true"
        className="h-full rounded-full transition-all duration-700 ease-out"
        style={{ width: `${pct}%`, background: color }}
      />
      {complete && (
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-white"
        >
          ✓
        </span>
      )}
    </div>
  );
}

/** Vector Mascot Pip component. */
/**
 * Pip stands on the path just below the active region's card, so the card's title and
 * progress stay readable. `belowCenter` is the card's half height in px (cards are centred
 * on their coordinate), measured from the card itself because locked cards are taller.
 */
function Mascot({ x, y, belowCenter, isHopping }: { x: number; y: number; belowCenter: number; isHopping: boolean }) {
  return (
    <div
      className={`absolute pointer-events-none transition-all duration-500 ease-in-out ${
        isHopping ? "animate-mascot-hop" : "animate-mascot-idle"
      }`}
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: 72,
        height: 72,
        marginLeft: -36, // center horizontally on coordinate
        marginTop: belowCenter - 8, // feet on the path, head overlapping only the card's bottom border
        zIndex: 30,
        filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.18))",
      }}
    >
      <svg aria-hidden="true" width="72" height="72" viewBox="0 0 72 72" fill="none">
        {/* Soft shadow below mascot feet */}
        <ellipse cx="36" cy="65" rx="14" ry="4.5" fill="rgba(0,0,0,0.25)" />
        {/* Orange feet */}
        <circle cx="26" cy="61" r="5.5" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
        <circle cx="46" cy="61" r="5.5" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
        {/* Body (cute emerald bean) */}
        <rect x="18" y="16" width="36" height="45" rx="18" fill="#10b981" stroke="#047857" strokeWidth="3.5" />
        {/* Cheeks */}
        <circle cx="26" cy="42" r="3.5" fill="#fca5a5" />
        <circle cx="46" cy="42" r="3.5" fill="#fca5a5" />
        {/* White/Black eyes */}
        <circle cx="28" cy="34" r="5.5" fill="#ffffff" stroke="#1f2937" strokeWidth="2" />
        <circle cx="28" cy="34" r="2.2" fill="#1f2937" />
        <circle cx="29.5" cy="32.5" r="0.8" fill="#ffffff" />
        <circle cx="44" cy="34" r="5.5" fill="#ffffff" stroke="#1f2937" strokeWidth="2" />
        <circle cx="44" cy="34" r="2.2" fill="#1f2937" />
        <circle cx="45.5" cy="32.5" r="0.8" fill="#ffffff" />
        {/* Smile */}
        <path d="M 33,42 Q 36,45.5 39,42" stroke="#1f2937" strokeWidth="2.5" strokeLinecap="round" />
        {/* Crown/Star */}
        <path d="M 32,15 L 36,5 L 40,15 Z" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

export default function WorldMapView({
  mastery,
  onStartRegion,
  onOpenCollection,
  onOpenSettings,
  onOpenSandbox,
  bypassLocks = false,
}: WorldMapViewProps) {
  const [activeRegion, setActiveRegion] = useState("number_meadow");
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [isHopping, setIsHopping] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const hopTimerRef = useRef<NodeJS.Timeout | null>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [cardHalfHeight, setCardHalfHeight] = useState(120);

  // Detect window width dynamically for responsive path coordinates
  useEffect(() => {
    const mql = window.matchMedia("(max-width: 768px)");
    setIsMobile(mql.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener("change", handler);
    return () => {
      mql.removeEventListener("change", handler);
      if (hopTimerRef.current) clearTimeout(hopTimerRef.current);
    };
  }, []);

  const handleRegionHover = useCallback((regionId: string) => {
    setActiveRegion((prev) => {
      if (prev !== regionId) {
        setIsHopping(true);
        if (hopTimerRef.current) clearTimeout(hopTimerRef.current);
        hopTimerRef.current = setTimeout(() => {
          setIsHopping(false);
        }, 600);
      }
      return regionId;
    });
  }, []);

  // Use correct coordinates depending on aspect ratio / device class
  const activeCoords = isMobile ? MOBILE_COORDS : DESKTOP_COORDS;
  const mascotPos = activeCoords[activeRegion] || activeCoords.number_meadow;

  // offsetHeight ignores the float and scale transforms, so this is the card's laid-out size.
  useLayoutEffect(() => {
    const card = cardRefs.current[activeRegion];
    if (card) setCardHalfHeight(card.offsetHeight / 2);
  }, [activeRegion]);

  return (
    <div
      data-testid="world-map"
      className="min-h-[100dvh] w-full flex flex-col items-center justify-between select-none relative overflow-hidden px-4 py-6"
      style={{
        background: "linear-gradient(180deg, #fef3c7 0%, #fbf9f4 30%, #e0f2fe 75%, #bae6fd 100%)",
      }}
    >
      {/* Decorative sky clouds */}
      <div className="absolute top-[8%] left-[5%] text-5xl opacity-15 animate-float pointer-events-none" aria-hidden="true">☁️</div>
      <div className="absolute top-[15%] right-[8%] text-4xl opacity-10 animate-float pointer-events-none" style={{ animationDelay: "1.2s" }} aria-hidden="true">☁️</div>
      <div className="absolute top-[32%] left-[45%] text-3xl opacity-5 animate-float pointer-events-none" style={{ animationDelay: "2.4s" }} aria-hidden="true">☁️</div>

      {/* Decorative floating assets in empty widescreen spaces */}
      <div className="hidden lg:block absolute top-[12%] left-[8%] animate-float pointer-events-none z-0" style={{ animationDelay: "0.5s" }}>
        <svg aria-hidden="true" width="60" height="90" viewBox="0 0 60 90" fill="none">
          {/* Hot air balloon */}
          <path d="M 30,10 C 15,10 5,20 5,35 C 5,50 20,60 30,65 C 40,60 55,50 55,35 C 55,20 45,10 30,10 Z" fill="#ec4899" stroke="#be185d" strokeWidth="2.5" />
          <path d="M 20,65 L 24,78 M 40,65 L 36,78" stroke="#be185d" strokeWidth="2" />
          <rect x="23" y="78" width="14" height="8" rx="2" fill="#d97706" stroke="#b45309" strokeWidth="2" />
        </svg>
      </div>

      <div className="hidden lg:block absolute bottom-[22%] right-[6%] animate-island-3 pointer-events-none z-0">
        {/* Floating clouds palace / background island decoration to fill space */}
        <svg aria-hidden="true" width="120" height="80" viewBox="0 0 120 80" fill="none" className="opacity-40">
          <ellipse cx="60" cy="55" rx="45" ry="12" fill="#93c5fd" />
          <circle cx="45" cy="40" r="20" fill="#ffffff" />
          <circle cx="75" cy="40" r="22" fill="#ffffff" />
          <circle cx="60" cy="30" r="25" fill="#ffffff" />
          <circle cx="95" cy="48" r="16" fill="#ffffff" />
          <circle cx="25" cy="48" r="16" fill="#ffffff" />
          {/* A tiny castle silhouette */}
          <rect x="52" y="10" width="16" height="20" fill="#a7f3d0" />
          <polygon points="50,10 60,0 70,10" fill="#34d399" />
        </svg>
      </div>

      {/* Background rolling green hills at the bottom screen edge */}
      <div className="absolute bottom-0 left-0 right-0 w-full h-[15vh] pointer-events-none z-0 overflow-hidden opacity-30">
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 1440 200" preserveAspectRatio="none" className="w-full h-full">
          <path d="M0,120 Q360,180 720,120 T1440,120 L1440,200 L0,200 Z" fill="#10b981" />
          <path d="M0,150 Q480,90 960,150 T1440,150 L1440,200 L0,200 Z" fill="#059669" />
        </svg>
      </div>

      {/* Header */}
      <header className="relative z-10 text-center flex flex-col items-center gap-1.5 mt-2">
        <div className="flex items-center gap-2">
          <span className="text-3xl animate-wiggle" aria-hidden="true">✨</span>
          <h1
            className="text-4xl md:text-5xl font-black tracking-tight"
            style={{
              background: "linear-gradient(135deg, #78350f 0%, #b45309 35%, #d97706 70%, #f59e0b 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Mathlings World
          </h1>
          <span className="text-3xl animate-wiggle" style={{ animationDelay: "0.6s" }} aria-hidden="true">✨</span>
        </div>
        <p className="text-sm md:text-base font-extrabold text-amber-900/60 uppercase tracking-wider">
          Tap a place to play!
        </p>
      </header>

      {/* Main interactive map container - stretches wide on desktop, stacks narrow on mobile */}
      <div className="relative w-full max-w-5xl aspect-[4/3] md:aspect-[2.1/1] min-h-[460px] md:min-h-[380px] my-auto flex items-center justify-center">
        {/* Animated crawling pathway lines linking the regions */}
        {/* 1. Desktop version path line */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-0 hidden md:block"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {/* Shadow path */}
          <path
            d="M 15,65 Q 22,38 38,28 Q 50,22 62,25 Q 75,38 85,60"
            fill="none"
            stroke="rgba(0,0,0,0.06)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Color track */}
          <path
            d="M 15,65 Q 22,38 38,28 Q 50,22 62,25 Q 75,38 85,60"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="4.5"
            strokeLinecap="round"
            className="animate-crawl"
          />
        </svg>

        {/* 2. Mobile version path line */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-0 block md:hidden"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {/* Shadow path */}
          <path
            d="M 50,80 Q 20,67 25,55 Q 50,42 75,30 Q 80,18 50,10"
            fill="none"
            stroke="rgba(0,0,0,0.06)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Color track */}
          <path
            d="M 50,80 Q 20,67 25,55 Q 50,42 75,30 Q 80,18 50,10"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="4.5"
            strokeLinecap="round"
            className="animate-crawl"
          />
        </svg>

        {/* Mascot */}
        <Mascot x={mascotPos.x} y={mascotPos.y} belowCenter={cardHalfHeight} isHopping={isHopping} />

        {/* Region biome islands */}
        {REGIONS.map((region) => {
          const total = region.skills.length;
          const mastered = regionProgress(mastery, region.skills);
          const totalActivities = CONTENT.filter((c) => c.skills.some((s) => region.skills.includes(s))).length;
          const theme = REGION_THEMES[region.id] ?? DEFAULT_THEME;
          const coords = activeCoords[region.id];
          const complete = mastered >= total && total > 0;
          const isSelected = activeRegion === region.id;
          const open = regionUnlocked(region.skills, mastery, bypassLocks);
          const waitingOn = open ? null : blockingRegion(region.skills, mastery);

          return (
            <button
              key={region.id}
              ref={(el) => {
                cardRefs.current[region.id] = el;
              }}
              type="button"
              data-testid={`region-${region.id}`}
              aria-label={
                open
                  ? `${region.name}, ${mastered} of ${total} mastered`
                  : `${region.name}, locked${waitingOn ? `: finish ${waitingOn} first` : ""}`
              }
              aria-disabled={open ? undefined : true}
              data-locked={open ? undefined : "true"}
              onClick={() => {
                if (open) {
                  setLockedNotice(null);
                  onStartRegion(region.id);
                } else {
                  setLockedNotice(
                    `${region.name} opens when you finish ${waitingOn ?? "the meadow"}. Keep going!`,
                  );
                }
              }}
              onMouseEnter={() => handleRegionHover(region.id)}
              onTouchStart={() => handleRegionHover(region.id)}
              className={`absolute cursor-pointer text-left focus:outline-none z-10 transition-all duration-300 ${
                coords.floatClass
              } ${isSelected ? "scale-[1.06]" : "hover:scale-[1.03]"} ${open ? "" : "grayscale-[0.7] opacity-80"}`}
              style={{
                left: `${coords.x}%`,
                top: `${coords.y}%`,
                transform: "translate(-50%, -50%)",
                width: 172,
              }}
            >
              {/* Outer halo ring if selected */}
              {isSelected && (
                <div
                  className="absolute inset-[-8px] rounded-[32px] border-4 border-dashed animate-crawl pointer-events-none"
                  style={{ stroke: theme.border, borderColor: theme.border }}
                />
              )}

              {/* Glowing ring on complete */}
              {complete && (
                <div
                  className="absolute inset-0 rounded-3xl animate-pulse-ring pointer-events-none z-0"
                  aria-hidden="true"
                />
              )}

              {/* Main region bubble card */}
              <div
                className="relative flex flex-col gap-2 p-3.5 rounded-3xl z-10 border-[3.5px]"
                style={{
                  background: theme.bg,
                  borderColor: theme.border,
                  boxShadow: `0 8px 20px ${theme.glow}, 0 2px 5px rgba(0,0,0,0.06)`,
                }}
              >
                {/* Floating biome bubble */}
                <div
                  className="absolute -top-10 -right-2 w-16 h-16 rounded-2xl flex items-center justify-center text-4xl shadow-md border-[2.5px] rotate-[8deg]"
                  style={{
                    background: "var(--color-bg, #fbf9f4)",
                    borderColor: theme.border,
                  }}
                >
                  <span aria-hidden="true" className="group-hover:animate-wiggle">
                    {REGION_ICONS[region.id] ?? "⭐"}
                  </span>
                </div>

                {/* Content */}
                <div className="pr-10">
                  <span
                    className="text-lg font-black leading-tight block"
                    style={{ color: theme.accent }}
                  >
                    {region.name}
                  </span>
                  <span
                    className="text-[9px] font-black uppercase tracking-wider block opacity-75 truncate"
                    style={{ color: theme.accent }}
                  >
                    {theme.label}
                  </span>
                  <span
                    className="text-[10px] font-extrabold block opacity-90 mt-0.5"
                    style={{ color: theme.accent }}
                  >
                    🎮 {totalActivities} challenges
                  </span>
                  {!open && (
                    <span
                      data-testid={`lock-badge-${region.id}`}
                      className="mt-1 flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-xs font-black"
                      style={{ color: theme.accent }}
                    >
                      <span aria-hidden="true">🔒</span>
                      {waitingOn ? `After ${waitingOn}` : "Locked"}
                    </span>
                  )}
                </div>

                {/* Progress bar + Stars */}
                <div className="flex flex-col gap-1.5 mt-1">
                  <ProgressBar mastered={mastered} total={total} color={theme.border} />
                  <div className="flex items-center justify-between">
                    <Stars filled={mastered} total={total} color={theme.starsFilled} />
                    <span
                      className="text-[10px] font-black px-1.5 py-0.5 rounded-full"
                      style={{
                        background: "rgba(255,255,255,0.75)",
                        color: theme.accent,
                      }}
                    >
                      {mastered} / {total}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {lockedNotice && (
        <output
          data-testid="locked-notice"
          className="relative z-20 m-0 mt-2 flex items-center gap-2 rounded-2xl border-3 border-amber-400 bg-amber-50 px-5 py-3 text-lg font-black text-amber-950"
        >
          <span aria-hidden="true">🔒</span>
          {lockedNotice}
        </output>
      )}

      {/* Bottom Nav */}
      <nav
        aria-label="More"
        className="relative z-20 flex flex-wrap gap-4 justify-center mt-3 mb-2"
      >
        {onOpenSandbox && (
          <button
            type="button"
            data-testid="open-sandbox"
            onClick={onOpenSandbox}
            className="group flex min-h-12 items-center gap-2 px-6 py-3 rounded-2xl font-black text-md cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: "#ffffff",
              border: "3px solid #0072B2",
              boxShadow: "0 4px 12px rgba(0, 114, 178, 0.2)",
              color: "#00456b",
            }}
          >
            <span aria-hidden="true" className="text-xl group-hover:animate-wiggle">🧸</span>
            Free play
          </button>
        )}
        <button
          type="button"
          data-testid="open-collection"
          aria-label="Collection"
          onClick={onOpenCollection}
          className="group flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-md cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95"
          style={{
            background: "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 50%, #f9a8d4 100%)",
            border: "3px solid #db2777",
            boxShadow: "0 4px 12px rgba(219, 39, 119, 0.2), inset 0 1px 0 rgba(255,255,255,0.5)",
            color: "#831843",
          }}
        >
          <span aria-hidden="true" className="text-xl group-hover:animate-wiggle">🎒</span>
          Collection
        </button>
        <button
          type="button"
          data-testid="open-settings"
          aria-label="Grown-ups"
          onClick={onOpenSettings}
          className="group flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-md cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95"
          style={{
            background: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #cbd5e1 100%)",
            border: "3px solid #475569",
            boxShadow: "0 4px 12px rgba(71, 85, 105, 0.15), inset 0 1px 0 rgba(255,255,255,0.5)",
            color: "#1e293b",
          }}
        >
          <span aria-hidden="true" className="text-xl group-hover:animate-wiggle">🛠️</span>
          Grown-ups
        </button>
      </nav>
    </div>
  );
}
