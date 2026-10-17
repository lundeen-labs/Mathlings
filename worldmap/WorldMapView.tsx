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
import { JungleBackdrop } from "../game/environment";
import { HeartIcon, jungleButton, LockIcon, SparkleBar, StarIcon } from "../game/environment/ui";
import { PALETTE } from "../game/palette";
import { type BktState, isMastered } from "../mastery/bkt";
import { isUnlocked, prerequisitesOf } from "../mastery/dag";
import { type MasteryState, masteredSet } from "../mastery/select";
import { REGIONS, type Region } from "../rewards/catalog";
import { buildTrail, type JourneyLayout, LANDSCAPE, lengthAtControl, PORTRAIT, pointAt, type Trail, walkFrame } from "./journey";
import { JourneyScene } from "./JourneyScene";

export interface WorldMapViewProps {
  mastery: MasteryState;
  onStartRegion: (regionId: string) => void;
  onOpenCollection: () => void;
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

function useLayout(): JourneyLayout {
  const [portrait, setPortrait] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(PORTRAIT_QUERY).matches : false,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(PORTRAIT_QUERY);
    setPortrait(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setPortrait(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return portrait ? PORTRAIT : LANDSCAPE;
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
  still,
  calm,
  reducedMotion,
}: {
  layout: JourneyLayout;
  trail: Trail;
  target: number;
  station: string;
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
  useLayoutEffect(() => {
    at.current = target;
    place(target, 0, 0, 1);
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
      style={{ width: 84, height: 84, marginLeft: -42, marginTop: -80 }}
    >
      <div ref={body} style={{ transformOrigin: "50% 95%" }}>
        <Character animal="newton" state={greet.state} pulse={greet.pulse} size={84} calm={calm} reducedMotion={reducedMotion} />
      </div>
    </div>
  );
}

interface StationProps {
  region: Region;
  index: number;
  layout: JourneyLayout;
  mastered: number;
  open: boolean;
  waitingOn: string | null;
  focused: boolean;
  /** Reduced motion or calm mode: the focused sign changes size at once instead of growing. */
  still: boolean;
  calm: boolean;
  reducedMotion: boolean;
  onChoose: () => void;
  onFocusStation: () => void;
}

function Station({ region, index, layout, mastered, open, waitingOn, focused, still, calm, reducedMotion, onChoose, onFocusStation }: StationProps) {
  const total = region.skills.length;
  const complete = mastered >= total && total > 0;
  const look = STATION_LOOK[region.id] ?? STATION_LOOK.number_meadow;
  const compact = layout.name === "portrait";
  const stop = layout.controls[layout.stops[region.id] ?? 1];
  const guide = ANIMALS[region.guide];
  // The guide waves each time the child comes to the station.
  const [pulse, setPulse] = useState(0);
  const wasFocused = useRef(focused);
  useEffect(() => {
    if (focused && !wasFocused.current) setPulse((p) => p + 1);
    wasFocused.current = focused;
  }, [focused]);
  const guideState: CharacterState = focused && pulse > 0 ? "welcome" : "idle";

  const style = {
    left: pctX(layout, stop.x),
    top: pctY(layout, stop.y - layout.signLift),
    width: compact ? "47%" : "clamp(150px, 19.5%, 214px)",
    transform: `translate(-50%, -100%)${focused ? " scale(1.04)" : ""}`,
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
      className={`jg-station jg-card-in absolute flex cursor-pointer flex-col items-center p-0 text-left ${focused ? "z-30" : "z-10"}`}
      style={style}
    >
      <span aria-hidden="true" className="relative z-10 -mb-3 block" style={{ width: 80, height: 80, filter: open ? undefined : "saturate(0.35)" }}>
        <Character animal={region.guide} state={guideState} pulse={pulse} size={80} calm={calm} reducedMotion={reducedMotion} />
      </span>
      <span
        className={`relative flex w-full flex-col overflow-hidden rounded-[22px] border-[3px] border-jg-ink bg-white text-jg-ink ${focused && open ? "jg-pulse" : ""}`}
        style={{ boxShadow: "0 6px 0 rgba(43,35,64,0.25)" }}
      >
        {!open && (
          // Vines across the locked sign: decoration; the padlock and the words say it is closed.
          <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M -4,34 Q 16,56 7,104" fill="none" stroke={PALETTE.canopy} strokeWidth={4} vectorEffect="non-scaling-stroke" />
            <path d="M 104,30 Q 84,58 93,104" fill="none" stroke={PALETTE.canopy} strokeWidth={4} vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        <span
          className={`relative block px-3 pb-1 pt-1.5 font-black leading-tight ${compact ? "text-base" : "text-[1.15rem]"}`}
          style={{ background: look.colour, borderBottom: `3px solid ${PALETTE.ink}` }}
        >
          {region.name}
        </span>
        <span className="relative flex flex-col gap-1.5 px-3 pb-3 pt-1.5">
          <span id={`practise-${region.id}`} className={`relative block font-bold leading-tight ${compact ? "text-[0.8rem]" : "text-[0.85rem]"}`}>
            {look.practise} with {guide.name}
          </span>
          {open ? (
            <>
              <SparkleBar value={mastered} total={total} colour={look.colour} label={`${mastered} of ${total} mastered`} />
              <span className="flex items-center justify-between gap-2 text-[0.85rem] font-black">
                <span className="flex items-center gap-1">
                  {complete ? <StarIcon size={18} /> : <HeartIcon filled={mastered > 0} size={18} />}
                  {compact ? null : complete ? "All done!" : "Mastered"}
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full border-2 border-jg-ink bg-jg-lemon px-2 py-0.5">
                  {mastered} / {total}
                </span>
              </span>
            </>
          ) : (
            <>
              <span
                data-testid={`lock-badge-${region.id}`}
                className="relative flex items-center gap-1.5 rounded-2xl border-2 border-jg-ink bg-jg-lavender px-2 py-1 text-[0.85rem] font-black leading-tight"
              >
                <LockIcon size={20} />
                {waitingOn ? `After ${waitingOn}` : "Locked"}
              </span>
              <span className="relative self-end rounded-full border-2 border-jg-ink bg-white px-2 py-0.5 text-[0.85rem] font-black">
                {mastered} / {total}
              </span>
            </>
          )}
        </span>
      </span>
    </button>
  );
}

export default function WorldMapView({
  mastery,
  onStartRegion,
  onOpenCollection,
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
  const target = lengthAtControl(trail, stopIndex);
  const focusPoint = layout.controls[stopIndex];

  return (
    <div
      data-testid="world-map"
      data-still={still ? "true" : "false"}
      className="relative flex min-h-[100dvh] w-full select-none flex-col items-center gap-3 px-3 py-4"
    >
      <JungleBackdrop variant="journey" calm={calmMode} reducedMotion={reducedMotion} focus={{ x: focusPoint.x / layout.width, y: 0.5 }} />

      <header className="jg-plaque relative z-10 flex flex-col items-center px-7 py-2 text-center">
        <h1 className="m-0 text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">Mathlings Jungle</h1>
        <p className="m-0 text-base font-bold md:text-lg">Tap a place to play!</p>
      </header>

      <div
        data-testid="journey"
        data-layout={layout.name}
        className={`relative z-10 my-auto ${layout.name === "portrait" ? "mt-12" : ""}`}
        style={{
          width:
            layout.name === "portrait" ? "100%" : `min(100%, max(640px, calc((100dvh - 270px) * ${layout.width / layout.height})))`,
          aspectRatio: `${layout.width} / ${layout.height}`,
        }}
      >
        <JourneyScene layout={layout} trail={trail} reducedMotion={reducedMotion} calm={calmMode} />
        <TrailHost layout={layout} trail={trail} target={target} station={active} still={still} calm={calmMode} reducedMotion={reducedMotion} />
        {REGIONS.map((region, index) => {
          const open = regionUnlocked(region.skills, mastery, bypassLocks);
          const waitingOn = open ? null : blockingRegion(region.skills, mastery);
          return (
            <Station
              key={region.id}
              region={region}
              index={index}
              layout={layout}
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


      <nav aria-label="More" className="relative z-20 flex flex-wrap justify-center gap-3">
        {onOpenSandbox && (
          <button type="button" data-testid="open-sandbox" data-wiggle="" onClick={onOpenSandbox} className={`${jungleButton.secondary} pl-2`}>
            <span aria-hidden="true" className="-my-2 block">
              <Character animal="palette" state="idle" size={50} calm={calmMode} reducedMotion />
            </span>
            Free play
          </button>
        )}
        <button
          type="button"
          data-testid="open-collection"
          data-wiggle=""
          onClick={onOpenCollection}
          className={`${jungleButton.secondary} pl-2`}
          style={{ background: PALETTE.peach }}
        >
          <span aria-hidden="true" className="-my-2 block">
            <Character animal="journey" state="idle" size={50} calm={calmMode} reducedMotion />
          </span>
          Jungle Friends
        </button>
        <button
          type="button"
          data-testid="open-settings"
          data-wiggle=""
          aria-label="Grown-ups"
          onClick={onOpenSettings}
          className={`${jungleButton.secondary} pl-2`}
          style={{ background: PALETTE.lavender }}
        >
          <span aria-hidden="true" className="-my-2 block">
            <Character animal="sage" state="idle" size={50} calm={calmMode} reducedMotion />
          </span>
          Grown-ups
        </button>
      </nav>
    </div>
  );
}
