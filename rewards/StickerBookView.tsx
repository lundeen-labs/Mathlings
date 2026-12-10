/**
 * The sticker book (expansion plan §4, "Stickers" tab of My Jungle): every sticker in the
 * catalogue on one screen that never scrolls, paged with the big ◀ ▶ arrows of `PagedGrid`.
 * The book has one section per open land (its skills, places and souvenir) and one for the
 * milestones (`STICKER_SECTIONS`); a row of 56 px buttons, each the land's host and its name,
 * opens a section, so a land that opens later gets its own button with no edit here.
 * A sticker the child owns shows its picture and name. One not earned yet is a soft dashed
 * outline with a faint shadow of its picture; a screen reader hears how to earn it
 * (`describeRule`). There is no padlock: the book shows what is out there, never what is missing.
 * The header counts the open section's stickers with icons (a star per owned sticker, a dashed
 * circle per one still to find), never numerals; the count is also said in words to a screen reader.
 *
 * The shell owns all state and navigation; this component only renders its props.
 */

import { type CSSProperties, useState } from "react"; // the per-card animation-delay style, and the open section
import { PagedGrid } from "../game/PagedGrid"; // pages with arrows instead of scrolling
import { StarIcon, jungleButton } from "../game/environment/ui"; // the owned-sticker star and the button looks
import { describeRule, STICKER_SECTIONS, type StickerSection } from "./rewardCatalog"; // the book's sections, and rules in plain words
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
  /** The section open first (a land id, or "milestones"); the first section when not given or unknown. */
  initialSection?: string;
}

/**
 * A section's word on its button: the land's name without the saga's own name ("Wonderlings Jungle"
 * reads "Jungle"), so the buttons fit a sideways phone. Input: a section. Changes nothing.
 */
function sectionWord(section: StickerSection): string {
  return section.name.replace(/^Wonderlings\s+/, ""); // "Jungle", "Coral Reef", "Skills grown"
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
export default function StickerBookView({ owned, onBack, reducedMotion = false, calmMode = false, initialSection }: StickerBookViewProps) {
  const [openId, setOpenId] = useState<string>(() => STICKER_SECTIONS.find((s) => s.id === initialSection)?.id ?? STICKER_SECTIONS[0].id); // the section on screen
  const section = STICKER_SECTIONS.find((s) => s.id === openId) ?? STICKER_SECTIONS[0]; // the open section's data
  const stickers = section.stickers; // the open section's stickers, in book order
  const ownedStickers = stickers.filter((s) => owned.has(s.id)); // the ones the child has
  const notYet = stickers.length - ownedStickers.length; // how many are still to be found here
  const animate = !reducedMotion && !calmMode; // slide the cards in only when motion is welcome
  return (
    // One screen, no scrolling: a slim header, then the stickers on pages the child turns with the arrows.
    <section data-testid="sticker-book" aria-labelledby="sticker-book-title" className="relative mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-2 text-jg-ink">
      <header className="jg-plaque flex items-center gap-3 px-3 py-1">
        {/* Back to the previous screen */}
        <button type="button" data-testid="sticker-book-back" data-wiggle="" onClick={onBack} className={`${jungleButton.secondary} short:px-3 short:text-base`}>
          <span aria-hidden="true">←</span> {/* the arrow is decoration; the word says it */}
          Back
        </button>
        {/* The screen's title; read only by a screen reader when the room goes to the section buttons */}
        <h1 id="sticker-book-title" className="m-0 shrink-0 text-2xl font-black max-xl:sr-only">
          Sticker Book
        </h1>
        {/* One button per section: the land's host and its name; the open one has the thick outline and gold, not colour alone */}
        <fieldset data-testid="sticker-sections" className="m-0 flex shrink-0 items-center gap-2 border-0 p-0">
          <legend className="sr-only">Sticker book sections</legend>
          {STICKER_SECTIONS.map((s) => {
            const open = s.id === section.id; // whether this section is on screen
            return (
              <button
                key={s.id} // one button per section
                type="button" // never submits a form
                data-testid={`sticker-section-${s.id}`} // lets tests open a section
                aria-pressed={open} // a screen reader hears which section is open
                data-wiggle="" // a little shake on tap
                onClick={() => setOpenId(s.id)} // open this section
                className={`jg-btn inline-flex h-14 min-w-14 shrink-0 cursor-pointer items-center gap-1 rounded-full pr-3 pl-1 text-left text-base font-black text-jg-ink short:text-sm ${open ? "border-[5px] border-jg-ink bg-jg-golden" : "border-[3px] border-jg-ink bg-white"}`} // 56 px tall; a sideways phone gets smaller words, on two lines when they need it
              >
                <img src={`${import.meta.env.BASE_URL}${s.art.file}`} alt="" aria-hidden="true" draggable={false} className="h-10 w-10 shrink-0 rounded-full object-contain short:h-8 short:w-8" />
                {/* the section's word beside its picture */}
                <span className="leading-tight short:w-min">{sectionWord(s)}</span>
              </button>
            );
          })}
        </fieldset>
        {/* The count as icons: a star per owned sticker, then a dashed circle per sticker still to find */}
        <p data-testid="sticker-count" className="m-0 ml-auto flex min-w-0 flex-1 flex-wrap items-center justify-end gap-0.5 short:[&_svg]:h-3 short:[&_svg]:w-3">
          {ownedStickers.map((s) => (
            <StarIcon key={s.id} size={14} /> // one star per owned sticker
          ))}
          {Array.from({ length: notYet }, (_, i) => (
            <NotYetIcon key={`not-yet-${i}`} size={14} /> // one dashed circle per sticker still to find
          ))}
          {/* The same count in words for a screen reader, without numerals */}
          <span className="sr-only">{`You have ${countWords(ownedStickers.length)} of ${countWords(stickers.length)} ${sectionWord(section)} stickers.`}</span>
        </p>
      </header>
      {/* What the book is, for a screen reader */}
      <p className="sr-only">Every skill you master and every place you help adds a sticker to your book. Each land has its own section.</p>
      <PagedGrid
        key={section.id} // a new section starts on its first page
        items={stickers} // the open section's stickers, owned or not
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
