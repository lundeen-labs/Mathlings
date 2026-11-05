import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WorldMapView, { startStation } from "./WorldMapView";
import { REGIONS } from "../rewards/catalog";
import type { MasteryState } from "../mastery/select";
import { MASTERY_THRESHOLD } from "../core/constants";

const known = { pKnown: MASTERY_THRESHOLD }; // exactly at threshold => mastered
const unknown = { pKnown: 0.2 };

function renderMap(mastery: MasteryState, overrides = {}) {
  const props = {
    mastery,
    onStartRegion: vi.fn<(id: string) => void>(),
    onOpenCollection: vi.fn(),
    onOpenSettings: vi.fn(),
    ...overrides,
  };
  render(<WorldMapView {...props} />);
  return props;
}

describe("WorldMapView", () => {
  it("each place says its subject and topic above its guide, and shows no progress counter", () => {
    renderMap({ "number_sense.count": known, "number_sense.cardinality": unknown, "number_sense.compare": unknown });
    const card = screen.getByTestId("region-number_meadow");
    const topic = screen.getByTestId("topic-number_meadow"); // the see-through card over the guide's head
    expect(topic).toHaveTextContent("Math"); // the subject tag
    expect(topic).toHaveTextContent("Counting"); // the topic
    expect(topic).not.toHaveTextContent("Banana Grove"); // the name is spoken, not printed over the scenery
    expect(card).toHaveAccessibleName("Banana Grove: Math, Counting"); // what a screen reader hears
    expect(card).toHaveTextContent(/with Beaker/); // the guide is still described
    expect(within(card).queryByRole("progressbar")).toBeNull(); // no "1 / 3" counter
    expect(card).not.toHaveTextContent(/\d+ \/ \d+/); // no counter text of any kind
  });

  it("tapping an open region card calls onStartRegion with that region id once", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({});
    await user.click(screen.getByTestId("region-number_meadow"));
    expect(onStartRegion).toHaveBeenCalledTimes(1);
    expect(onStartRegion).toHaveBeenCalledWith("number_meadow");
  });

  it("if locks are ever switched back on, a locked place says what to finish first and tapping it explains", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}, { bypassLocks: false }); // the fallback path, not the default
    const forest = screen.getByTestId("region-fact_forest");
    expect(forest).toHaveAttribute("aria-disabled", "true");
    expect(forest).toHaveAccessibleName("Lily Pond: Math, Adding to 20, locked: practise more in Banana Grove first");
    await user.click(forest);
    expect(onStartRegion).not.toHaveBeenCalled();
    expect(screen.getByTestId("locked-notice")).toHaveTextContent(
      "Lily Pond opens after a little more practice in Banana Grove. Keep going!",
    );
    // It is laid over the map, so it never pushes the map or the buttons below it off the screen.
    expect(screen.getByTestId("journey")).toContainElement(screen.getByTestId("locked-notice"));
    expect(screen.getByTestId("locked-notice").parentElement?.className).toMatch(/(^| )(absolute|fixed)( |$)/);
  });

  it("with locks switched back on, a region opens once its prerequisite is mastered", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap(
      { "number_sense.count": known, "number_sense.cardinality": known },
      { bypassLocks: false }, // the fallback path, not the default
    );
    // Hammock Hollow's first skill (adding to within 10) builds only on cardinality, so it opens.
    await user.click(screen.getByTestId("region-hammock_hollow"));
    expect(onStartRegion).toHaveBeenCalledWith("hammock_hollow"); // the start-region callback got the Hammock Hollow id
    expect(screen.getByTestId("region-balance_bay")).toHaveAttribute("aria-disabled", "true");
  });

  it("bypassLocks makes every region playable", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}, { bypassLocks: true });
    await user.click(screen.getByTestId("region-balance_bay"));
    expect(onStartRegion).toHaveBeenCalledWith("balance_bay");
    expect(screen.queryAllByTestId(/^lock-badge-/)).toHaveLength(0);
  });

  it("Collection and Grown-ups entries fire their callbacks", async () => {
    const user = userEvent.setup();
    const { onOpenCollection, onOpenSettings } = renderMap({});

    const collection = screen.getByTestId("open-collection");
    expect(collection).toHaveAccessibleName("Jungle Friends");
    await user.click(collection);
    expect(onOpenCollection).toHaveBeenCalledTimes(1);

    const settings = screen.getByTestId("open-settings");
    expect(settings).toHaveAccessibleName(/grown|settings/i);
    await user.click(settings);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it("by default every place is open, even with nothing mastered", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}); // no mastery at all, default props
    for (const region of REGIONS) {
      expect(screen.getByTestId(`region-${region.id}`)).not.toHaveAttribute("aria-disabled"); // nothing is locked
    }
    await user.click(screen.getByTestId("region-balance_bay")); // the last place on the trail
    expect(onStartRegion).toHaveBeenCalledWith("balance_bay"); // opens straight away
  });

  it("renders one region card per catalog region", () => {
    renderMap({});
    expect(screen.getAllByTestId(/^region-/)).toHaveLength(REGIONS.length);
  });

  it("shows the Free play button only when a sandbox handler is given", () => {
    renderMap({});
    expect(screen.queryByTestId("open-sandbox")).not.toBeInTheDocument();
  });

  it("the Free play button opens the sandbox", async () => {
    const user = userEvent.setup();
    const onOpenSandbox = vi.fn();
    renderMap({}, { onOpenSandbox });
    const btn = screen.getByRole("button", { name: "Free play" });
    expect(btn).toHaveAttribute("data-testid", "open-sandbox");
    await user.click(btn);
    expect(onOpenSandbox).toHaveBeenCalledTimes(1);
  });

  it("every station shows its jungle guide from the cast", () => {
    renderMap({});
    const guides: Record<string, string> = { number_meadow: "beaker", fact_forest: "rhythm", place_valley: "atlas", balance_bay: "pixel" };
    for (const [id, animal] of Object.entries(guides)) {
      const card = screen.getByTestId(`region-${id}`);
      expect(card.querySelector(`[data-testid="character"][data-animal="${animal}"]`)).not.toBeNull();
    }
  });

  it("the map starts on the first open station that is not finished", () => {
    expect(startStation({})).toBe("number_meadow");
    expect(
      startStation({
        // Every Banana Grove skill known, so the grove is finished.
        "number_sense.count": known,
        "number_sense.count_sequence": known, // counting in order: known
        "number_sense.cardinality": known,
        "number_sense.one_more_less": known, // one more and one less: known
        "number_sense.compare": known,
        "number_sense.compare_numerals": known, // comparing numerals: known
      }),
    ).toBe("hammock_hollow"); // the next station on the path
    expect(startStation({}, true)).toBe("number_meadow");
  });

  it("keeps Newton off the painting: he is the Jungle's host, his face beside its name", () => {
    renderMap({});
    expect(screen.getByTestId("journey").querySelector('[data-animal="newton"]')).toBeNull(); // not on the map itself
    const host = screen.getByTestId("jungle-host"); // the host beside the title
    expect(host.querySelector('[data-animal="newton"]')).not.toBeNull(); // is Newton
    expect(host.closest("h1")).toHaveTextContent("Mathlings Jungle"); // in the Jungle's title, like every land page's host
  });

  it("calm mode shows Zen the Sloth and holds the jungle still", () => {
    renderMap({}, { calmMode: true });
    expect(screen.getByTestId("calm-zen").querySelector('[data-animal="zen"]')).not.toBeNull();
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-still", "true");
  });

  it("shows Newton's pick as one glowing place, says it aloud, and starts the map there", () => { // proves Newton's pick is one glowing place, said aloud, and starts the map there
    renderMap({}, { pick: "hammock_hollow" }); // the shell's suggestion
    expect(screen.getAllByTestId("newtons-pick")).toHaveLength(1); // exactly one ring
    const station = screen.getByTestId("region-hammock_hollow"); // the suggested place
    expect(station).toHaveAttribute("data-picked", "true"); // marked
    expect(station).toHaveAttribute("aria-label", expect.stringContaining("Newton's pick")); // and said, not only shown
    expect(station).toHaveAttribute("data-focused", "true"); // the map starts on it
    expect(screen.getByTestId("region-number_meadow")).not.toHaveAttribute("aria-disabled"); // every other place stays open
  });

  it("shows no ring without a pick, and no counter or progress number on any station card", () => { // proves no ring and no progress number show without a pick
    renderMap({}); // no suggestion
    expect(screen.queryAllByTestId("newtons-pick")).toHaveLength(0); // nothing glows
    // Wave 0 (architecture §3.2): no "0/3", no "01", no percentages; a topic's own number ("Adding to 20") is its name.
    for (const card of screen.getAllByTestId(/^topic-/)) expect(card.textContent ?? "").not.toMatch(/\d+\s*\/\s*\d+|\b0\d\b|%/);
  });

  // Draws every card `cardWidth` px wide and every place 100 px wide with its left edge at 850 px, on a 1000 px
  // screen, then renders the map; returns each card's anchor. Restores the real measuring when done.
  function anchorsWith(cardWidth: number): string[] {
    const real = Element.prototype.getBoundingClientRect; // the real measure, put back after
    Element.prototype.getBoundingClientRect = function (this: Element) { // a fixed layout for the test
      const width = this.hasAttribute("data-anchor") ? cardWidth : 100; // a card, or the place it sits on
      return { left: 850, right: 850 + width, top: 0, bottom: 40, width, height: 40, x: 850, y: 0, toJSON: () => ({}) } as DOMRect; // its box
    };
    const realWidth = window.innerWidth; // the real screen width, put back after
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1000 }); // a 1000 px screen
    try {
      const { unmount } = render(<WorldMapView mastery={{}} onStartRegion={vi.fn()} onOpenCollection={vi.fn()} onOpenSettings={vi.fn()} />); // the map, measured on first paint
      const anchors = [...document.querySelectorAll("[data-anchor]")].map((c) => c.getAttribute("data-anchor") ?? ""); // each card's anchor
      unmount(); // clear it for the next layout
      return anchors;
    } finally {
      Element.prototype.getBoundingClientRect = real; // real measuring again
      Object.defineProperty(window, "innerWidth", { configurable: true, value: realWidth }); // real width again
    }
  }

  it("centres a card over its guide when it fits on screen, and pins it to the outer side only when it would not", () => { // proves the measured card anchor
    expect(new Set(anchorsWith(100))).toEqual(new Set(["middle"])); // a 100 px card over a guide centred at 900 px ends at 950: every card centres
    const pinned = anchorsWith(200).filter((a) => a !== "middle"); // a 200 px card would end at 1000 px, past the 8 px margin
    expect(pinned.length).toBeGreaterThan(0); // so the places near a side are pinned
  });
});
