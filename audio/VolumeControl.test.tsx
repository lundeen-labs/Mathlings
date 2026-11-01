import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SoundButton, VolumeControl } from "./VolumeControl";

describe("VolumeControl", () => {
  it("mutes and unmutes, keeping the level", async () => {
    const onChange = vi.fn(); // what the shell would save
    render(<VolumeControl on volume={0.6} onChange={onChange} />);
    await userEvent.click(screen.getByTestId("volume-mute")); // tap the speaker
    expect(onChange).toHaveBeenCalledWith({ on: false, volume: 0.6 }); // muted, level kept
  });

  it("steps quieter and louder", async () => {
    const onChange = vi.fn();
    render(<VolumeControl on volume={0.6} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Quieter" })); // one step down
    expect(onChange).toHaveBeenLastCalledWith({ on: true, volume: 0.4 });
    await userEvent.click(screen.getByRole("button", { name: "Louder" })); // one step up (from the props' 0.6)
    expect(onChange).toHaveBeenLastCalledWith({ on: true, volume: 0.8 });
  });

  it("disables quieter and louder while muted, and reports 0% to a screen reader", () => {
    render(<VolumeControl on={false} volume={0.6} onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Quieter" })).toBeDisabled(); // nothing to turn down
    expect(screen.getByRole("button", { name: "Louder" })).toBeDisabled(); // unmute first
    expect(screen.getByRole("button", { name: "Turn sound on" })).toHaveAttribute("aria-pressed", "true"); // pressed = muted
    expect(screen.getByLabelText("Volume")).toHaveAttribute("value", "0"); // the native meter
  });
});

describe("SoundButton", () => {
  it("opens the full control on tap and closes it again", async () => {
    render(<SoundButton on volume={0.6} onChange={vi.fn()} />);
    expect(screen.queryByTestId("volume-control")).toBeNull(); // closed: only the speaker shows
    await userEvent.click(screen.getByTestId("sound-button")); // open
    expect(screen.getByTestId("volume-control")).toBeInTheDocument(); // mute, quieter, bars, louder
    await userEvent.click(screen.getByTestId("sound-button")); // close
    expect(screen.queryByTestId("volume-control")).toBeNull();
  });
});
