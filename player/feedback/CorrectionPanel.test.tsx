import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CorrectionPanel } from "./CorrectionPanel";
import type { Correction } from "../../content/misconceptions";

const correction: Correction = {
  tag: "tenframe.off-by-one",
  speech: "So close! Let's count the dots one more time, together.",
  caption: "So close — let's recount the dots.",
  icon: "🔢",
  cpaHint: "stay",
};

describe("CorrectionPanel", () => {
  it("renders the caption and icon with role=status", () => {
    render(<CorrectionPanel correction={correction} audioEnabled={false} />);
    const panel = screen.getByRole("status");
    expect(panel).toHaveTextContent(correction.caption);
    expect(panel).toHaveTextContent(correction.icon);
  });

  it("shows a replay button labelled for the audio layer and calls onReplay", async () => {
    const onReplay = vi.fn();
    render(
      <CorrectionPanel correction={correction} audioEnabled onReplay={onReplay} />,
    );
    const btn = screen.getByRole("button", { name: "Hear it again" });
    await userEvent.click(btn);
    expect(onReplay).toHaveBeenCalledTimes(1);
  });

  it("speaks via onSpeak on mount when audioEnabled", () => {
    const onSpeak = vi.fn();
    render(
      <CorrectionPanel correction={correction} audioEnabled onSpeak={onSpeak} />,
    );
    expect(onSpeak).toHaveBeenCalledTimes(1);
    expect(onSpeak).toHaveBeenCalledWith(correction.speech);
  });

  it("does not speak when audio is disabled", () => {
    const onSpeak = vi.fn();
    render(
      <CorrectionPanel correction={correction} audioEnabled={false} onSpeak={onSpeak} />,
    );
    expect(onSpeak).not.toHaveBeenCalled();
  });
});
