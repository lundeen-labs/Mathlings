import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import LevelBanner from "./LevelBanner";
import type { SessionProgress } from "./session";

const progress = (over: Partial<SessionProgress> = {}): SessionProgress => ({
  level: 3,
  inLevel: 2,
  roundSize: 5,
  challenge: false,
  endless: true,
  tier: 4,
  ...over,
});

describe("LevelBanner", () => {
  it("shows the level and an accessible progress track with a text equivalent", () => {
    render(<LevelBanner progress={progress()} levelUp={null} />);
    expect(screen.getByTestId("level-number")).toHaveTextContent("Level 3");
    const track = screen.getByRole("progressbar");
    expect(track).toHaveAttribute("aria-valuenow", "2");
    expect(track).toHaveAttribute("aria-valuemax", "5");
    expect(track).toHaveAttribute("aria-valuetext", "2 of 5 done");
    expect(screen.queryByTestId("level-up")).toBeNull();
    expect(screen.queryByTestId("level-challenge")).toBeNull();
  });

  it("announces a finished level in a polite status line", () => {
    render(<LevelBanner progress={progress({ level: 4, inLevel: 0 })} levelUp={4} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Level 4! You finished level 3.");
  });

  it("labels challenge levels in words, not colour alone", () => {
    render(<LevelBanner progress={progress({ level: 5, challenge: true })} levelUp={null} />);
    expect(screen.getByTestId("level-challenge")).toHaveTextContent("Challenge level");
  });
});
