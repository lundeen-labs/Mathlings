import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
    expect(screen.getByTestId("world-key-summary")).toHaveTextContent("3 subjects, 14 lands and 64 areas; 5 areas can be played now."); // the headline numbers
    const total = screen.getByTestId("world-key-total-Whole World"); // the total row
    expect(total).toHaveTextContent("Whole World (3 subjects)"); // the subjects count
    expect(total.querySelectorAll("td")[0]).toHaveTextContent("14"); // lands
    expect(total.querySelectorAll("td")[1]).toHaveTextContent("64"); // areas
    expect(total.querySelectorAll("td")[2]).toHaveTextContent("5"); // playable now: the Jungle's five live places
    expect(screen.getByTestId("world-key-subject-Reading").querySelectorAll("td")[1]).toHaveTextContent("16"); // reading areas
    expect(screen.getByTestId("world-key-land-Mathlings Jungle").querySelectorAll("td")[3].textContent).toMatch(/^\d+%$/); // a whole percentage
    for (const head of screen.getAllByRole("columnheader").slice(1)) expect(head).toHaveAttribute("title"); // every column says how it is counted
  });

  it("renders the backup-reminder copy", () => {
    render(<ParentArea onExport={vi.fn()} onRestoreFile={vi.fn()} onBack={vi.fn()} />);
    expect(screen.getByText(/this file is your backup/i)).toBeInTheDocument();
  });

  it("explains Newton's pick in one sentence when the shell gives a reason", () => { // the pick reason shows as one sentence
    const reason = "Newton suggests Lily Pond, because making ten is ready to learn next. Score 70% (50% ready to learn, 30% due for review, 20% a change of place)."; // the sentence mastery/pick.ts writes
    render(<ParentArea onExport={vi.fn()} onRestoreFile={vi.fn()} onBack={vi.fn()} pickReason={reason} />); // with a pick
    expect(screen.getByTestId("newtons-pick-reason")).toHaveTextContent(reason); // shown as written
  });
});
