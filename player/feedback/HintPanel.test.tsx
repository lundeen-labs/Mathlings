import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HintPanel } from "./HintPanel";
import type { ResolvedHint } from "../../content/hintLibrary";

const nudge: ResolvedHint = {
  step: "nudge",
  speech: "Look at the ten-frame.",
  caption: "Look at the ten-frame and the number you need.",
  icon: "👀",
};

const worked: ResolvedHint = {
  step: "worked",
  speech: "Watch, then you try.",
  caption: "Filled 7 cells. Now you try!",
  icon: "📝",
  workedExample: {
    steps: ["Start at the top-left cell.", "Count to 7.", "Now you try."],
  },
};

describe("HintPanel", () => {
  it("renders the caption, icon, and a replay control", () => {
    render(<HintPanel hint={nudge} audioEnabled onReplay={() => {}} />);
    const panel = screen.getByTestId("hint-panel");
    expect(panel).toHaveAttribute("role", "status");
    expect(panel).toHaveAttribute("data-hint-step", "nudge");
    expect(screen.getByText(nudge.caption)).toBeInTheDocument();
    expect(screen.getByText("👀")).toBeInTheDocument();
    expect(screen.getByLabelText("Hear the hint")).toBeInTheDocument();
  });

  it("hides the replay control when no replay handler is wired (audio off)", () => {
    render(<HintPanel hint={nudge} audioEnabled={false} />);
    expect(screen.queryByLabelText("Hear the hint")).not.toBeInTheDocument();
  });

  it("calls onReplay when the replay button is pressed", () => {
    const onReplay = vi.fn();
    render(<HintPanel hint={nudge} audioEnabled={false} onReplay={onReplay} />);
    fireEvent.click(screen.getByLabelText("Hear the hint"));
    expect(onReplay).toHaveBeenCalledTimes(1);
  });

  it("renders the worked-example steps as an ordered list", () => {
    render(<HintPanel hint={worked} audioEnabled={false} />);
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "worked");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(worked.workedExample!.steps.length);
    expect(items[items.length - 1]).toHaveTextContent("Now you try");
  });

  it("does not render a list for non-worked rungs", () => {
    render(<HintPanel hint={nudge} audioEnabled={false} />);
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("auto-speaks the hint speech on mount when audio is enabled", () => {
    const onSpeak = vi.fn();
    render(<HintPanel hint={nudge} audioEnabled onSpeak={onSpeak} />);
    expect(onSpeak).toHaveBeenCalledWith(nudge.speech);
  });

  it("does not auto-speak when audio is disabled", () => {
    const onSpeak = vi.fn();
    render(<HintPanel hint={nudge} audioEnabled={false} onSpeak={onSpeak} />);
    expect(onSpeak).not.toHaveBeenCalled();
  });
});
