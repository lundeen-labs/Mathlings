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

  it("renders the backup-reminder copy", () => {
    render(<ParentArea onExport={vi.fn()} onRestoreFile={vi.fn()} onBack={vi.fn()} />);
    expect(screen.getByText(/this file is your backup/i)).toBeInTheDocument();
  });
});
