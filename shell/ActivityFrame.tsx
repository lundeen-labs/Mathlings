import { lazy, type ReactNode, Suspense } from "react";
import ChunkBoundary from "./ChunkBoundary"; // a calm card, never a blank page, when a lazy screen fails to load
import { Screen } from "./Screen"; // the one-screen frame and its backdrop
import type { PlayScreenProps } from "./PlayScreen"; // the item, its presentation and Newton's offer (a type only: no chunk)
import type { JungleVariant } from "../game/environment";
import type { Mathling } from "../rewards/index";
import { FriendshipMoment } from "../rewards/FriendshipMoment";
import { jungleButton } from "../game/environment/ui";

/**
 * The play screen as a child sees it: the one-screen frame in front of the place's painting (or the
 * child's chosen background), "← Map" floating in the top-left corner, the sound button in the top-right,
 * the friendship banner a new Mathling brings, and the activity player with Newton's offer. `shell/App.tsx`
 * draws it for a session's item; the kind probe (`shell/probe/ProbeView.tsx`, a build-flag route) draws
 * the same frame around any item, so what the probe measures is what a child is shown. Moved out of
 * `shell/App.tsx` unchanged (Wave 1b F6).
 */

// The three screens that draw boards share one chunk (`shell/boardScreens.ts`): the activity player, the seven
// renderers, the Stage, the scene builders and the physics (2026-11-04, when Wave 1a's thirteen kinds took the entry
// past its budget). `shell/entry.test.ts` holds them out of the entry.
const PlayScreen = lazy(() => import("./boardScreens").then((screens) => ({ default: screens.PlayScreen }))); // an item, and Newton's offer

export interface ActivityFrameProps {
  /** The child's chosen background id, stood in front of when the screen has no painting of its own. */
  background: string | undefined;
  /** The place's own painting; undefined when the child chose a background (it is shown instead). */
  variant: JungleVariant | undefined;
  calm: boolean;
  reducedMotion: boolean;
  /** Sound is on: a play screen that fails to load says so aloud. */
  speak: boolean;
  /** The sound button for the top-right corner, or null when the game has no sound. */
  soundButton: ReactNode;
  /** "← Map": leave the activity. */
  onBack: () => void;
  /** The Mathlings the last answer earned (the friendship banner), and the ones already owned. */
  celebration: readonly Mathling[];
  owned: ReadonlySet<string>;
  /** The player's key: a fresh player per item, and per session for the same item. */
  playKey: string;
  /** The item on the activity player, with Newton's offer. */
  play: PlayScreenProps;
}

export default function ActivityFrame({ background, variant, calm, reducedMotion, speak, soundButton, onBack, celebration, owned, playKey, play }: ActivityFrameProps) {
  return (
    <Screen background={background} view="activity" variant={variant} calm={calm} reducedMotion={reducedMotion} speak={speak}>
      {/* The sound button floats in the top-right corner, over the scene, never in the board's way. */}
      <div className="absolute top-0 right-0 z-30">{soundButton}</div>
      <button
        type="button"
        data-testid="activity-back"
        data-wiggle=""
        onClick={onBack}
        // Floats in the top-left corner over the scene, so the board gets the whole height.
        className={`${jungleButton.secondary} absolute top-0 left-0 z-30`}
      >
        <span aria-hidden="true">← </span>Map
      </button>
      <FriendshipMoment earned={celebration} owned={owned} reducedMotion={reducedMotion} calmMode={calm} />
      {/* Its own boundary, so "← Map" and the sound button stand while the play screen's chunk loads the first
          time (from the offline cache): nothing is drawn in its place, so nothing moves or spins. If the chunk
          fails to load, a calm card offers "Try again" and "← Map" still stands. */}
      <ChunkBoundary speak={speak}>
        <Suspense fallback={null}>
          <PlayScreen key={playKey} {...play} />
        </Suspense>
      </ChunkBoundary>
    </Screen>
  );
}
