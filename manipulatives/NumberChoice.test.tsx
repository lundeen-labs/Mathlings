import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NumberChoice from "./NumberChoice";

/** NumberChoice with its value held, as TenFrame holds it. */
function Held({
  max = 10 as 10 | 20,
  onChange = vi.fn(),
  disabled = false,
  onChoose,
}: { max?: 10 | 20; onChange?: (n: number) => void; disabled?: boolean; onChoose?: (n: number, via: "pointer" | "key") => void }) {
  const [value, setValue] = useState<number | null>(null);
  return (
    <NumberChoice
      max={max}
      value={value}
      legend="How many fireflies?"
      disabled={disabled}
      onChange={(n) => {
        setValue(n);
        onChange(n);
      }}
      onChoose={onChoose}
    />
  );
}

describe("NumberChoice", () => {
  it("is one radio group named by its question, with the numerals 1 to max in order", () => {
    render(<Held />);
    const group = screen.getByRole("group", { name: "How many fireflies?" });
    expect(group).toBeInTheDocument();
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.getAttribute("value"))).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
    for (const r of radios) expect(r).not.toBeChecked();
    // every radio shares one name, so the group is a single Tab stop and arrows move inside it
    expect(new Set(radios.map((r) => r.getAttribute("name"))).size).toBe(1);
  });

  it("offers 1 to 20 when asked", () => {
    render(<Held max={20} />);
    expect(screen.getAllByRole("radio")).toHaveLength(20);
    expect(screen.getByRole("radio", { name: "20" })).toBeInTheDocument();
  });

  it("chooses a numeral by tap and by keyboard, and shows the choice by more than colour", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Held onChange={onChange} />);
    await user.click(screen.getByText("7"));
    expect(onChange).toHaveBeenLastCalledWith(7);
    expect(screen.getByRole("radio", { name: "7" })).toBeChecked();
    const tile = screen.getByTestId("number-choice-7");
    expect(tile).toHaveAttribute("data-chosen", "true");
    expect(tile).toHaveTextContent("✓"); // a check mark, not only a colour
    expect(tile.style.borderWidth).toBe("5px"); // and a thicker border
    // keyboard: focus a radio and press Space
    screen.getByRole("radio", { name: "3" }).focus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(screen.getByRole("radio", { name: "3" })).toBeChecked();
    expect(screen.getByTestId("number-choice-7")).not.toHaveAttribute("data-chosen");
  });

  it("gives every numeral a target of at least 56 px", () => {
    render(<Held />);
    for (let n = 1; n <= 10; n++) {
      const tile = screen.getByTestId(`number-choice-${n}`);
      expect(Number.parseInt(tile.style.width, 10)).toBeGreaterThanOrEqual(56);
      expect(Number.parseInt(tile.style.height, 10)).toBeGreaterThanOrEqual(56);
    }
  });

  it("draws the keyboard focus ring: no inline shadow on any tile overrides the ring's class", async () => {
    const user = userEvent.setup();
    render(<Held />);
    await user.click(screen.getByText("4")); // a chosen tile and unchosen ones
    for (let n = 1; n <= 10; n++) {
      const tile = screen.getByTestId(`number-choice-${n}`);
      expect(tile.style.boxShadow, `tile ${n}`).toBe("");
      expect(tile.className, `tile ${n}`).toContain("has-[:focus-visible]:shadow-[0_0_0_8px_var(--color-jg-ink)]");
      expect(tile.className, `tile ${n}`).toContain("has-[:focus-visible]:outline-white");
    }
    // the unchosen tiles keep their resting lip, as a class
    expect(screen.getByTestId("number-choice-3").className).toContain("shadow-[0_4px_0_var(--color-jg-ink)]");
    expect(screen.getByTestId("number-choice-4").className).not.toContain(" shadow-[0_4px_0");
  });

  it("takes no choice while disabled", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onChoose = vi.fn();
    render(<Held onChange={onChange} onChoose={onChoose} disabled />);
    for (const r of screen.getAllByRole("radio")) expect(r).toBeDisabled();
    await user.click(screen.getByText("4"));
    expect(onChange).not.toHaveBeenCalled();
    expect(onChoose).not.toHaveBeenCalled();
  });

  it("says how each choice was made: the tile pressed is a pointer choice; arrows, Space and an assistive click are key choices", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onChoose = vi.fn();
    render(<Held onChange={onChange} onChoose={onChoose} />);
    await user.click(screen.getByText("7")); // a tap on the tile
    expect(onChoose).toHaveBeenLastCalledWith(7, "pointer");
    await user.keyboard("{ArrowRight}"); // the radio group's arrows move the choice
    expect(onChoose).toHaveBeenLastCalledWith(8, "key");
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(onChoose).toHaveBeenLastCalledWith(6, "key");
    screen.getByRole("radio", { name: "3" }).focus();
    await user.keyboard(" "); // Space on a focused numeral
    expect(onChoose).toHaveBeenLastCalledWith(3, "key");
    fireEvent.click(screen.getByRole("radio", { name: "9" })); // a click with no press first (a screen reader's)
    expect(onChoose).toHaveBeenLastCalledWith(9, "key");
    await user.click(screen.getByText("2")); // a tap again
    expect(onChoose).toHaveBeenLastCalledWith(2, "pointer");
    expect(onChange.mock.calls.map(([n]) => n)).toEqual(onChoose.mock.calls.map(([n]) => n)); // every choice is still a change
  });

  it("a press on one tile that ends as another's change (a keyboard move in between) is not a pointer choice", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(<Held onChoose={onChoose} />);
    fireEvent.pointerDown(screen.getByTestId("number-choice-5")); // pressed, but not released on it
    screen.getByRole("radio", { name: "4" }).focus();
    await user.keyboard(" ");
    expect(onChoose).toHaveBeenLastCalledWith(4, "key");
  });
});
