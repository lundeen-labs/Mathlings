import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { ClockContext, createManualClock } from "../game/characters/clock";
import userEvent from "@testing-library/user-event";
import WorldMapView, { startStation, stationLabel } from "./WorldMapView";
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

  it("shows all six Jungle places, each card read from its place's subject and topic", () => {
    renderMap({});
    const want: Record<string, string> = {
      number_meadow: "Banana Grove: Math, Counting",
      fact_forest: "Lily Pond: Math, Adding to 20",
      place_valley: "Tower Cliffs: Math, Tens & Ones",
      balance_bay: "Seesaw River: Math, Equal Sides",
      jaguar_rocks: "Jaguar Rocks: Math, More & Less", // the interim topic (contract D1)
      hammock_hollow: "Hammock Hollow: Math, Adding & Taking Away",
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
    renderMap({ "number_sense.count": known, "number_sense.cardinality": known, "number_sense.compare": known });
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
        <WorldMapView mastery={{}} onStartRegion={vi.fn()} onOpenCollection={vi.fn()} onOpenSettings={vi.fn()} />
      </ClockContext.Provider>,
    );
    const host = screen.getByTestId("map-host");
    expect(host).toHaveAttribute("data-station", "number_meadow");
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
});
