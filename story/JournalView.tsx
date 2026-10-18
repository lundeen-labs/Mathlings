/**
 * The field journal: one page per land of the saga. Each page shows the land's places, a stamp for
 * every place the child has helped, the friend who lives there with one true thing about the real
 * animal (once the child has met them), the land's souvenir, and how Newton travels there. Lands
 * still being built show as "coming soon": something to look forward to, never something missing.
 *
 * Everything on it is derived from mastery (`storyState`); the journal stores nothing. State is
 * shown by an icon and a word, never by colour alone.
 */

import { useState } from "react";
import { Character } from "../game/characters";
import { jungleButton, LockIcon, StarIcon } from "../game/environment/ui";
import { LANDS } from "./lands";
import type { PlaceState, StoryState } from "./progress";
import type { Land } from "./types";

export interface JournalViewProps {
  story: StoryState;
  onBack: () => void;
  reducedMotion?: boolean;
  calmMode?: boolean;
}

const BADGE: Record<PlaceState, string> = {
  helped: "Stamp!",
  open: "Helping now",
  waiting: "Not yet",
  charted: "Coming soon",
};

function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function LandPage({ land, story, reducedMotion, calm }: { land: Land; story: StoryState; reducedMotion: boolean; calm: boolean }) {
  const helped = story.helpedLands.includes(land.id);
  const stamps = land.places.filter((p) => story.places[p.id] === "helped").length;
  return (
    <article data-testid={`journal-land-${land.id}`} className="jg-plaque flex flex-col gap-4 px-5 py-4">
      <header className="flex flex-col gap-1">
        <h2 className="m-0 text-2xl font-black">{land.name}</h2>
        <p className="m-0 text-base font-bold">
          {land.status === "charted" ? "Newton is still painting this land. Coming soon!" : `${stamps} of ${land.places.length} stamps`}
        </p>
        <p className="m-0 text-sm font-bold">How we travel: {land.vehicle}</p>
      </header>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
        {land.places.map((p) => {
          const state = story.places[p.id];
          const met = state === "helped" || state === "open";
          return (
            <li key={p.id} data-testid={`journal-place-${p.id}`} data-state={state} className="flex gap-3 rounded-[22px] border-[3px] border-jg-ink bg-white p-3">
              <span aria-hidden="true" className="block shrink-0" style={{ opacity: met ? 1 : 0.55, filter: met ? undefined : "saturate(0.3)" }}>
                {p.guide.sprite ? (
                  <Character animal={p.guide.sprite} state="idle" size={72} reducedMotion={reducedMotion} calm={calm} />
                ) : (
                  <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-[3px] border-dashed border-jg-ink text-3xl font-black">?</span>
                )}
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <strong className="text-lg leading-tight">{p.name}</strong>
                <span className="text-sm font-bold">{met || land.status === "charted" ? p.guide.name : "A friend is waiting here"}</span>
                <span className="flex items-center gap-1 text-sm font-black">
                  {state === "helped" ? <StarIcon size={20} /> : state === "waiting" ? <LockIcon size={18} /> : null}
                  {BADGE[state]}
                </span>
                {met && <span className="text-sm leading-snug">{p.guide.fact}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p data-testid={`journal-souvenir-${land.id}`} className="m-0 flex items-center gap-2 text-base font-black">
        {helped ? <StarIcon size={22} /> : <LockIcon size={20} />}
        Souvenir: {helped ? capital(land.souvenir) : `help every place to earn ${land.souvenir}`}
      </p>
    </article>
  );
}

export default function JournalView({ story, onBack, reducedMotion = false, calmMode = false }: JournalViewProps) {
  const [landId, setLandId] = useState(story.currentLand.id);
  const land = LANDS.find((l) => l.id === landId) ?? LANDS[0];
  return (
    <section data-testid="journal" aria-labelledby="journal-title" className="mx-auto flex max-w-5xl flex-col gap-4 text-jg-ink">
      <header className="jg-plaque flex flex-wrap items-center justify-between gap-4 px-5 py-3">
        <button type="button" data-testid="journal-back" data-wiggle="" onClick={onBack} className={jungleButton.secondary}>
          <span aria-hidden="true">←</span>
          Back
        </button>
        <div className="flex flex-col items-center text-center">
          <h1 id="journal-title" className="m-0 text-3xl font-black">
            My Journal
          </h1>
          <p data-testid="journal-count" className="m-0 text-lg font-bold">
            {story.stamps.length} {story.stamps.length === 1 ? "stamp" : "stamps"}, {story.souvenirs.length}{" "}
            {story.souvenirs.length === 1 ? "souvenir" : "souvenirs"}
          </p>
        </div>
        <span aria-hidden="true" className="hidden w-[118px] sm:block" />
      </header>
      <nav aria-label="Lands" className="flex flex-wrap justify-center gap-2">
        {LANDS.map((l) => (
          <button
            key={l.id}
            type="button"
            data-testid={`journal-tab-${l.id}`}
            aria-pressed={l.id === land.id}
            onClick={() => setLandId(l.id)}
            className={`${l.id === land.id ? jungleButton.quiet : jungleButton.secondary} px-4 text-lg`}
          >
            {l.status === "charted" && <LockIcon size={18} />}
            {l.name}
          </button>
        ))}
      </nav>
      <LandPage land={land} story={story} reducedMotion={reducedMotion} calm={calmMode} />
      <p className="jg-plaque m-0 px-5 py-2 text-center text-base font-bold">Your grown-ups can see your journal too.</p>
    </section>
  );
}
