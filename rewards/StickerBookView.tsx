/**
 * The sticker book (expansion plan §4, "Stickers" tab of My Jungle): every sticker in the
 * catalogue on one screen that never scrolls, paged with the big ◀ ▶ arrows of `PagedGrid`.
 * A sticker the child owns shows its picture and name. One not earned yet is a soft dashed
 * outline with a faint shadow of its picture; a screen reader hears how to earn it
 * (`describeRule`). There is no padlock: the book shows what is out there, never what is missing.
 * The header counts the stickers with icons (a star per owned sticker, a dashed circle per one
 * still to find), never numerals; the count is also said in words to a screen reader.
 *
 * The shell owns all state and navigation; this component only renders its props.
 */

import type { CSSProperties } from "react"; // the type of the per-card animation-delay style
import { PagedGrid } from "../game/PagedGrid"; // pages with arrows instead of scrolling
import { StarIcon, jungleButton } from "../game/environment/ui"; // the owned-sticker star and the button looks
import { describeRule, STICKERS } from "./rewardCatalog"; // every sticker, and its rule in plain words
import { countWords, NotYetIcon, rewardArtUrl } from "./rewardArt"; // picture URLs, counts in words, the dashed "not yet" mark
import type { RewardItem } from "./rewardTypes"; // the catalogue item shape

export interface StickerBookViewProps {
  /** Ids of the rewards the child owns (the keys of the `rewardsOwned` store). */
  owned: ReadonlySet<string>;
  /** Return to the previous surface (shell-owned navigation). */
  onBack: () => void;
  /** True when motion should be cut (OS or in-app setting): the cards appear without sliding in. */
  reducedMotion?: boolean;
  /** True in calm mode: the cards appear without sliding in. */
  calmMode?: boolean;
}

/** The narrowest a sticker card may be, in CSS px. */
const STICKER_CARD_MIN_WIDTH = 112; // two arrows plus at least two cards fit a sideways phone

/** Every sticker card's height, in CSS px (PagedGrid shrinks a lone row to the room it has). */
const STICKER_CARD_HEIGHT = 140; // picture plus a two-line name

/**
 * One sticker on the page. Inputs: the sticker, whether the child owns it, its position (for the
 * staggered slide-in) and whether to animate. Returns the card: picture and name when owned; a
 * dashed outline, a faint silhouette and screen-reader-only rule words when not yet earned.
 */
function StickerCard({ sticker, owned, index, animate }: { sticker: RewardItem; owned: boolean; index: number; animate: boolean }) {
  const frame = owned
    ? "border-[3px] border-solid border-jg-ink bg-white shadow-[0_5px_0_rgba(43,35,64,0.22)]" // owned: a solid card with a drop shadow
    : "border-[3px] border-dashed border-jg-ink/50 bg-white/60"; // not yet: a soft dashed outline, see-through
  return (
    <div
      data-testid={`sticker-${sticker.id}`} // lets tests find one sticker
      data-owned={owned ? "true" : "false"} // owned or not yet, for tests and styling hooks
      className={`${animate ? "jg-card-in " : ""}flex h-full w-full flex-col items-center gap-1 overflow-hidden rounded-[20px] p-2 text-center text-jg-ink ${frame}`} // a card that fills its grid cell
      style={{ "--i": index } as CSSProperties} // the stagger step for the slide-in animation
    >
      <img
        src={rewardArtUrl(sticker)} // the sticker's picture, a file the app ships
        alt="" // decorative: the name (owned) or the sr-only rule (not yet) says what it is
        aria-hidden="true" // keep the picture out of the reading order
        draggable={false} // a tap should not start an image drag
        className="min-h-0 w-full flex-1 object-contain" // the picture takes the room left by the name
        style={owned ? undefined : { filter: "brightness(0)", opacity: 0.14 }} // not yet: a faint shadow of the sticker
      />
      {owned ? (
        // The owned sticker's name, read by everyone.
        <strong className="text-sm leading-tight short:text-xs">{sticker.name}</strong>
      ) : (
        // Not yet earned: words for a screen reader only, saying how to earn it.
        <span className="sr-only">{`${sticker.name}, not found yet. ${describeRule(sticker.rule)}.`}</span>
      )}
    </div>
  );
}

/**
 * The sticker book screen. Inputs: see `StickerBookViewProps`. Returns a one-screen section with a
 * header (Back, title, icon count) and the paged sticker grid. Changes nothing; Back calls `onBack`.
 */
export default function StickerBookView({ owned, onBack, reducedMotion = false, calmMode = false }: StickerBookViewProps) {
  const ownedStickers = STICKERS.filter((s) => owned.has(s.id)); // the stickers the child has, in catalogue order
  const notYet = STICKERS.length - ownedStickers.length; // how many are still to be found
  const animate = !reducedMotion && !calmMode; // slide the cards in only when motion is welcome
  return (
    // One screen, no scrolling: a slim header, then the stickers on pages the child turns with the arrows.
    <section data-testid="sticker-book" aria-labelledby="sticker-book-title" className="relative mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-2 text-jg-ink">
      <header className="jg-plaque flex items-center gap-3 px-3 py-1">
        {/* Back to the previous screen */}
        <button type="button" data-testid="sticker-book-back" data-wiggle="" onClick={onBack} className={jungleButton.secondary}>
          <span aria-hidden="true">←</span> {/* the arrow is decoration; the word says it */}
          Back
        </button>
        {/* The screen's title; it shrinks on a sideways phone and is read only by a screen reader on a narrow one, leaving room for the count */}
        <h1 id="sticker-book-title" className="m-0 text-2xl font-black short:text-xl max-sm:sr-only">
          Sticker Book
        </h1>
        {/* The count as icons: a star per owned sticker, then a dashed circle per sticker still to find */}
        <p data-testid="sticker-count" className="m-0 ml-auto flex min-w-0 max-w-[50%] flex-wrap items-center justify-end gap-0.5">
          {ownedStickers.map((s) => (
            <StarIcon key={s.id} size={14} /> // one star per owned sticker
          ))}
          {Array.from({ length: notYet }, (_, i) => (
            <NotYetIcon key={`not-yet-${i}`} size={14} /> // one dashed circle per sticker still to find
          ))}
          {/* The same count in words for a screen reader, without numerals */}
          <span className="sr-only">{`You have ${countWords(ownedStickers.length)} of ${countWords(STICKERS.length)} stickers.`}</span>
        </p>
      </header>
      {/* What the book is, for a screen reader */}
      <p className="sr-only">Every skill you master and every place you help adds a sticker to your book.</p>
      <PagedGrid
        items={STICKERS} // every sticker, owned or not
        keyOf={(sticker) => sticker.id} // stable key per sticker
        minCardWidth={STICKER_CARD_MIN_WIDTH} // narrowest card
        cardHeight={STICKER_CARD_HEIGHT} // card height
        noun="stickers" // arrow labels: "More stickers", "Previous stickers"
        testId="sticker-grid" // the grid's test id
        renderItem={(sticker, index) => <StickerCard sticker={sticker} owned={owned.has(sticker.id)} index={index} animate={animate} />} // one card per sticker
      />
    </section>
  );
}
