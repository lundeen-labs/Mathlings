import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ClockContext, createManualClock } from "../game/characters/clock";
import userEvent from "@testing-library/user-event";
import WorldMapView, { CHIP_GAP, type ChipSpot, chipsShown, FOCUS_GROW, chipBox, chipFontPx, chipMaxWidth, guideBox, placeBubble, placeChips, startStation, TAP_HOLD_MAX_MS } from "./WorldMapView";
import { mapLines, offerLine, spokenLabel, stationLabel, tapLine, welcomeLine } from "./mapLines";
import { hasSomethingToPlay } from "../world/pick";
import { REGIONS } from "../rewards/catalog";
import type { MasteryState } from "../mastery/select";
import { MASTERY_THRESHOLD } from "../core/constants";
import { BANNED_CHILD_WORDS } from "../story/terms";
import { narrationDurationMs, speakText } from "../audio/narration";

// Newton's lines are checked without a speech engine: speakText is recorded, and a test sets whether a
// recorded clip exists (narrationDurationMs returns its length, or null for a line still in the ledger).
vi.mock("../audio/narration", async (load) => ({
  ...(await load<typeof import("../audio/narration")>()),
  speakText: vi.fn(async () => {}),
  narrationDurationMs: vi.fn(() => null),
}));

const known = { pKnown: MASTERY_THRESHOLD }; // exactly at threshold => mastered
const unknown = { pKnown: 0.2 };

beforeEach(() => {
  vi.mocked(speakText).mockClear();
  vi.mocked(narrationDurationMs).mockReset();
  vi.mocked(narrationDurationMs).mockReturnValue(null);
});

function renderMap(mastery: MasteryState, overrides = {}) {
  const props = {
    mastery,
    onStartRegion: vi.fn<(id: string) => void>(),
    onOpenCollection: vi.fn(),
    onOpenSettings: vi.fn(),
    ...overrides,
  };
  const view = render(<WorldMapView {...props} />);
  return { ...props, ...view };
}

describe("WorldMapView", () => {
  it("each place says its subject and topic on a chip above its guide, and shows no progress counter", () => {
    renderMap({ "number_sense.count": known, "number_sense.cardinality": unknown, "number_sense.compare": unknown });
    const card = screen.getByTestId("region-number_meadow");
    const topic = screen.getByTestId("topic-number_meadow"); // the chip over the guide's head
    expect(topic).toHaveTextContent("Math"); // the subject pill
    expect(topic).toHaveTextContent("Counting"); // the topic
    expect(topic).not.toHaveTextContent("Banana Grove"); // the name is spoken, not printed over the scenery
    expect(card).toHaveAccessibleName("Banana Grove. Math, counting."); // the label's spoken form (architecture §3.1)
    expect(card).toHaveTextContent(/with Beaker/); // the guide is still described
    expect(within(card).queryByRole("progressbar")).toBeNull(); // no "1 / 3" counter
    expect(card).not.toHaveTextContent(/\d+ \/ \d+/); // no counter text of any kind
  });

  it("shows all six Jungle places, each chip read from its place's subject and topic, each name in its spoken form", () => {
    renderMap({});
    const want: Record<string, string> = {
      number_meadow: "Banana Grove. Math, counting.",
      fact_forest: "Lily Pond. Math, adding to 20.",
      place_valley: "Tower Cliffs. Math, tens and ones.", // "&" is said "and"
      balance_bay: "Seesaw River. Math, equal sides.",
      jaguar_rocks: "Jaguar Rocks. Math, more and less.", // the interim topic (contract D1)
      hammock_hollow: "Hammock Hollow. Math, adding and taking away.",
    };
    expect(screen.getAllByTestId(/^region-/).map((el) => el.getAttribute("data-testid"))).toEqual(REGIONS.map((r) => `region-${r.id}`)); // in map order
    for (const region of REGIONS) {
      expect(screen.getByTestId(`region-${region.id}`), region.id).toHaveAccessibleName(want[region.id]);
      const label = stationLabel(region.id); // the place's own subject word and topic
      expect(screen.getByTestId(`topic-${region.id}`), region.id).toHaveTextContent(`${label.subject}${label.topic}`);
    }
    expect(screen.getByTestId("region-jaguar_rocks")).toHaveTextContent(/with Sage/); // its guide is described
    expect(screen.getByTestId("region-hammock_hollow")).toHaveTextContent(/with Zen/);
  });

  it("draws each chip as the subject pill (picture and MATH) and the topic, 16-20 px, on a 70% ink plate", () => {
    renderMap({});
    for (const region of REGIONS) {
      const chip = screen.getByTestId(`topic-${region.id}`);
      const pill = screen.getByTestId(`subject-${region.id}`); // the small subject pill
      expect(chip.contains(pill), region.id).toBe(true);
      expect(pill.querySelector('svg[data-icon="blocks"]'), region.id).not.toBeNull(); // the subject's picture, never colour alone
      expect(pill, region.id).toHaveTextContent("Math"); // the word, drawn in capitals
      expect(pill.className, region.id).toContain("uppercase");
      expect(chip.className, region.id).toContain("bg-jg-ink/70"); // the 70% ink plate
      const size = Number.parseFloat(chip.style.fontSize); // the topic's size in px
      expect(size, region.id).toBeGreaterThanOrEqual(16);
      expect(size, region.id).toBeLessThanOrEqual(20);
      expect(Number.parseFloat(chip.style.maxWidth), region.id).toBeGreaterThan(0); // a bounded width
    }
  });

  it("in calm mode a chip shows only on the focused station, so the scenery is clear", () => {
    renderMap({}, { calmMode: true, suggested: "fact_forest" });
    for (const region of REGIONS) {
      const hidden = region.id !== "fact_forest"; // Newton is at his pick, the focused station
      expect(screen.getByTestId(`topic-${region.id}`), region.id).toHaveAttribute("data-calm-hidden", hidden ? "true" : "false");
    }
    fireEvent.focus(screen.getByTestId("region-place_valley")); // the child tabs to Tower Cliffs
    expect(screen.getByTestId("topic-place_valley")).toHaveAttribute("data-calm-hidden", "false");
    expect(screen.getByTestId("topic-fact_forest")).toHaveAttribute("data-calm-hidden", "true");
  });

  it("tapping an open region card calls onStartRegion with that region id once", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({});
    await user.click(screen.getByTestId("region-number_meadow"));
    expect(onStartRegion).toHaveBeenCalledTimes(1);
    expect(onStartRegion).toHaveBeenCalledWith("number_meadow");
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

  it("every place is open, even with nothing mastered: no lock marks, and every tap plays", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}); // no mastery at all
    for (const region of REGIONS) {
      const station = screen.getByTestId(`region-${region.id}`);
      expect(station, region.id).not.toHaveAttribute("aria-disabled"); // nothing is locked
      expect(station, region.id).not.toHaveAttribute("data-locked");
      expect(station, region.id).not.toHaveAccessibleName(/locked|practise more/i);
      await user.click(station);
      expect(onStartRegion, region.id).toHaveBeenLastCalledWith(region.id); // opens straight away
    }
    expect(onStartRegion).toHaveBeenCalledTimes(REGIONS.length);
    expect(screen.queryByTestId("locked-notice")).toBeNull(); // no "opens after more practice" notice
  });

  it("shows no numerals on the map apart from the topics, whatever the learner has mastered", () => {
    renderMap({ "number_sense.count": known, "number_sense.cardinality": known, "number_sense.compare": known }, { reducedMotion: true });
    const map = screen.getByTestId("world-map").cloneNode(true) as HTMLElement;
    for (const topic of map.querySelectorAll('[data-testid^="topic-"]')) topic.remove(); // "Adding to 20" names a topic, not a count
    expect(map.textContent).not.toMatch(/\d/);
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
    expect(screen.getByTestId("map-host").querySelector('[data-animal="newton"]')).not.toBeNull();
  });

  it("Newton starts at the first station, in trail order, that is not finished", () => {
    expect(startStation({})).toBe("number_meadow");
    expect(
      startStation({
        "number_sense.count": known,
        "number_sense.cardinality": known,
        "number_sense.compare": known,
      }),
    ).toBe("number_meadow"); // counting on from any number is a Banana Grove skill too, still to learn
    expect(
      startStation({
        "number_sense.count": known,
        "number_sense.count_sequence": known,
        "number_sense.cardinality": known,
        "number_sense.compare": known,
      }),
    ).toBe("fact_forest");
    const all = Object.fromEntries(REGIONS.flatMap((r) => r.skills).map((s) => [s, known]));
    expect(startStation(all)).toBe(REGIONS[0].id); // everything finished: back at the first station
  });

  it("Newton hops along the trail to the station the child points at, then greets them", () => {
    const clock = createManualClock(0);
    render(
      <ClockContext.Provider value={clock}>
        <WorldMapView mastery={{}} suggested={null} onStartRegion={vi.fn()} onOpenCollection={vi.fn()} onOpenSettings={vi.fn()} />
      </ClockContext.Provider>,
    );
    const host = screen.getByTestId("map-host");
    expect(host).toHaveAttribute("data-station", "number_meadow");
    act(() => {
      for (let t = 0; t < 4000; t += 50) clock.advance(50); // the walk in from the trail's start
    });
    const before = host.style.left;
    fireEvent.mouseEnter(screen.getByTestId("region-place_valley"));
    expect(host).toHaveAttribute("data-station", "place_valley");
    expect(host).toHaveAttribute("data-walking", "true");
    act(() => clock.advance(300));
    const midway = host.style.left;
    expect(midway).not.toBe(before);
    act(() => {
      for (let t = 0; t < 3000; t += 50) clock.advance(50);
    });
    expect(host).toHaveAttribute("data-walking", "false");
    expect(host.querySelector('[data-testid="character"]')).toHaveAttribute("data-state", "welcome");
    expect(host.style.left).not.toBe(midway);
  });

  it("with reduced motion Newton is at the chosen station at once, no walk", () => {
    const clock = createManualClock(0);
    render(
      <ClockContext.Provider value={clock}>
        <WorldMapView mastery={{}} reducedMotion onStartRegion={vi.fn()} onOpenCollection={vi.fn()} onOpenSettings={vi.fn()} />
      </ClockContext.Provider>,
    );
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-still", "true");
    const host = screen.getByTestId("map-host");
    const before = host.style.left;
    fireEvent.focus(screen.getByTestId("region-balance_bay"));
    expect(host).toHaveAttribute("data-walking", "false");
    expect(host).toHaveAttribute("data-station", "balance_bay");
    expect(host.style.left).not.toBe(before);
  });

  it("calm mode shows Zen the Sloth and holds the jungle still", () => {
    renderMap({}, { calmMode: true });
    expect(screen.getByTestId("calm-zen").querySelector('[data-animal="zen"]')).not.toBeNull();
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-still", "true");
  });

  it("shows a buddy without a picture as its name, never a made-up drawing", () => {
    renderMap({}, { buddy: { src: "", name: "Peeka" } });
    const buddy = screen.getByTestId("map-buddy");
    expect(buddy).toHaveAttribute("data-name-card", "true");
    expect(buddy).toHaveTextContent("Peeka");
    expect(buddy.tagName).not.toBe("IMG");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Peeka, your buddy");
  });

  it("shows a buddy with a picture as its picture", () => {
    renderMap({}, { buddy: { src: "/sprites/beaker/idle_01.webp", name: "Tally" } });
    expect(screen.getByTestId("map-buddy").tagName).toBe("IMG");
    expect(screen.getByAltText("Tally, your buddy")).toBeInTheDocument();
  });
});

describe("WorldMapView: Newton's pick", () => {
  it("walks Newton to the suggested station, marks it, and offers it once he is there", () => {
    renderMap({}, { suggested: "place_valley", reducedMotion: true, audioEnabled: true });
    expect(screen.getByTestId("map-host")).toHaveAttribute("data-station", "place_valley"); // he stands at the pick
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-suggested", "place_valley");
    expect(screen.getByTestId("region-place_valley")).toHaveAttribute("data-suggested", "true");
    expect(screen.getByTestId("region-place_valley")).toHaveAccessibleDescription(/Newton suggests this place\./);
    for (const r of REGIONS.filter((x) => x.id !== "place_valley")) expect(screen.getByTestId(`region-${r.id}`)).toHaveAttribute("data-suggested", "false");
    expect(screen.getByTestId("map-voice")).toHaveTextContent("Want to visit Tower Cliffs?"); // announced to a screen reader
    expect(screen.getByTestId("map-offer")).toHaveTextContent("Want to visit Tower Cliffs?"); // and drawn over Newton
    expect(speakText).toHaveBeenCalledWith("Want to visit Tower Cliffs?", "newton"); // and said aloud
    expect(speakText).toHaveBeenCalledTimes(1);
  });

  it("under reduced motion or calm mode marks the pick with a still ring, otherwise with a glowing leaf trail", () => {
    const first = renderMap({}, { suggested: "fact_forest", reducedMotion: true });
    expect(screen.getByTestId("pick-ring")).toHaveAttribute("data-region", "fact_forest");
    expect(screen.queryByTestId("pick-trail")).toBeNull();
    expect(screen.getByTestId("pick-ring").querySelector("animate")).toBeNull(); // nothing moves
    first.unmount();
    const calm = renderMap({}, { suggested: "fact_forest", calmMode: true });
    expect(screen.getByTestId("pick-ring")).toBeInTheDocument();
    calm.unmount();
    renderMap({}, { suggested: "fact_forest" });
    const trail = screen.getByTestId("pick-trail");
    expect(trail).toHaveAttribute("data-region", "fact_forest");
    expect(trail.querySelectorAll("ellipse").length).toBeGreaterThan(3); // the leaves
    expect(trail.querySelector("animate")).not.toBeNull(); // they glow
  });

  it("offers only after Newton has walked to his pick", () => {
    const clock = createManualClock(0);
    render(
      <ClockContext.Provider value={clock}>
        <WorldMapView mastery={{}} suggested="balance_bay" onStartRegion={vi.fn()} onOpenCollection={vi.fn()} onOpenSettings={vi.fn()} />
      </ClockContext.Provider>,
    );
    expect(screen.getByTestId("map-host")).toHaveAttribute("data-walking", "true"); // walking in from the trail's start
    expect(screen.getByTestId("map-voice")).toHaveTextContent("");
    act(() => {
      for (let t = 0; t < 5000; t += 50) clock.advance(50);
    });
    expect(screen.getByTestId("map-voice")).toHaveTextContent("Want to visit Seesaw River?");
  });

  it("works out a pick from mastery alone when the shell gives none: a fresh map suggests Banana Grove", () => {
    renderMap({}, { reducedMotion: true });
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-suggested", "number_meadow");
    expect(screen.getByTestId("map-voice")).toHaveTextContent("Want to visit Banana Grove?");
  });

  it("shows no suggestion when the shell says there is none", () => {
    renderMap({}, { suggested: null, reducedMotion: true, audioEnabled: true });
    expect(screen.queryByTestId("pick-ring")).toBeNull();
    expect(screen.getByTestId("map-voice")).toHaveTextContent("");
    expect(speakText).not.toHaveBeenCalled();
  });

  it("waits to offer while another voice has the floor, then offers", () => {
    const view = renderMap({}, { suggested: "number_meadow", reducedMotion: true, offerWait: true });
    expect(screen.getByTestId("map-voice")).toHaveTextContent("");
    view.rerender(<WorldMapView mastery={{}} suggested="number_meadow" reducedMotion offerWait={false} onStartRegion={vi.fn()} onOpenCollection={vi.fn()} onOpenSettings={vi.fn()} />);
    expect(screen.getByTestId("map-voice")).toHaveTextContent("Want to visit Banana Grove?");
  });

  it("stays quiet while the map is inert under a story moment", async () => {
    const props = { mastery: {}, suggested: "number_meadow", reducedMotion: true, onStartRegion: vi.fn(), onOpenCollection: vi.fn(), onOpenSettings: vi.fn() };
    const view = render(
      <div inert>
        <WorldMapView {...props} />
      </div>,
    );
    expect(screen.getByTestId("map-voice")).toHaveTextContent("");
    view.rerender(
      <div inert={false}>
        <WorldMapView {...props} />
      </div>,
    );
    await waitFor(() => expect(screen.getByTestId("map-voice")).toHaveTextContent("Want to visit Banana Grove?"));
  });

  it("gives every chosen place the same welcome, the pick or not, and never says not ready", async () => {
    const user = userEvent.setup();
    for (const id of ["number_meadow", "place_valley"]) {
      const view = renderMap({}, { suggested: "number_meadow", reducedMotion: true, audioEnabled: true });
      vi.mocked(speakText).mockClear();
      await user.click(screen.getByTestId(`region-${id}`));
      const name = REGIONS.find((r) => r.id === id)?.name;
      expect(screen.getByTestId("map-voice")).toHaveTextContent(`Let's explore ${name}!`);
      const said = vi.mocked(speakText).mock.calls.map(([text]) => text);
      expect(said, id).toEqual([`${name}. Math, ${id === "number_meadow" ? "counting" : "tens and ones"}. Let's explore ${name}!`]); // the label, then the welcome
      expect(said.join(" "), id).not.toMatch(/not ready|first|locked/i);
      for (const w of BANNED_CHILD_WORDS) expect(said.join(" ").toLowerCase(), id).not.toMatch(new RegExp(`\\b${w}\\b`));
      expect(view.onStartRegion, id).toHaveBeenCalledWith(id); // no clip yet: it opens at once
      view.unmount();
    }
  });

  it("with the tap line's clip recorded, holds the start while Newton says it; a second tap goes at once", () => {
    vi.useFakeTimers();
    try {
      vi.mocked(narrationDurationMs).mockReturnValue(2500); // the clip lasts 2.5 s at the playing speed
      const { onStartRegion } = renderMap({}, { suggested: "number_meadow", reducedMotion: true, audioEnabled: true });
      fireEvent.click(screen.getByTestId("region-fact_forest"));
      expect(onStartRegion).not.toHaveBeenCalled(); // Newton is talking
      act(() => vi.advanceTimersByTime(2499));
      expect(onStartRegion).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));
      expect(onStartRegion).toHaveBeenCalledWith("fact_forest");
      expect(onStartRegion).toHaveBeenCalledTimes(1);

      onStartRegion.mockClear();
      fireEvent.click(screen.getByTestId("region-place_valley")); // the next tap holds again
      fireEvent.click(screen.getByTestId("region-place_valley")); // a second tap: go now
      expect(onStartRegion).toHaveBeenCalledWith("place_valley");
      act(() => vi.advanceTimersByTime(TAP_HOLD_MAX_MS));
      expect(onStartRegion).toHaveBeenCalledTimes(1); // and only once

      vi.mocked(narrationDurationMs).mockReturnValue(60_000); // an overlong clip is cut short
      onStartRegion.mockClear();
      fireEvent.click(screen.getByTestId("region-balance_bay"));
      act(() => vi.advanceTimersByTime(TAP_HOLD_MAX_MS));
      expect(onStartRegion).toHaveBeenCalledWith("balance_bay");
    } finally {
      vi.useRealTimers();
    }
  });

  it("with sound off a tap opens the place at once and says nothing", async () => {
    vi.mocked(narrationDurationMs).mockReturnValue(2500);
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}, { reducedMotion: true });
    await user.click(screen.getByTestId("region-hammock_hollow"));
    expect(onStartRegion).toHaveBeenCalledWith("hammock_hollow");
    expect(speakText).not.toHaveBeenCalled();
  });

  it("putting keyboard focus back on the station the child came from does not pull Newton off his pick", () => {
    renderMap({}, { suggested: "fact_forest", returnTo: "number_meadow", reducedMotion: true });
    expect(document.activeElement).toBe(screen.getByTestId("region-number_meadow")); // focus is back where the child was
    expect(screen.getByTestId("map-host")).toHaveAttribute("data-station", "fact_forest"); // Newton waits at the pick
    expect(screen.getByTestId("map-voice")).toHaveTextContent("Want to visit Lily Pond?");
  });
});

describe("the label chip's size", () => {
  it("sets the topic at 16 to 20 px, growing with the guide", () => {
    expect(chipFontPx(56)).toBe(16); // a phone's smallest guide
    expect(chipFontPx(100)).toBe(16);
    expect(chipFontPx(129)).toBe(19);
    expect(chipFontPx(137)).toBe(20); // a 1280 x 800 laptop
    expect(chipFontPx(320)).toBe(20); // never past 20
  });

  it("is at most 1.6 times the guide's width on tablets and laptops", () => {
    for (const guide of [129, 137, 177, 200]) {
      for (const r of REGIONS) {
        const { topic } = stationLabel(r.id);
        expect(chipMaxWidth(guide, topic, chipFontPx(guide)), `${guide} ${r.id}`).toBe(Math.round(guide * 1.6));
      }
    }
  });

  it("on a phone's small guide still leaves room for the pill and topic in two lines at 16 px", () => {
    const guide = 56; // 1.6 x is 90 px
    expect(chipMaxWidth(guide, "Counting", 16)).toBeLessThanOrEqual(Math.round(guide * 1.6) + 6); // a short topic needs about 90 px (68 px of words, measured, plus padding)
    const long = chipMaxWidth(guide, "Adding & Taking Away", 16); // "Taking Away" alone is about 95 px at 16 px
    expect(long).toBeGreaterThan(90);
    // The best two-line split measured in Chromium at 16 px: the pill (about 54 px) and "Adding" (53.9 px) over
    // "& Taking Away" (about 112 px), so the widest line is about 113 px, plus 20 px of padding and border.
    expect(long).toBeGreaterThanOrEqual(113 + 20);
    expect(long).toBeLessThan(200);
  });
});

describe("placeChips: the collision nudge", () => {
  const spot = (id: string, x: number, feetY: number, w = 100, h = 30, guide = 80): ChipSpot => ({ id, x, feetY, guide, w, h });
  const bounds = { x0: 0, y0: 0, x1: 1000, y1: 800 };
  const meet = (a: { x0: number; y0: number; x1: number; y1: number }, b: typeof a) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);

  it("leaves a chip over its guide's head when nothing is in its way", () => {
    const offsets = placeChips([spot("a", 200, 400), spot("b", 700, 400)], { bounds, hard: [], soft: [] });
    expect(offsets).toEqual({ a: { dx: 0, dy: 0, clear: true }, b: { dx: 0, dy: 0, clear: true } });
    const box = chipBox(spot("a", 200, 400), offsets.a);
    expect(box.y1).toBeCloseTo(400 - 80 * FOCUS_GROW - CHIP_GAP, 9); // just above the head, even when it grows on focus
    expect((box.x0 + box.x1) / 2).toBe(200); // centred on the guide
  });

  it("nudges a chip clear of another chip and of every guide, keeping part of it over its own guide", () => {
    const spots = [spot("a", 400, 400), spot("b", 450, 400, 100, 30, 40)]; // b's chip rests on a's chip
    const offsets = placeChips(spots, { bounds, hard: [], soft: [] });
    const a = chipBox(spots[0], offsets.a);
    const b = chipBox(spots[1], offsets.b);
    expect(meet(a, b)).toBe(false); // the chips never overlap
    for (const s of spots) for (const chip of [a, b]) expect(meet(chip, guideBox(s))).toBe(false); // nor cover a guide
    const own = guideBox(spots[1]);
    expect(Math.min(b.x1, own.x1) - Math.max(b.x0, own.x0)).toBeGreaterThanOrEqual(12); // still reads as b's label
  });

  it("never nudges a chip onto the path or water, though its resting spot may lie over them", () => {
    const resting = spot("a", 500, 400); // its chip rests at x 450-550, y 286-316
    const water = { x0: 0, y0: 0, x1: 1000, y1: 320 }; // water over the whole top of the map, the resting spot included
    expect(placeChips([resting], { bounds, hard: [], soft: [water] })).toEqual({ a: { dx: 0, dy: 0, clear: true } }); // the designed spot stays
    const title = { x0: 440, y0: 280, x1: 520, y1: 320 }; // the title over the resting spot: the chip must move
    const path = { x0: 0, y0: 0, x1: 470, y1: 400 }; // and the path along the left
    const offsets = placeChips([resting], { bounds, hard: [title], soft: [path] });
    const box = chipBox(resting, offsets.a);
    expect(offsets.a).not.toEqual({ dx: 0, dy: 0 });
    expect(meet(box, title)).toBe(false); // clear of the title
    expect(meet(box, path)).toBe(false); // and never onto the path
    expect(offsets.a.dx).toBeGreaterThan(0); // so it went right
    expect(offsets.a.dy).toBeLessThanOrEqual(0); // never down onto its own guide
  });

  it("would rather lie over water than cover a button: covering a guide, chip or button outweighs the painting", () => {
    const s = spot("a", 500, 400); // rests at x 450-550, y 286-316
    const arrow = { x0: 440, y0: 250, x1: 560, y1: 320 }; // a signpost over the resting spot and above it
    const water = { x0: 0, y0: 0, x1: 1000, y1: 800 }; // water everywhere else
    const placed = placeChips([s], { bounds, hard: [arrow], soft: [water] });
    expect(placed.a.clear).toBe(true); // clear of the arrow
    expect(meet(chipBox(s, placed.a), arrow)).toBe(false);
  });

  it("drops a chip beside its guide's head when up and sideways are blocked, never onto its own guide", () => {
    const s = spot("a", 500, 400, 100, 30, 80); // the guide spans x 460-540, y 320-412
    const ceiling = { x0: 0, y0: 0, x1: 1000, y1: 318 }; // the title band right down to the guide's head
    const placed = placeChips([s], { bounds, hard: [ceiling], soft: [] });
    expect(placed.a.clear).toBe(true);
    expect(placed.a.dy).toBeGreaterThan(0); // it went down, beside the head
    const box = chipBox(s, placed.a);
    expect(meet(box, guideBox(s))).toBe(false); // and stands beside its guide, not on it
    expect(Math.min(Math.abs(box.x1 - 460), Math.abs(box.x0 - 540))).toBeLessThanOrEqual(12); // right next to it
  });

  it("places Newton's bubble over his head where it is clear, and says so when it is not", () => {
    const station = spot("a", 200, 400);
    const newton = spot("newton", 600, 400, 220, 40, 80); // Newton at his stop, the bubble's size
    const open = placeBubble(newton, [station], { a: { dx: 0, dy: 0 } }, { bounds, hard: [], soft: [] });
    expect(open).toEqual({ dx: 0, dy: 0, clear: true }); // straight over his head
    const crowded = placeBubble(newton, [station], { a: { dx: 0, dy: 0 } }, { bounds: { x0: 380, y0: 270, x1: 820, y1: 800 }, hard: [{ x0: 0, y0: 0, x1: 1000, y1: 316 }], soft: [] });
    expect(crowded.clear).toBe(false); // nowhere clear: the map leaves it undrawn
  });

  it("shows a chip only where it found a clear spot, none in calm mode, and the focused one always", () => {
    const spots = [spot("a", 200, 400), spot("b", 600, 400)];
    const field = { bounds, hard: [], soft: [] };
    const placements = { a: { dx: 0, dy: 0, clear: true }, b: { dx: 0, dy: 0, clear: false } };
    const plain = chipsShown(spots, field, placements, null, false);
    expect(plain.a.shown).toBe(true);
    expect(plain.b.shown).toBe(false); // crowded: hidden, its name is still spoken
    const calm = chipsShown(spots, field, placements, "a", true);
    expect(calm.a.shown).toBe(true); // the focused station
    expect(calm.b.shown).toBe(false); // calm mode keeps the scenery clear
  });

  it("places a crowded focused chip on its own, clear of every guide, and hides a chip it would cover", () => {
    const a = spot("a", 500, 400, 120, 30, 80);
    const b = spot("b", 560, 400, 120, 30, 40); // b's chip rests over a's
    const field = { bounds, hard: [], soft: [] };
    const placements = placeChips([a, b], field);
    const shown = chipsShown([a, b], field, { ...placements, b: { ...placements.b, clear: false } }, "b", false); // b is focused and was crowded
    expect(shown.b.shown).toBe(true); // the focused chip always shows
    const bBox = chipBox(b, shown.b);
    for (const g of [guideBox(a), guideBox(b)]) expect(meet(bBox, g)).toBe(false); // and covers no guide
    expect(shown.a.shown).toBe(!meet(chipBox(a, shown.a), bBox)); // a shows only if b does not cover it
  });

  it("keeps a chip on screen near the map's edge", () => {
    const offsets = placeChips([spot("edge", 30, 400, 120)], { bounds, hard: [], soft: [] });
    const box = chipBox(spot("edge", 30, 400, 120), offsets.edge);
    expect(box.x0).toBeGreaterThanOrEqual(0);
    expect(offsets.edge.dx).toBeGreaterThan(0); // moved in from the left edge
  });

  it("takes the spot that covers least when nothing is clear, and leaves unmeasured chips alone", () => {
    const crowded = [spot("a", 100, 190, 200, 60), spot("b", 100, 190, 200, 60)]; // the same spot on a screen with no room to move
    const offsets = placeChips(crowded, { bounds: { x0: 0, y0: 0, x1: 200, y1: 200 }, hard: [], soft: [] });
    expect(offsets.a).toEqual({ dx: 0, dy: 0, clear: true }); // the first placed keeps its spot
    expect(offsets.b.clear).toBe(false); // the second gets the spot that covers least, and says it is not clear
    expect(placeChips([spot("z", 100, 100, 0, 0)], { bounds, hard: [], soft: [] })).toEqual({ z: { dx: 0, dy: 0, clear: true } });
  });
});

describe("mapLines: what the Jungle map says", () => {
  it("speaks each station's label, then the same welcome, in Newton's voice", () => {
    expect(spokenLabel("number_meadow")).toBe("Banana Grove. Math, counting."); // architecture §3.1's own example
    expect(welcomeLine("place_valley")).toBe("Let's explore Tower Cliffs!"); // §3.3's own example
    expect(offerLine("fact_forest")).toBe("Want to visit Lily Pond?");
    for (const r of REGIONS) expect(tapLine(r.id), r.id).toBe(`${spokenLabel(r.id)} ${welcomeLine(r.id)}`);
  });

  it("lists every station's tap line and the offer of every station Newton can suggest, each once", () => {
    const lines = mapLines();
    const texts = lines.map((l) => l.text);
    expect(new Set(texts).size).toBe(texts.length); // no line twice
    for (const l of lines) expect(l.speaker, l.text).toBe("newton");
    for (const r of REGIONS) {
      expect(texts, r.id).toContain(tapLine(r.id)); // every station can be tapped
      expect(texts.includes(offerLine(r.id)), r.id).toBe(hasSomethingToPlay(r)); // an offer only where there is something to play
    }
  });

  it("keeps every sentence short and kind: 14 words at most, no banned words, never not ready", () => {
    for (const { text } of mapLines()) {
      for (const sentence of text.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(14);
      for (const w of BANNED_CHILD_WORDS) expect(text.toLowerCase(), text).not.toMatch(new RegExp(`\\b${w}\\b`));
      expect(text, text).not.toMatch(/not ready|locked|first finish/i);
    }
  });
});
