import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ParentalGate from "./ParentalGate";

/** Read the rendered "What is a × b?" prompt and return the correct product string. */
function correctAnswerFromDom(): string {
  const text = screen.getByTestId("parental-gate").textContent ?? "";
  const m = text.match(/What is (\d+) × (\d+)\?/);
  if (!m) throw new Error(`gate question not found in: ${text}`);
  return String(Number(m[1]) * Number(m[2]));
}

describe("ParentalGate", () => {
  it("calls onPass when the correct answer is submitted", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    const onCancel = vi.fn();
    render(<ParentalGate onPass={onPass} onCancel={onCancel} />);

    await user.type(screen.getByTestId("gate-input"), correctAnswerFromDom());
    await user.click(screen.getByTestId("gate-submit"));

    expect(onPass).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.queryByTestId("gate-error")).toBeNull();
  });

  it("does NOT call onPass on a wrong answer and shows a retry message", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    const onCancel = vi.fn();
    render(<ParentalGate onPass={onPass} onCancel={onCancel} />);

    const wrong = String(Number(correctAnswerFromDom()) + 1);
    await user.type(screen.getByTestId("gate-input"), wrong);
    await user.click(screen.getByTestId("gate-submit"));

    expect(onPass).not.toHaveBeenCalled();
    const err = screen.getByTestId("gate-error");
    expect(err).toBeInTheDocument();
    expect(err).toHaveAttribute("aria-live", "polite");
  });

  it("recovers: a wrong attempt then the correct answer calls onPass", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    render(<ParentalGate onPass={onPass} onCancel={vi.fn()} />);

    const correct = correctAnswerFromDom();
    const input = screen.getByTestId("gate-input");

    await user.type(input, String(Number(correct) + 1));
    await user.click(screen.getByTestId("gate-submit"));
    expect(onPass).not.toHaveBeenCalled();

    // Challenge is kept the same after a miss; input is cleared, so retype the right answer.
    await user.type(input, correct);
    await user.click(screen.getByTestId("gate-submit"));
    expect(onPass).toHaveBeenCalledTimes(1);
  });

  it("calls onCancel when Cancel is pressed", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ParentalGate onPass={vi.fn()} onCancel={onCancel} />);

    await user.click(screen.getByTestId("gate-cancel"));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
