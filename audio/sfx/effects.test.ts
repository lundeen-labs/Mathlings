import { describe, it, expect } from "vitest";
import type { SfxModule } from "../soundEngine";
import * as sfx from "./effects";
import type { PlayRecipe, SfxFor } from "./types";

// The engine loads this module lazily by name (audio/soundEngine.ts SFX_LOADERS); its shape is the contract.
const fits: SfxModule = sfx; // tsc fails here if the engine's view of the module drifts from what it exports
const typed: { sfxFor: SfxFor; playRecipe: PlayRecipe } = sfx; // and here if it drifts from the spec's 6.2 signatures

describe("the effects module the engine loads", () => {
  it("exports exactly sfxFor, playRecipe and SFX_PALETTES (the reference renderer stays out of the chunk)", () => {
    expect(Object.keys(sfx).sort()).toEqual(["SFX_PALETTES", "playRecipe", "sfxFor"]);
    expect(typeof fits.sfxFor).toBe("function");
    expect(typeof typed.playRecipe).toBe("function");
  });

  it("answers the engine's requests with recipes it can read", () => {
    const recipe = sfx.sfxFor("snap", { land: "reef", calm: false, variant: 2, count: 4, pan: 0.1 });
    expect(recipe?.lengthSec).toBeGreaterThan(0);
    expect(recipe?.layers.length).toBeGreaterThan(0);
  });
});
