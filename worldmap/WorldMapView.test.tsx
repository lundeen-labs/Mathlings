import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WorldMapView from "./WorldMapView";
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
  it("shows '1 / 3' for Number Meadow when only number_sense.count is mastered", () => {
    renderMap({
      "number_sense.count": known,
      "number_sense.cardinality": unknown,
      "number_sense.compare": unknown,
    });
    const card = screen.getByTestId("region-number_meadow");
    expect(within(card).getByText("1 / 3")).toBeInTheDocument();
    expect(card).toHaveTextContent(/Number Meadow/);
  });

  it("tapping an open region card calls onStartRegion with that region id once", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({});
    await user.click(screen.getByTestId("region-number_meadow"));
    expect(onStartRegion).toHaveBeenCalledTimes(1);
    expect(onStartRegion).toHaveBeenCalledWith("number_meadow");
  });

  it("a locked region shows a lock and what to finish first, and tapping it explains instead of opening a dead end", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({});
    const forest = screen.getByTestId("region-fact_forest");
    expect(forest).toHaveAttribute("aria-disabled", "true");
    expect(forest).toHaveAccessibleName("Fact Forest, locked: finish Number Meadow first");
    expect(screen.getByTestId("lock-badge-fact_forest")).toHaveTextContent("After Number Meadow");
    expect(screen.queryByTestId("lock-badge-number_meadow")).not.toBeInTheDocument();
    await user.click(forest);
    expect(onStartRegion).not.toHaveBeenCalled();
    expect(screen.getByTestId("locked-notice")).toHaveTextContent(
      "Fact Forest opens when you finish Number Meadow. Keep going!",
    );
  });

  it("a region opens once its prerequisite is mastered, and the grown-up bypass opens everything", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({
      "number_sense.count": known,
      "number_sense.cardinality": known,
    });
    await user.click(screen.getByTestId("region-fact_forest"));
    expect(onStartRegion).toHaveBeenCalledWith("fact_forest");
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
    expect(collection).toHaveAccessibleName(/collection/i);
    await user.click(collection);
    expect(onOpenCollection).toHaveBeenCalledTimes(1);

    const settings = screen.getByTestId("open-settings");
    expect(settings).toHaveAccessibleName(/grown|settings/i);
    await user.click(settings);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it("empty mastery shows '0 / N' for every region", () => {
    renderMap({});
    for (const region of REGIONS) {
      const card = screen.getByTestId(`region-${region.id}`);
      expect(within(card).getByText(`0 / ${region.skills.length}`)).toBeInTheDocument();
    }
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
});
