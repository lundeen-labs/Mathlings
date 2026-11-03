import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import JournalView from "./JournalView";
import { LANDS } from "./lands";
import { nextBeat, storyState } from "./progress";
import { StoryMoment } from "./StoryMoment";

describe("StoryMoment", () => {
  it("speaks the prologue, focuses the answer, and goes to the place it asks for", async () => {
    const user = userEvent.setup();
    const beat = nextBeat({ pKnown: {} }, new Set());
    if (!beat) throw new Error("a fresh child has the prologue due");
    const onDone = vi.fn();
    render(<StoryMoment beat={beat} onDone={onDone} reducedMotion />);
    expect(screen.getByRole("dialog")).toHaveTextContent("Hello, explorer! I'm Newton.");
    expect(screen.getByTestId("story-go")).toHaveFocus();
    await user.click(screen.getByTestId("story-go"));
    expect(onDone).toHaveBeenCalledWith(beat, true);
  });

  it("can be put off with Later, which never sends the child anywhere", async () => {
    const user = userEvent.setup();
    const beat = nextBeat({ pKnown: {} }, new Set());
    if (!beat) throw new Error("prologue due");
    const onDone = vi.fn();
    render(<StoryMoment beat={beat} onDone={onDone} reducedMotion />);
    await user.click(screen.getByTestId("story-later"));
    expect(onDone).toHaveBeenCalledWith(beat, false);
  });
});

describe("JournalView", () => {
  it("opens on the current land, stamps helped places, and keeps facts for friends not met yet", () => {
    const pKnown = Object.fromEntries(LANDS[0].places[0].skills.map((s) => [s, 0.99]));
    render(<JournalView story={storyState({ pKnown })} onBack={vi.fn()} reducedMotion />);
    expect(screen.getByTestId("journal-land-jungle")).toBeInTheDocument();
    expect(screen.getByTestId("journal-count")).toHaveTextContent("1 stamp, 0 souvenirs");
    expect(screen.getByTestId("journal-place-number_meadow")).toHaveAttribute("data-state", "helped");
    expect(screen.getByTestId("journal-place-number_meadow")).toHaveTextContent("Stamp!");
    expect(screen.getByTestId("journal-place-number_meadow")).toHaveTextContent(LANDS[0].places[0].guide.fact);
    const charted = LANDS[0].places.find((p) => p.charted); // a Jungle area still being designed: its friend is not met yet
    if (!charted) throw new Error("the Jungle has a charted area");
    expect(screen.getByTestId(`journal-place-${charted.id}`)).not.toHaveTextContent(charted.guide.fact);
  });

  it("shows every live place open, with no padlock: an unearned souvenir is a dashed not-yet mark", () => {
    render(<JournalView story={storyState({ pKnown: {} })} onBack={vi.fn()} reducedMotion />);
    for (const place of LANDS[0].places.filter((p) => !p.charted)) {
      const card = screen.getByTestId(`journal-place-${place.id}`);
      expect(card, place.id).toHaveAttribute("data-state", "open");
      expect(card, place.id).toHaveTextContent("Helping now");
      expect(card, place.id).toHaveTextContent(place.guide.fact); // every friend can be met from the start
    }
    expect(screen.getByTestId("journal-souvenir-jungle").querySelector('[data-shape="not-yet"]')).not.toBeNull();
    expect(screen.getByTestId("journal")).not.toHaveTextContent(/not yet|locked/i);
  });

  it("shows a land still being built as coming soon, with the paintbrush sign", async () => {
    const user = userEvent.setup();
    render(<JournalView story={storyState({ pKnown: {} })} onBack={vi.fn()} reducedMotion />);
    while (!screen.queryByTestId("journal-tab-reef")) await user.click(screen.getByTestId("journal-next-land")); // walk the ▶ arrow to the Reef
    expect(screen.getByTestId("journal-land-reef")).toHaveTextContent("Coming soon");
    expect(screen.getByTestId("journal-place-shell_beach")).toHaveAttribute("data-state", "charted");
    expect(screen.getByTestId("journal-tab-reef").querySelector('[data-testid="paintbrush"]')).not.toBeNull(); // being painted, never locked
  });
});
