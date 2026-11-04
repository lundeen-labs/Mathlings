import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CONTENT } from "../content/index"; // every item: which skills have something to play
import { LANDS, livePlaces } from "../story/lands"; // the Jungle's live places
import { newtonsPick } from "../world/pick"; // Newton's pick, as the shell will hand it in
import ParentArea from "./ParentArea";

describe("ParentArea", () => {
  it("calls onExport when the Export button is pressed", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    render(<ParentArea onExport={onExport} onRestoreFile={vi.fn()} onBack={vi.fn()} />);

    await user.click(screen.getByTestId("export-btn"));

    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it("calls onRestoreFile with the chosen file", async () => {
    const user = userEvent.setup();
    const onRestoreFile = vi.fn<(f: File) => void>();
    render(<ParentArea onExport={vi.fn()} onRestoreFile={onRestoreFile} onBack={vi.fn()} />);

    const file = new File(['{"version":1}'], "mathlings-backup.json", {
      type: "application/json",
    });
    await user.upload(screen.getByTestId("restore-input"), file);

    expect(onRestoreFile).toHaveBeenCalledTimes(1);
    expect(onRestoreFile).toHaveBeenCalledWith(file);
  });

  it("calls onBack when the Back button is pressed", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<ParentArea onExport={vi.fn()} onRestoreFile={vi.fn()} onBack={onBack} />);

    await user.click(screen.getByTestId("parent-back"));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("shows the World key: 3 subjects, 14 lands, 64 areas, each column explained", () => {
    render(<ParentArea onExport={vi.fn()} onRestoreFile={vi.fn()} onBack={vi.fn()} mastered={new Set(["number_sense.count"])} />); // one skill mastered
    // Playable now: the Jungle's live places with at least one activity (4 to 6 while Wave 1a's
    // families ship; Jaguar Rocks and Hammock Hollow count once their first items do).
    const withItems = new Set(CONTENT.flatMap((c) => c.skills)); // the skills some item trains
    const playable = livePlaces(LANDS[0]).filter((p) => p.skills.some((s) => withItems.has(s))).length;
    expect(playable).toBeGreaterThanOrEqual(4);
    expect(screen.getByTestId("world-key-summary")).toHaveTextContent(`3 subjects, 14 lands and 64 areas; ${playable} areas can be played now.`); // the headline numbers
    const total = screen.getByTestId("world-key-total-Whole World"); // the total row
    expect(total).toHaveTextContent("Whole World (3 subjects)"); // the subjects count
    expect(total.querySelectorAll("td")[0]).toHaveTextContent("14"); // lands
    expect(total.querySelectorAll("td")[1]).toHaveTextContent("64"); // areas
    expect(total.querySelectorAll("td")[2]).toHaveTextContent(String(playable)); // playable now
    expect(screen.getByTestId("world-key-subject-Reading").querySelectorAll("td")[1]).toHaveTextContent("16"); // reading areas
    expect(screen.getByTestId("world-key-land-Mathlings Jungle").querySelectorAll("td")[3].textContent).toMatch(/^\d+%$/); // a whole percentage
    for (const head of screen.getAllByRole("columnheader").slice(1)) expect(head).toHaveAttribute("title"); // every column says how it is counted
  });

  it("shows Newton's pick with its reason in one sentence, and that every place stays open", () => {
    const pick = newtonsPick({}, { lastSeenAt: {}, now: 0 }, []); // a fresh profile: Banana Grove
    expect(pick).not.toBeNull();
    render(<ParentArea onExport={vi.fn()} onRestoreFile={vi.fn()} onBack={vi.fn()} pick={pick} />);
    const section = screen.getByTestId("newtons-pick");
    expect(section).toHaveAttribute("data-region", "number_meadow");
    expect(screen.getByRole("heading", { name: "Newton's suggestion" })).toBeInTheDocument();
    expect(screen.getByTestId("pick-reason")).toHaveTextContent(/^Newton suggests Banana Grove because your child is ready for counting\.$/);
    expect(section).toHaveTextContent("Every place stays open");
  });

  it("shows no suggestion when there is no pick", () => {
    render(<ParentArea onExport={vi.fn()} onRestoreFile={vi.fn()} onBack={vi.fn()} pick={null} />);
    expect(screen.queryByTestId("newtons-pick")).toBeNull();
  });

  it("renders the backup-reminder copy", () => {
    render(<ParentArea onExport={vi.fn()} onRestoreFile={vi.fn()} onBack={vi.fn()} />);
    expect(screen.getByText(/this file is your backup/i)).toBeInTheDocument();
  });
});
