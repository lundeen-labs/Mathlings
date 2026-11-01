/**
 * The home screen: the jungle journey map (Tyler's spec, "Learning Journey Maps"). A dirt trail
 * winds through the four stations, each guided by its jungle animal: Banana Grove (Beaker the
 * Monkey), Lily Pond (Rhythm the Frog), Tower Cliffs (Atlas the Gorilla) and Seesaw River (Pixel
 * the Chameleon). Newton the Elephant hosts: he hops along the trail to whichever station the child
 * points at, taps or tabs to, and greets them there. Newton's carved bark numbers mark the start of
 * the trail and Beaker's vine lab hangs over the grove.
 *
 * Each station is one button: the guide, the name, what is practised there, a progress bar that
 * fills with sparkles, the whole-number count mastered, and, when it is not open yet, a padlock with
 * the words saying what to finish first (never colour alone).
 */

import { type CSSProperties, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { SkillId } from "../core/types";
import { ANIMALS, Character, type CharacterState } from "../game/characters";
import { ClockContext } from "../game/characters/clock";
import { usePoseOnly } from "../game/characters/motionGate";
import { HeartIcon, jungleButton, LockIcon, StarIcon } from "../game/environment/ui";
import { PALETTE } from "../game/palette";
import { type BktState, isMastered } from "../mastery/bkt";
import { isUnlocked, prerequisitesOf } from "../mastery/dag";
import { type MasteryState, masteredSet } from "../mastery/select";
import { REGIONS, type Region } from "../rewards/catalog";
import { buildTrail, type JourneyLayout, LANDSCAPE, lengthAtControl, mapPlacement, PORTRAIT, pointAt, type Trail, walkFrame } from "./journey";
import { MapBackdrop } from "./JourneyScene";

export interface WorldMapViewProps {
  mastery: MasteryState;
  onStartRegion: (regionId: string) => void;
  onOpenCollection: () => void;
  /** Open the field journal (story/JournalView.tsx). */
  onOpenJournal?: () => void;
  onOpenSettings: () => void;
  /** Open free play (the no-fail sandbox). The button only shows when this is given. */
  onOpenSandbox?: () => void;
  /** Grown-up override: every region playable regardless of prerequisites. */
  bypassLocks?: boolean;
  reducedMotion?: boolean;
  calmMode?: boolean;
  /** The station the child just came back from: keyboard focus returns to it instead of the page top. */
  returnTo?: string | null;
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

/** What each station looks like and what is practised there, in words a child can hear read out. */
export const STATION_LOOK: Record<string, { colour: string; practise: string }> = {
  number_meadow: { colour: PALETTE.golden, practise: "Count and compare" },
  fact_forest: { colour: PALETTE.aqua, practise: "Make ten and add" },
  place_valley: { colour: PALETTE.purple, practise: "Tens and ones" },
  balance_bay: { colour: PALETTE.sky, practise: "Make both sides equal" },
};

/**
 * Where Newton starts: the first open station that is not finished yet (so he is already standing
 * where the child will most likely play), or the first station.
 */
export function startStation(mastery: MasteryState, bypassLocks = false): string {
  const next = REGIONS.find(
    (r) => regionUnlocked(r.skills, mastery, bypassLocks) && regionProgress(mastery, r.skills) < r.skills.length,
  );
  return (next ?? REGIONS[0]).id;
}

const PORTRAIT_QUERY = "(max-width: 700px) and (orientation: portrait)";
/** A phone held sideways: 360-430 CSS px tall, too short for the two-row grown-up navigation. */
const SHORT_SCREEN_QUERY = "(max-height: 500px)";

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

function useLayout(): JourneyLayout {
  return useMediaQuery(PORTRAIT_QUERY) ? PORTRAIT : LANDSCAPE;
}

const pctX = (layout: JourneyLayout, x: number) => `${(x / layout.width) * 100}%`;
const pctY = (layout: JourneyLayout, y: number) => `${(y / layout.height) * 100}%`;

/**
 * Newton walking the trail. Each animation step writes his place and hop straight onto the element
 * (one shared clock, no re-render per frame); he greets the child when he arrives. With reduced
 * motion or calm mode he is simply at the station he was sent to, greeting in a still pose.
 */
function TrailHost({
  layout,
  trail,
  target,
  station,
  size,
  still,
  calm,
  reducedMotion,
}: {
  layout: JourneyLayout;
  trail: Trail;
  target: number;
  station: string;
  size: number;
  still: boolean;
  calm: boolean;
  reducedMotion: boolean;
}) {
  const clock = useContext(ClockContext);
  const el = useRef<HTMLDivElement | null>(null);
  const body = useRef<HTMLDivElement | null>(null);
  const at = useRef(target);
  const [walking, setWalking] = useState(false);
  const [greet, setGreet] = useState<{ state: CharacterState; pulse: number }>({ state: "welcome", pulse: 0 });

  const place = useCallback(
    (s: number, lift: number, squash: number, facing: number) => {
      const p = pointAt(trail, s);
      const node = el.current;
      if (node) {
        node.style.left = pctX(layout, p.x);
        node.style.top = pctY(layout, p.y - lift);
      }
      if (body.current) {
        const sx = (1 + squash) * (facing < 0 ? -1 : 1);
        body.current.style.transform = `scale(${sx.toFixed(3)}, ${(1 - squash).toFixed(3)})`;
      }
    },
    [layout, trail],
  );

  // A new trail (the phone turned) seats Newton straight on his station; a new target makes him
  // walk instead (the effect below), so the target is read here but deliberately not a dependency.
  // The first time the map opens he walks in from the bottom of the trail to his station, so the
  // child sees him follow the path; with reduced motion or calm mode he is simply there.
  const entered = useRef(false);
  useLayoutEffect(() => {
    at.current = entered.current || still ? target : 0;
    entered.current = true;
    place(at.current, 0, 0, 1);
  }, [place]);

  useEffect(() => {
    const from = at.current;
    if (from === target) return;
    if (still) {
      at.current = target;
      place(target, 0, 0, target >= from ? 1 : -1);
      setGreet((g) => ({ state: "welcome", pulse: g.pulse + 1 }));
      return;
    }
    const started = clock.now();
    setWalking(true);
    setGreet((g) => ({ state: "idle", pulse: g.pulse }));
    const unsubscribe = clock.subscribe((now) => {
      const f = walkFrame(trail, from, target, now - started);
      at.current = f.s;
      place(f.s, f.lift, f.squash, f.facing);
      if (f.done) {
        unsubscribe();
        setWalking(false);
        setGreet((g) => ({ state: "welcome", pulse: g.pulse + 1 }));
      }
    });
    return () => {
      unsubscribe();
      setWalking(false);
    };
  }, [target, still, clock, trail, place]);

  return (
    <div
      ref={el}
      data-testid="map-host"
      data-station={station}
      data-walking={walking ? "true" : "false"}
      aria-hidden="true"
      className="pointer-events-none absolute z-20"
      style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size * 0.95 }}
    >
      <span className="absolute block" style={GROUND_SHADOW} />
      <div ref={body} style={{ transformOrigin: "50% 95%" }}>
        <Character animal="newton" state={greet.state} pulse={greet.pulse} size={size} calm={calm} reducedMotion={reducedMotion} />
      </div>
    </div>
  );
}

/** The soft shadow a guide casts on its painted stage, so it stands in the world instead of floating. */
const GROUND_SHADOW: CSSProperties = {
  left: "16%",
  right: "16%",
  bottom: -3,
  height: "14%",
  borderRadius: "50%",
  background: "radial-gradient(closest-side, rgba(20, 40, 20, 0.5), rgba(20, 40, 20, 0))",
};

interface StationProps {
  region: Region;
  index: number;
  layout: JourneyLayout;
  /** The guide's height on screen, in CSS px (a share of the map's drawn width). */
  guideSize: number;
  mastered: number;
  open: boolean;
  waitingOn: string | null;
  focused: boolean;
  /** Reduced motion or calm mode: the focused place changes size at once instead of growing. */
  still: boolean;
  calm: boolean;
  reducedMotion: boolean;
  onChoose: () => void;
  onFocusStation: () => void;
}

/**
 * One place on the map, like a storybook adventure map: the region's guide stands on the stage
 * painted for it (Rhythm on the giant lily pad, Beaker on the grove's platform), with a small
 * banner over its head naming the place and how far the child has come. The whole place is the
 * button. A locked place keeps its guide, faded, with a padlock on the banner.
 */
function Station({ region, index, layout, guideSize, mastered, open, waitingOn, focused, still, calm, reducedMotion, onChoose, onFocusStation }: StationProps) {
  const total = region.skills.length;
  const complete = mastered >= total && total > 0;
  const look = STATION_LOOK[region.id] ?? STATION_LOOK.number_meadow;
  const stage = layout.stages[region.id];
  const guide = ANIMALS[region.guide];
  // The guide waves each time the child comes to the place.
  const [pulse, setPulse] = useState(0);
  const wasFocused = useRef(focused);
  useEffect(() => {
    if (focused && !wasFocused.current) setPulse((p) => p + 1);
    wasFocused.current = focused;
  }, [focused]);
  const guideState: CharacterState = focused && pulse > 0 ? "welcome" : "idle";
  const edge = stage.x > layout.width * 0.8 ? "right" : stage.x < layout.width * 0.2 ? "left" : "middle";

  const style = {
    left: pctX(layout, stage.x),
    top: pctY(layout, stage.y),
    transform: `translate(-50%, -100%)${focused ? " scale(1.06)" : ""}`,
    transformOrigin: "50% 100%",
    transition: still ? "none" : "transform 260ms cubic-bezier(.34,1.56,.64,1)",
    "--i": index,
  } as CSSProperties;

  return (
    <button
      type="button"
      data-testid={`region-${region.id}`}
      data-focused={focused ? "true" : "false"}
      data-wiggle=""
      aria-label={
        open
          ? `${region.name}, ${mastered} of ${total} mastered`
          : `${region.name}, locked${waitingOn ? `: practise more in ${waitingOn} first` : ""}`
      }
      aria-describedby={`practise-${region.id}`}
      aria-disabled={open ? undefined : true}
      data-locked={open ? undefined : "true"}
      onClick={onChoose}
      onMouseEnter={onFocusStation}
      onTouchStart={onFocusStation}
      onFocus={onFocusStation}
      className={`jg-station jg-card-in absolute flex cursor-pointer flex-col items-center border-0 bg-transparent p-0 ${focused ? "z-30" : "z-10"}`}
      style={style}
    >
      {/* the banner over the guide's head, kept inside the map when the place is near its edge */}
      <span
        className={`absolute bottom-full mb-1 flex flex-col ${edge === "right" ? "items-end" : edge === "left" ? "items-start" : "items-center"}`}
        style={edge === "right" ? { right: -6 } : edge === "left" ? { left: -6 } : { left: "50%", transform: "translateX(-50%)" }}
      >
        <span
          className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full border-[3px] border-jg-ink px-3 py-0.5 text-[0.95rem] font-black text-jg-ink ${focused && open ? "jg-pulse" : ""}`}
          style={{ background: open ? look.colour : PALETTE.lavender, boxShadow: "0 4px 0 rgba(43,35,64,0.3)" }}
        >
          {open ? complete ? <StarIcon size={16} /> : <HeartIcon filled={mastered > 0} size={16} /> : <LockIcon size={16} />}
          {region.name}
          <span
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={mastered}
            aria-label={`${mastered} of ${total} mastered`}
            className="rounded-full border-2 border-jg-ink bg-white px-1.5 text-[0.8rem] leading-5"
          >
            {mastered} / {total}
          </span>
        </span>
        {!open && (
          // A locked place says, in words beside the padlock, what opens it.
          <span
            data-testid={`lock-badge-${region.id}`}
            className="relative mt-1 flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-jg-ink bg-white px-2 text-[0.8rem] font-black text-jg-ink"
          >
            <LockIcon size={14} />
            {waitingOn ? `After ${waitingOn}` : "Locked"}
          </span>
        )}
      </span>
      <span id={`practise-${region.id}`} className="sr-only">
        {look.practise} with {guide.name}
      </span>
      {/* the guide on its stage */}
      <span aria-hidden="true" className="relative block" style={{ width: guideSize, height: guideSize }}>
        <span className="absolute block" style={GROUND_SHADOW} />
        <span className="relative block" style={{ opacity: open ? 1 : 0.75, filter: open ? undefined : "saturate(0.45)" }}>
          <Character animal={region.guide} state={guideState} pulse={pulse} size={guideSize} calm={calm} reducedMotion={reducedMotion} />
        </span>
      </span>
    </button>
  );
}

export default function WorldMapView({
  mastery,
  onStartRegion,
  onOpenCollection,
  onOpenJournal,
  onOpenSettings,
  onOpenSandbox,
  bypassLocks = false,
  reducedMotion = false,
  calmMode = false,
  returnTo = null,
}: WorldMapViewProps) {
  // Back from a region: focus its station again, so a keyboard player keeps their place.
  useEffect(() => {
    if (returnTo) document.querySelector<HTMLElement>(`[data-testid="region-${returnTo}"]`)?.focus({ preventScroll: true });
  }, [returnTo]);
  const layout = useLayout();
  const trail = useMemo(() => buildTrail(layout.controls), [layout]);
  const still = usePoseOnly(reducedMotion, calmMode);
  const [active, setActive] = useState(() => startStation(mastery, bypassLocks));
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const stopIndex = layout.stops[active] ?? 1;
  // The painting fills the screen (`mapPlacement`); the stations are laid over the same rectangle, and
  // guides are drawn at a share of the painting's width, so they stand on their stages on every screen.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState({ w: 1280, h: 800 });
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setView({ w: el.clientWidth || 1280, h: el.clientHeight || 800 });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const rect = useMemo(() => mapPlacement(layout, view.w, view.h), [layout, view.w, view.h]);
  const guideSize = Math.max(56, Math.round(rect.width * layout.guideShare));
  const target = lengthAtControl(trail, stopIndex);
  // On a phone (upright, or sideways and short) the buttons stand in one row, each friend above its
  // word, so the map keeps the screen's height and no button covers a place on the map.
  const shortScreen = useMediaQuery(SHORT_SCREEN_QUERY);
  const compact = layout.name === "portrait" || shortScreen;
  const navIcon = compact ? 40 : 50;
  const navButton = compact
    ? `${jungleButton.secondary} min-w-0 flex-1 flex-col gap-0 px-1 py-1 text-sm leading-tight`
    : `${jungleButton.secondary} pl-2`;

  return (
    <div
      ref={rootRef}
      data-testid="world-map"
      data-still={still ? "true" : "false"}
      className="relative h-[100dvh] w-full select-none overflow-hidden"
    >
      <MapBackdrop layout={layout} rect={rect} calm={calmMode} reducedMotion={reducedMotion} />

      <header className="jg-plaque absolute top-3 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center whitespace-nowrap px-6 py-1.5 text-center">
        <h1 className="m-0 text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">Mathlings Jungle</h1>
        <p className="m-0 text-base font-bold md:text-lg">Tap a place to play!</p>
      </header>

      <div
        data-testid="journey"
        data-layout={layout.name}
        className="absolute z-10"
        style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
      >
        <TrailHost layout={layout} trail={trail} target={target} station={active} size={guideSize} still={still} calm={calmMode} reducedMotion={reducedMotion} />
        {REGIONS.map((region, index) => {
          const open = regionUnlocked(region.skills, mastery, bypassLocks);
          const waitingOn = open ? null : blockingRegion(region.skills, mastery);
          return (
            <Station
              key={region.id}
              region={region}
              index={index}
              layout={layout}
              guideSize={guideSize}
              mastered={regionProgress(mastery, region.skills)}
              open={open}
              waitingOn={waitingOn}
              focused={active === region.id}
              still={still}
              calm={calmMode}
              reducedMotion={reducedMotion}
              onFocusStation={() => setActive(region.id)}
              onChoose={() => {
                setActive(region.id);
                if (open) {
                  setLockedNotice(null);
                  onStartRegion(region.id);
                } else {
                  setLockedNotice(`${region.name} opens after a little more practice in ${waitingOn ?? "the grove"}. Keep going!`);
                }
              }}
            />
          );
        })}
        {lockedNotice && (
          // Laid over the clearing (or pinned to the bottom of a phone screen) so it never pushes the map
          // or the buttons below it out of view.
          <div
            className={`pointer-events-none z-40 flex justify-center px-3 ${layout.name === "portrait" ? "fixed inset-x-0 bottom-4" : "absolute inset-x-0"}`}
            style={layout.name === "portrait" ? undefined : { top: pctY(layout, layout.props.noticeY) }}
          >
            <output
              key={lockedNotice}
              data-testid="locked-notice"
              className="jg-pop jg-plaque pointer-events-auto m-0 flex max-w-xl items-center gap-2 px-5 py-3 text-lg font-black"
            >
              <LockIcon size={26} />
              {lockedNotice}
            </output>
          </div>
        )}
      </div>


      <nav aria-label="More" className={`absolute inset-x-3 bottom-3 z-20 flex justify-center ${compact ? "gap-2" : "flex-wrap gap-3"}`}>
        {onOpenSandbox && (
          <button type="button" data-testid="open-sandbox" data-wiggle="" onClick={onOpenSandbox} className={navButton}>
            <span aria-hidden="true" className="-my-2 block">
              <Character animal="palette" state="idle" size={navIcon} calm={calmMode} reducedMotion />
            </span>
            Free play
          </button>
        )}
        <button
          type="button"
          data-testid="open-collection"
          data-wiggle=""
          onClick={onOpenCollection}
          className={navButton}
          style={{ background: PALETTE.peach }}
        >
          <span aria-hidden="true" className="-my-2 block">
            <Character animal="journey" state="idle" size={navIcon} calm={calmMode} reducedMotion />
          </span>
          Jungle Friends
        </button>
        {onOpenJournal && (
          <button
            type="button"
            data-testid="open-journal"
            data-wiggle=""
            onClick={onOpenJournal}
            className={navButton}
            style={{ background: PALETTE.mint }}
          >
            <span aria-hidden="true" className="-my-2 block">
              <Character animal="echo" state="idle" size={navIcon} calm={calmMode} reducedMotion />
            </span>
            My Journal
          </button>
        )}
        <button
          type="button"
          data-testid="open-settings"
          data-wiggle=""
          aria-label="Grown-ups"
          onClick={onOpenSettings}
          className={navButton}
          style={{ background: PALETTE.lavender }}
        >
          <span aria-hidden="true" className="-my-2 block">
            <Character animal="sage" state="idle" size={navIcon} calm={calmMode} reducedMotion />
          </span>
          Grown-ups
        </button>
      </nav>
    </div>
  );
}
