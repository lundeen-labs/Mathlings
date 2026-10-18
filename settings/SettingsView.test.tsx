import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SettingsView from "./SettingsView";
import { DEFAULT_SETTINGS, type Settings } from "./settings";

function renderView(overrides: Partial<Settings> = {}) {
  const settings: Settings = { ...DEFAULT_SETTINGS, ...overrides };
  const onChange = vi.fn<(next: Settings) => void>();
  const onBack = vi.fn<() => void>();
  render(<SettingsView settings={settings} onChange={onChange} onBack={onBack} />);
  return { settings, onChange, onBack };
}

describe("SettingsView", () => {
  it("offers Play animations only on a device that asks for less motion", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(next: Settings) => void>();
    const { unmount } = render(<SettingsView settings={DEFAULT_SETTINGS} onChange={onChange} onBack={vi.fn()} />);
    expect(screen.queryByTestId("toggle-play-motion")).not.toBeInTheDocument();
    unmount();
    render(<SettingsView settings={DEFAULT_SETTINGS} onChange={onChange} onBack={vi.fn()} deviceReducesMotion />);
    await user.click(screen.getByTestId("toggle-play-motion"));
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, playMotion: true });
  });

  it("reflects aria-checked from props", () => {
    renderView({ calmMode: true, reducedMotion: false, audio: true, bypassLocks: false });
    expect(screen.getByTestId("toggle-calm")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("toggle-reduced-motion")).toHaveAttribute("aria-checked", "false");
    expect(screen.getByTestId("toggle-audio")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("toggle-bypass-locks")).toHaveAttribute("aria-checked", "false");
  });

  it("toggling Calm mode calls onChange with calmMode flipped", async () => {
    const user = userEvent.setup();
    const { onChange } = renderView({ calmMode: false });
    await user.click(screen.getByTestId("toggle-calm"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, calmMode: true });
  });

  it("toggling Reduce motion calls onChange with reducedMotion flipped", async () => {
    const user = userEvent.setup();
    const { onChange } = renderView({ reducedMotion: false });
    await user.click(screen.getByTestId("toggle-reduced-motion"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, reducedMotion: true });
  });

  it("toggling Sound calls onChange with audio flipped", async () => {
    const user = userEvent.setup();
    // audio defaults true; flipping should produce audio: false.
    const { onChange } = renderView({ audio: true });
    await user.click(screen.getByTestId("toggle-audio"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, audio: false });
  });

  it("toggling Bypass locks calls onChange with bypassLocks flipped", async () => {
    const user = userEvent.setup();
    const { onChange } = renderView({ bypassLocks: false });
    await user.click(screen.getByTestId("toggle-bypass-locks"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, bypassLocks: true });
  });

  it("flips only the targeted field, preserving the others", async () => {
    const user = userEvent.setup();
    const { onChange } = renderView({ calmMode: true, reducedMotion: true, audio: false, bypassLocks: false });
    await user.click(screen.getByTestId("toggle-audio"));
    expect(onChange).toHaveBeenCalledWith({ calmMode: true, reducedMotion: true, audio: true, bypassLocks: false, placementDone: false, playMotion: false });
  });

  it("Back/Done calls onBack", async () => {
    const user = userEvent.setup();
    const { onBack } = renderView();
    const back = screen.getByTestId("settings-back");
    expect(back).toHaveAccessibleName(/back|done/i);
    await user.click(back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("shows visible labels for each control", () => {
    renderView();
    expect(screen.getByText("Calm mode")).toBeInTheDocument();
    expect(screen.getByText("Reduce motion")).toBeInTheDocument();
    expect(screen.getByText("Sound")).toBeInTheDocument();
    expect(screen.getByText("Unlock all worlds")).toBeInTheDocument();
  });

  it("hides the Sound toggle when sound is unavailable (audio feature off)", () => {
    const onChange = vi.fn<(next: Settings) => void>();
    render(
      <SettingsView settings={DEFAULT_SETTINGS} onChange={onChange} onBack={() => {}} soundAvailable={false} />,
    );
    expect(screen.queryByTestId("toggle-audio")).not.toBeInTheDocument();
    expect(screen.getByTestId("toggle-calm")).toBeInTheDocument();
  });
});
