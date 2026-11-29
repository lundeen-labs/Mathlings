import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import FactRecall from "./FactRecall";
import { CONTENT } from "../content/index";

const item = (id: string) => CONTENT.find((a) => a.id === id)!;

describe("FactRecall in each place's look", () => {
  it("keeps every key a named button at least 56 px, dressed as the place's things", () => {
    render(<FactRecall activity={item("reef:kelp_forest:fact:13-10")} reducedMotion onAnswer={vi.fn()} />);
    for (const d of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const key = screen.getByRole("button", { name: String(d) });
      expect(key).toHaveAttribute("data-look", "bubble");
      expect(Number.parseInt(key.style.width, 10)).toBeGreaterThanOrEqual(56);
      expect(key).toHaveTextContent(String(d)); // the numeral is the value; the bubble is decoration
    }
    expect(screen.getByTestId("answer-display")).toHaveAttribute("data-look", "bubble");
  });
});
