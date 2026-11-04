import { describe, it, expect } from "vitest";
import { isSoftwareRenderer } from "./LivingPainting";

describe("the living painting's software-renderer check", () => {
  it("names the CPU rasterisers, where the painting draws small and slow", () => {
    for (const name of [
      "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
      "llvmpipe (LLVM 15.0.7, 256 bits)",
      "softpipe",
      "Microsoft Basic Render Driver",
      "Google SwiftShader",
    ]) {
      expect(isSoftwareRenderer(name), name).toBe(true);
    }
  });

  it("leaves real GPUs at full size and speed", () => {
    for (const name of ["ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)", "Adreno (TM) 650", "Mali-G78", "NVIDIA GeForce RTX 4070/PCIe/SSE2", "Apple GPU", ""]) {
      expect(isSoftwareRenderer(name), name).toBe(false);
    }
  });
});
