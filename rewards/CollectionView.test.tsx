import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CollectionView from "./CollectionView";
import { MATHLINGS } from "./catalog";

describe("CollectionView", () => {
  it("reveals an owned Mathling and locks the rest", () => {
    render(<CollectionView owned={new Set(["tally"])} onBack={vi.fn()} />);

    const tally = screen.getByTestId("mathling-tally");
    expect(tally).toHaveAttribute("data-owned", "true");
    expect(tally).toHaveTextContent("Tally");
    expect(tally.getAttribute("aria-label")).toMatch(/Tally/);

    // Pick any Mathling that isn't owned.
    const locked = MATHLINGS.find((m) => m.id !== "tally")!;
    const lockedCard = screen.getByTestId(`mathling-${locked.id}`);
    expect(lockedCard).toHaveAttribute("data-owned", "false");
    expect(lockedCard.getAttribute("aria-label")).toMatch(/locked/i);
  });

  it("shows the collected count as 'N of total'", () => {
    render(<CollectionView owned={new Set(["tally"])} onBack={vi.fn()} />);
    const count = screen.getByTestId("collection-count");
    expect(count).toHaveTextContent(`1 of ${MATHLINGS.length}`);
  });

  it("calls onBack when the Back button is pressed", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<CollectionView owned={new Set()} onBack={onBack} />);

    await user.click(screen.getByTestId("collection-back"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("renders one card per Mathling regardless of owned set", () => {
    render(<CollectionView owned={new Set(["tally", "equa"])} onBack={vi.fn()} />);
    expect(screen.getAllByTestId(/^mathling-/)).toHaveLength(MATHLINGS.length);
    expect(MATHLINGS).toHaveLength(8);
  });
});
