/**
 * Tests for the sticker book: every sticker is on the page, owned ones show their picture and name,
 * ones not earned yet are dashed outlines whose rule is read to a screen reader (no padlock), and
 * the header count uses icons and words, never numerals.
 */

import { describe, it, expect, vi } from "vitest"; // repo convention: import the test API explicitly
import { render, screen, within } from "@testing-library/react"; // render and query the view
import userEvent from "@testing-library/user-event"; // real click events
import StickerBookView from "./StickerBookView"; // the view under test
import { describeRule, STICKER_SECTIONS, STICKERS } from "./rewardCatalog"; // the stickers, the book's sections and their rule words
import { countWords } from "./rewardArt"; // counts in words

describe("StickerBookView", () => {
  it("shows every sticker in the catalogue, owned or not, one section at a time", async () => {
    const user = userEvent.setup(); // a simulated child
    render(<StickerBookView owned={new Set()} onBack={vi.fn()} />); // a child with nothing yet
    expect(screen.getByRole("heading", { name: "Sticker Book" })).toBeInTheDocument(); // the title is there
    const seen: string[] = []; // every sticker card shown across the sections
    for (const section of STICKER_SECTIONS) {
      await user.click(screen.getByTestId(`sticker-section-${section.id}`)); // open the section
      expect(screen.getByTestId(`sticker-section-${section.id}`)).toHaveAttribute("aria-pressed", "true"); // it says it is open
      const cards = screen.getAllByTestId(/^sticker-sticker\./); // the cards on screen
      expect(cards.map((c) => c.dataset.testid)).toEqual(section.stickers.map((s) => `sticker-${s.id}`)); // exactly this section's stickers
      seen.push(...cards.map((c) => c.dataset.testid ?? "")); // remember them
    }
    expect(seen).toEqual(STICKERS.map((s) => `sticker-${s.id}`)); // together, every sticker once
  });

  it("has a section button for every open land, the Coral Reef among them, each with a picture and a word", () => {
    render(<StickerBookView owned={new Set()} onBack={vi.fn()} />); // the book
    const group = screen.getByRole("group", { name: "Sticker book sections" }); // the section buttons
    expect(within(group).getAllByRole("button")).toHaveLength(STICKER_SECTIONS.length); // one per section
    const reef = screen.getByTestId("sticker-section-reef"); // the Coral Reef's button
    expect(reef).toHaveTextContent("Coral Reef"); // its word
    expect(reef.querySelector("img")?.getAttribute("src")).toBe("/sprites/shelly/idle_01.webp"); // its host, Shelly
    expect(screen.getByTestId("sticker-section-jungle")).toHaveTextContent("Jungle"); // the Jungle's, without the saga's name
    expect(screen.getByTestId("sticker-section-jungle")).toHaveAttribute("aria-pressed", "true"); // the first section opens first
  });

  it("opens the section it is asked to, showing the reef's stickers and the porthole", () => {
    render(<StickerBookView owned={new Set(["sticker.land.reef"])} onBack={vi.fn()} initialSection="reef" />); // the reef helped
    const porthole = screen.getByTestId("sticker-sticker.land.reef"); // the souvenir sticker
    expect(porthole).toHaveAttribute("data-owned", "true"); // owned
    expect(within(porthole).getByText("Shiny shell porthole")).toBeInTheDocument(); // named for the souvenir
    expect(screen.getByTestId("sticker-sticker.place.shell_beach")).toHaveAttribute("data-owned", "false"); // Shell Beach not helped yet
  });

  it("an owned sticker shows its picture and name; one not yet earned is an outline with its rule for a screen reader", () => {
    const owned = STICKERS[0]; // the first sticker, owned
    const notYet = STICKERS[1]; // the second, not earned yet
    render(<StickerBookView owned={new Set([owned.id])} onBack={vi.fn()} />); // own only the first
    const ownedCard = screen.getByTestId(`sticker-${owned.id}`); // the owned card
    expect(ownedCard).toHaveAttribute("data-owned", "true"); // marked owned
    expect(ownedCard.className).toContain("border-solid"); // a solid card
    expect(within(ownedCard).getByText(owned.name).tagName).toBe("STRONG"); // its visible name
    expect(ownedCard.querySelector("img")?.getAttribute("src")).toBe(`/${owned.art.file}`); // its own picture from public/
    expect(ownedCard.querySelector("img")?.getAttribute("style") ?? "").not.toContain("brightness(0)"); // shown in full colour
    const lockedCard = screen.getByTestId(`sticker-${notYet.id}`); // the not-yet card
    expect(lockedCard).toHaveAttribute("data-owned", "false"); // marked not yet
    expect(lockedCard.className).toContain("border-dashed"); // a soft dashed outline
    expect(lockedCard.querySelector("img")?.getAttribute("style")).toContain("brightness(0)"); // a faint silhouette only
    const ruleWords = within(lockedCard).getByText(`${notYet.name}, not found yet. ${describeRule(notYet.rule)}.`); // the rule a screen reader hears
    expect(ruleWords).toHaveClass("sr-only"); // read aloud, not shown
  });

  it("draws no padlock on stickers not earned yet", () => {
    render(<StickerBookView owned={new Set()} onBack={vi.fn()} />); // nothing owned
    expect(screen.getByTestId("sticker-grid").innerHTML.toLowerCase()).not.toContain("lock"); // no padlock icon or word
  });

  it("counts stickers with icons and words, never numerals", () => {
    const first = STICKER_SECTIONS[0].stickers; // the first section's stickers (the Jungle's)
    const owned = new Set([first[0].id, first[2].id, first[4].id, "sticker.land.reef"]); // three here, one in another section
    render(<StickerBookView owned={owned} onBack={vi.fn()} />); // render with the first section open
    const count = screen.getByTestId("sticker-count"); // the header count
    expect(count.textContent ?? "").not.toMatch(/[0-9]/); // no digit anywhere, shown or spoken
    expect(count).toHaveTextContent(`You have three of ${countWords(first.length)} Jungle stickers.`); // the words a screen reader hears
    expect(count.querySelectorAll('svg[data-shape="not-yet"]')).toHaveLength(first.length - 3); // a dashed circle per sticker to find
    expect(count.querySelectorAll("svg:not([data-shape])")).toHaveLength(3); // a star per owned sticker
  });

  it("calls onBack when Back is pressed", async () => {
    const user = userEvent.setup(); // a simulated child
    const onBack = vi.fn(); // the shell's navigation
    render(<StickerBookView owned={new Set()} onBack={onBack} />); // render the book
    await user.click(screen.getByTestId("sticker-book-back")); // press Back
    expect(onBack).toHaveBeenCalledTimes(1); // the shell was asked to go back once
  });

  it("drops the slide-in animation in calm mode and with reduced motion", () => {
    const { rerender } = render(<StickerBookView owned={new Set()} onBack={vi.fn()} />); // motion welcome
    expect(screen.getByTestId(`sticker-${STICKERS[0].id}`).className).toContain("jg-card-in"); // cards slide in
    rerender(<StickerBookView owned={new Set()} onBack={vi.fn()} calmMode />); // calm mode on
    expect(screen.getByTestId(`sticker-${STICKERS[0].id}`).className).not.toContain("jg-card-in"); // no slide-in
    rerender(<StickerBookView owned={new Set()} onBack={vi.fn()} reducedMotion />); // reduced motion on
    expect(screen.getByTestId(`sticker-${STICKERS[0].id}`).className).not.toContain("jg-card-in"); // no slide-in
  });
});

describe("countWords", () => {
  it("says whole numbers in English words", () => {
    expect(countWords(0)).toBe("zero"); // the smallest
    expect(countWords(17)).toBe("seventeen"); // a teen
    expect(countWords(40)).toBe("forty"); // a round ten
    expect(countWords(42)).toBe("forty-two"); // tens and ones
    expect(countWords(105)).toBe("one hundred and five"); // a hundred and more
    expect(countWords(300)).toBe("three hundred"); // a round hundred
  });
});
