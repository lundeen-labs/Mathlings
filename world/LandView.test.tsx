// A land's page and its signposts: the header and globe, the host's being-painted line, area cards that are
// not buttons while the land is painted, and every land's arrows in the right number, order and words.
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { storyState } from "../story/progress";
import { signpostsOf, WORLD_LANDS } from "./graph";
import LandView from "./LandView";
import { Signposts } from "./Signposts";

const story = storyState({ pKnown: {} }); // a child with nothing mastered

/** Draw a land's page. Returns its handlers. */
function renderLand(landId: string) {
  const handlers = { onOpenWorld: vi.fn(), onGo: vi.fn<(to: string) => void>(), onStartArea: vi.fn<(id: string) => void>() }; // records taps
  render(<LandView landId={landId} story={story} mastery={{}} {...handlers} reducedMotion />); // the page, still
  return handlers; // for the tap tests
}

describe("LandView", () => {
  it("has a slim header: the globe, the land's name and its subject", async () => {
    const { onOpenWorld } = renderLand("reef");
    expect(screen.getByRole("heading", { name: "Coral Reef" })).toBeInTheDocument(); // the land's name
    expect(screen.getByTestId("land-subject")).toHaveAttribute("data-subject", "math"); // its subject badge
    await userEvent.setup().click(screen.getByRole("button", { name: "World map" })); // the globe
    expect(onOpenWorld).toHaveBeenCalledTimes(1); // opens the World map
  });

  it("has the host say the land is being painted, and its cards are not buttons", () => {
    renderLand("waterfall");
    expect(screen.getByTestId("land-host")).toHaveTextContent("Newton is still painting this land!"); // Echo's line
    const card = screen.getByTestId("area-rhyme_rocks"); // the first area
    expect(card.tagName).not.toBe("BUTTON"); // not tappable while painted
    expect(card).toHaveTextContent("Rhyme Rocks"); // its name
    expect(card).toHaveTextContent("READING · Rhymes"); // its topic card
    expect(card).toHaveAttribute("data-dot", "ring"); // not started
  });

  it("takes a signpost: the arrow hands its destination to the shell", async () => {
    const { onGo } = renderLand("reef");
    await userEvent.setup().click(screen.getByRole("button", { name: "Go east to Mathlings Jungle. Math. Seven places." })); // the Reef's east arrow
    expect(onGo).toHaveBeenCalledWith("jungle"); // back to the Jungle
  });
});

describe("Signposts", () => {
  it("draws every land's arrows, clockwise from north, with the design's counts", () => {
    for (const land of WORLD_LANDS) {
      const { unmount } = render(
        <div className="relative">
          <Signposts landId={land.id} onGo={vi.fn()} reducedMotion /> {/* one land's arrows */}
        </div>,
      );
      const drawn = screen.queryAllByTestId(/^signpost-/); // the arrows in focus order
      expect(drawn.map((el) => el.getAttribute("data-dir")), land.id).toEqual(signpostsOf(land.id).map((s) => s.dir)); // clockwise from north
      expect(drawn.map((el) => el.getAttribute("data-testid")), land.id).toEqual(signpostsOf(land.id).map((s) => `signpost-${s.to}`)); // to the right neighbours
      unmount(); // next land
    }
  });

  it("labels the Jungle's arrows in words and stands each on its edge", () => {
    render(
      <div className="relative">
        <Signposts landId="jungle" onGo={vi.fn()} reducedMotion /> {/* the Jungle's four arrows */}
      </div>,
    );
    expect(screen.getByTestId("signpost-waterfall")).toHaveAccessibleName("Go east to Word Waterfall. Reading. Six places."); // world-design §4 example
    expect(screen.getByTestId("signpost-sky").closest("[data-edge]")).toHaveAttribute("data-edge", "top"); // north at the top
    expect(screen.getByTestId("signpost-grove").closest("[data-edge]")).toHaveAttribute("data-edge", "bottom"); // south at the bottom
    expect(screen.getByTestId("signpost-reef").closest("[data-edge]")).toHaveAttribute("data-edge", "left"); // west on the left
  });

  it("puts Sky Isles' rocket at the top and the way back down at Starlit Space's bottom", () => {
    const { unmount } = render(<Signposts landId="sky" onGo={vi.fn()} reducedMotion />); // Sky Isles
    expect(screen.getByTestId("signpost-space")).toHaveAttribute("data-dir", "up"); // the Star Rocket pad
    unmount(); // next
    render(<Signposts landId="space" onGo={vi.fn()} reducedMotion />); // Starlit Space
    expect(screen.getByTestId("signpost-sky").closest("[data-edge]")).toHaveAttribute("data-edge", "bottom"); // down at the bottom
  });
});
