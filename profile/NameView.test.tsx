// The name screen: a valid name saves cleaned, each refusal shows its sentence and saves nothing,
// Skip skips, and the privacy sentence is always there.
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NameView, { NAME_PRIVACY_TEXT } from "./NameView";
import { NAME_PROBLEM_TEXT, type NameProblem } from "./profile";

/** Render the screen with spy callbacks. Returns the spies. */
function setup() {
  const onSave = vi.fn(); // called on a valid save
  const onSkip = vi.fn(); // called on Skip
  render(<NameView onSave={onSave} onSkip={onSkip} />); // the screen
  return { onSave, onSkip }; // for assertions
}

/** Type a name and press Save. Input: the text to type. */
function typeAndSave(text: string): void {
  fireEvent.change(screen.getByTestId("name-input"), { target: { value: text } }); // type it
  fireEvent.click(screen.getByTestId("name-save")); // press Save
}

describe("NameView", () => {
  it("saves the cleaned name with no recording", () => {
    const { onSave } = setup(); // the screen
    typeAndSave("   Ana    Sofia "); // messy spacing
    expect(onSave).toHaveBeenCalledWith("Ana Sofia", null); // cleaned, and no recording kept
  });

  it.each<[string, NameProblem]>([
    ["  ", "empty"], // nothing typed
    ["A".repeat(21), "too-long"], // over 20 characters
    ["Mia2", "characters"], // a digit
    ["--", "no-letters"], // punctuation only
    ["Shit", "not-allowed"], // a blocked word
  ])("refuses %j and shows the '%s' sentence", (text, problem) => {
    const { onSave } = setup(); // the screen
    typeAndSave(text); // try it
    expect(screen.getByTestId("name-problem")).toHaveTextContent(NAME_PROBLEM_TEXT[problem]); // the matching sentence
    expect(screen.getByTestId("name-input")).toHaveAttribute("aria-invalid", "true"); // the field is marked wrong
    expect(onSave).not.toHaveBeenCalled(); // nothing saved
  });

  it("clears the refusal once a valid name is saved", () => {
    const { onSave } = setup(); // the screen
    typeAndSave("Mia2"); // refused first
    typeAndSave("Mia"); // then fixed
    expect(screen.getByTestId("name-problem").textContent?.trim()).toBe(""); // the sentence is gone (only the markup's spaces stay)
    expect(onSave).toHaveBeenCalledWith("Mia", null); // and the name saved
  });

  it("skips without saving", () => {
    const { onSave, onSkip } = setup(); // the screen
    fireEvent.click(screen.getByTestId("name-skip")); // press Skip
    expect(onSkip).toHaveBeenCalledTimes(1); // skipped
    expect(onSave).not.toHaveBeenCalled(); // nothing saved
  });

  it("says plainly that the name stays on this device, and keeps it out of saved entries", () => {
    setup(); // the screen
    expect(screen.getByTestId("name-privacy")).toHaveTextContent(NAME_PRIVACY_TEXT); // the privacy sentence
    expect(screen.getByTestId("name-input")).toHaveAttribute("autocomplete", "off"); // the browser does not remember it
    expect(screen.getByTestId("name-input")).not.toHaveAttribute("name"); // no form field name to land in a URL
  });
});
