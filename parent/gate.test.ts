import { describe, it, expect } from "vitest";
import { makeGateChallenge, checkGate } from "./gate";

describe("makeGateChallenge", () => {
  it("is deterministic with an injected rng and answer === a * b", () => {
    // rng() = 0 → both operands take the minimum (3). 3 × 3 = 9.
    const c = makeGateChallenge(() => 0);
    expect(c.question).toBe("What is 3 × 3?");
    expect(c.answer).toBe(9);
  });

  it("maps a near-1 rng to the maximum operands (9 × 9 = 81)", () => {
    const c = makeGateChallenge(() => 0.999);
    expect(c.question).toBe("What is 9 × 9?");
    expect(c.answer).toBe(81);
  });

  it("keeps question text and answer consistent for a mixed rng", () => {
    // First call (a): 0.0 → 3. Second call (b): 0.5 → 3 + floor(0.5*7)=3+3=6. 3 × 6 = 18.
    const seq = [0.0, 0.5];
    let i = 0;
    const c = makeGateChallenge(() => seq[i++]);
    expect(c.question).toBe("What is 3 × 6?");
    expect(c.answer).toBe(18);
  });
});

describe("checkGate", () => {
  const challenge = makeGateChallenge(() => 0); // answer 9

  it("is true on the exact answer string", () => {
    expect(checkGate(challenge, "9")).toBe(true);
  });

  it("is true with surrounding spaces (trimmed)", () => {
    expect(checkGate(challenge, "  9  ")).toBe(true);
  });

  it("is false on a wrong number", () => {
    expect(checkGate(challenge, "8")).toBe(false);
  });

  it("is false on empty / non-numeric input", () => {
    expect(checkGate(challenge, "")).toBe(false);
    expect(checkGate(challenge, "abc")).toBe(false);
  });
});
