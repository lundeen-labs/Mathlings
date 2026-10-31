import { describe, expect, it } from "vitest";
import { progressDocSegments } from "./progressPath";

describe("progressDocSegments", () => {
  it("has an even number of segments so Firestore accepts it as a document path", () => {
    expect(progressDocSegments("abc123").length % 2).toBe(0);
  });

  it("is users/{uid}/state/progress, matching firestore.rules", () => {
    expect(progressDocSegments("abc123").join("/")).toBe("users/abc123/state/progress");
  });
});
