import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CollectionView from "./CollectionView";
import { FRIENDS } from "./friends";

describe("CollectionView (Jungle Friends)", () => {
  it("shows all ten jungle animals, met or not", () => {
    render(<CollectionView owned={new Set()} onBack={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Jungle Friends" })).toBeInTheDocument();
    expect(screen.getAllByTestId(/^friend-/)).toHaveLength(10);
    for (const f of FRIENDS) expect(screen.getByTestId(`friend-${f.animal}`)).toHaveAttribute("data-met", "false");
  });

  it("a mastered skill grows its friendships by a heart each, said in words as well as hearts", () => {
    render(<CollectionView owned={new Set(["tally"])} onBack={vi.fn()} />);
    const beaker = screen.getByTestId("friend-beaker");
    expect(beaker).toHaveAttribute("data-met", "true");
    expect(beaker).toHaveTextContent("Beaker the Monkey");
    expect(beaker).toHaveTextContent("1 of 4 friendship hearts"); // Banana Grove's four skills
    expect(beaker.querySelectorAll('svg[data-filled="true"]')).toHaveLength(1);
    expect(beaker.querySelectorAll('svg[data-filled="false"]')).toHaveLength(3);
    // Counting is a checkpoint (Newton), a first skill (Palette) and a skill (Journey).
    expect(screen.getByTestId("friend-newton")).toHaveTextContent("1 of 4 friendship hearts");
    expect(screen.getByTestId("friend-rhythm")).toHaveTextContent("Not met yet");
    expect(screen.getByTestId("friend-rhythm")).toHaveTextContent("Master making ten to meet Rhythm.");
  });

  it("grows Rhythm and Pixel with the Wave 1b skills: four Lily Pond hearts, three Seesaw River hearts", () => {
    render(<CollectionView owned={new Set(["onny", "hefty"])} onBack={vi.fn()} />);
    expect(screen.getByTestId("friend-rhythm")).toHaveTextContent("1 of 4 friendship hearts"); // counting on
    expect(screen.getByTestId("friend-pixel")).toHaveTextContent("1 of 3 friendship hearts"); // heavier and lighter
    expect(screen.getByTestId("friend-palette")).toHaveTextContent("Not met yet"); // neither is a place's first skill
  });

  it("counts the friends met", () => {
    render(<CollectionView owned={new Set(["tally"])} onBack={vi.fn()} />);
    // tally grows Newton, Beaker, Palette and Journey.
    expect(screen.getByTestId("collection-count")).toHaveTextContent("4 of 10 friends met");
  });

  it("tapping a friend makes them wave (a met friend celebrates)", async () => {
    const user = userEvent.setup();
    render(<CollectionView owned={new Set(["tally"])} onBack={vi.fn()} />);
    const beaker = screen.getByTestId("friend-beaker");
    await user.click(beaker);
    expect(beaker.querySelector('[data-testid="character"]')).toHaveAttribute("data-state", "celebrate2");
    const atlas = screen.getByTestId("friend-atlas");
    await user.click(atlas);
    expect(atlas.querySelector('[data-testid="character"]')).toHaveAttribute("data-state", "welcome");
  });

  it("calls onBack when the Back button is pressed", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<CollectionView owned={new Set()} onBack={onBack} />);
    await user.click(screen.getByTestId("collection-back"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
