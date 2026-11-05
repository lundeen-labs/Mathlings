import { useEffect } from "react";
import type { Activity, CpaLevel } from "../core/types";
import { ActivityPlayer, type ActivityPlayerProps } from "../player/ActivityPlayer";
import "../manipulatives/renderers"; // the seven boards the player draws (registered once, on first load)
import type { SessionOffer } from "./session";
import { speakText, spokenDurationMs } from "../audio/narration"; // Newton says the offer once the guide has asked
import { bubbleHoldMs } from "../player/guideTalk"; // how long the guide's ask takes to hear and read
import { guideFor, hostedBy } from "../game/guides"; // the item's guide, whose ask the offer waits for, and a warm-up's host board
import { storyFor } from "../game/story"; // the item's ask
import { clampTier } from "../core/kind"; // the tier the item opens at
import { useShortScreen } from "../game/viewport"; // a sideways phone, where the offer is a narrow card
import { jungleButton } from "../game/environment/ui";
import { Character } from "../game/characters"; // Newton beside his offer

/**
 * The play screen: one item on the activity player, with Newton's offer beside the board when the session
 * gives one. A lazy chunk of its own (`shell/App.tsx`), with the seven renderers, the Stage, the scene
 * builders and the player, so the map's first paint never waits for them; `shell/entry.test.ts` holds that.
 */

/** Newton's offer as the play screen shows it, with what the two buttons do. */
export interface PlayOffer {
  offer: SessionOffer;
  /** "Let's go!": start the offered place. */
  onGo: () => void;
  /** "Keep playing": the offer is turned down (focus has already moved to the item's question). */
  onStay: () => void;
}

export interface PlayScreenProps extends Omit<ActivityPlayerProps, "aside"> {
  /** Newton's offer for this item, until "Keep playing"; null when there is none. */
  offer: PlayOffer | null;
}

/**
 * Newton's offer on the play screen after three first-try misses in a row in an area whose skills are
 * not ready yet: a place for the warm-up skills, never forced. "Keep playing" closes it (and keyboard
 * focus moves to the item's question, never to the page) and tells the session it was turned down, so
 * the next one waits for twice the misses; the next item clears it anyway. Newton says it once the guide
 * has asked for the item, so the two never talk over each other.
 *
 * Where it sits, so it never covers the board: it is the player's `aside`, laid out in the flow, and the
 * board fits the room left. On a tablet, laptop or upright phone it is a slim row above the board; on a
 * sideways phone (`docked`), where the board needs the whole height, it is a narrow card in a column at
 * the board's right, under the sound button.
 */
function OfferBubble({
  offer,
  activity,
  cpa,
  host,
  audioEnabled,
  reducedMotion,
  calm,
  docked,
  onGo,
  onStay,
}: {
  offer: SessionOffer;
  activity: Activity;
  cpa: CpaLevel | undefined;
  /** The place whose board a warm-up is drawn on (`Presentation.host`), so the ask timed is the one heard. */
  host: string | null;
  audioEnabled: boolean;
  reducedMotion: boolean;
  calm: boolean;
  /** A sideways phone: a narrow card for the column beside the board instead of a row above it. */
  docked: boolean;
  onGo: () => void;
  onStay: () => void;
}) {
  useEffect(() => {
    if (!audioEnabled) return;
    const guide = guideFor(activity);
    const drawn = host ? hostedBy(activity, host) : activity; // a warm-up's ask names the host's board
    const ask = storyFor(drawn, clampTier(activity, cpa ?? activity.cpa)).ask; // what the guide is saying first
    const id = setTimeout(() => void speakText(offer.line, offer.speaker), bubbleHoldMs(ask, spokenDurationMs(ask, guide))); // a pending line's estimated length
    return () => clearTimeout(id);
  }, [activity, audioEnabled, cpa, host, offer]);
  /** "Keep playing": focus goes to the item's question first, so it is not lost when the buttons go. */
  const stay = (ev: { currentTarget: Element }) => {
    const play = ev.currentTarget.closest('[data-testid="screen"]') ?? document;
    play.querySelector<HTMLElement>('[data-testid="story-ask"]')?.focus({ preventScroll: true });
    onStay();
  };
  // A narrow card: each button's picture above its words, so the words keep one line inside the button
  // (beside them, the picture pushed "Keep playing" past the button's edge: fix-verify, 2026-11-05).
  // Important (!) so they win over the jungle button's own padding, gap, size and line height.
  // On a phone held upright (below `sm`) the row's buttons do the same, side by side, so the row stays one
  // card tall and the board keeps room for a number pad's keys and Done (fix-verify, 2026-11-05: at 360 x 560
  // the buttons stacked and Quick Facts' Back and Done went below the screen).
  const fit = docked
    ? "w-full flex-col gap-0! whitespace-nowrap px-1! py-0! text-base! leading-tight!"
    : "max-sm:min-w-0 max-sm:flex-1 max-sm:flex-col max-sm:gap-0! max-sm:whitespace-nowrap max-sm:px-1! max-sm:py-0! max-sm:text-base! max-sm:leading-tight!";
  // Each answer carries a picture as well as its words, for a child who cannot read them yet: an arrow down
  // the path for going, and this board's own picture for staying.
  const here = storyFor(host ? hostedBy(activity, host) : activity, clampTier(activity, cpa ?? activity.cpa)).icon;
  const buttons = (
    <>
      <button type="button" data-testid="offer-go" data-wiggle="" onClick={onGo} className={`${jungleButton.primary} ${fit}`}>
        <span aria-hidden="true" data-testid="offer-go-icon">
          ➡️
        </span>{" "}
        Let&apos;s go!
      </button>
      <button type="button" data-testid="offer-stay" data-wiggle="" onClick={stay} className={`${jungleButton.secondary} ${fit}`}>
        <span aria-hidden="true" data-testid="offer-stay-icon">
          {here}
        </span>{" "}
        Keep playing
      </button>
    </>
  );
  if (docked) {
    // A narrow card for the column the player gives it at the board's right. Its padding and line height are
    // tight so the card, a three-line question over two full-size buttons, fits under the sound button on the
    // shortest phone held sideways (640x320, `e2e/fit-probe.mjs`); the buttons keep their size.
    return (
      // Only the card takes taps: the column it docks in is pointer-events none, so the empty room below
      // the card never swallows a tap meant for the board (fix-verify, 2026-11-05).
      <div data-testid="session-offer" data-place={offer.placeId} className="h-fit w-full self-start">
        <div data-testid="session-offer-card" className="jg-pop pointer-events-auto rounded-[20px] border-[3px] border-jg-ink bg-white px-1.5 py-1 text-jg-ink">
          <output className="block text-sm font-bold leading-tight">{offer.line}</output>
          <div className="mt-1.5 flex flex-col gap-2">{buttons}</div>
        </div>
      </div>
    );
  }
  // One slim row (Newton, his line and the two buttons), so the board gives up as little height as it can; on a
  // phone held upright Newton steps out (his voice says the line) and the buttons share one row.
  return (
    <div data-testid="session-offer" data-place={offer.placeId} data-animal="newton" className="flex w-full max-w-3xl items-center gap-2">
      <div aria-hidden="true" className="shrink-0 max-sm:hidden" style={{ width: 48, height: 48 }}>
        <Character animal="newton" state="welcome" size={48} reducedMotion={reducedMotion} calm={calm} />
      </div>
      <div className="jg-pop flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1 rounded-[24px] border-[3px] border-jg-ink bg-white px-4 py-1 text-jg-ink">
        <output className="block text-lg font-bold leading-snug">{offer.line}</output>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:flex-nowrap">{buttons}</div>
      </div>
    </div>
  );
}

/**
 * One item on the activity player, with Newton's offer as its `aside` (a row above the board, or a card
 * beside it on a sideways phone). The shell keys it on the session serial plus the item id, so each item
 * gets a fresh player.
 */
export default function PlayScreen({ offer, ...player }: PlayScreenProps) {
  const docked = useShortScreen(); // a sideways phone: Newton's offer docks beside the board instead of above it
  const aside = offer ? (
    <OfferBubble
      offer={offer.offer}
      activity={player.activity}
      cpa={player.cpa}
      host={player.host ?? null}
      audioEnabled={player.audioEnabled}
      reducedMotion={player.reducedMotion}
      calm={player.calmMode}
      docked={docked}
      onGo={offer.onGo}
      onStay={offer.onStay}
    />
  ) : undefined;
  return <ActivityPlayer {...player} aside={aside} />;
}
