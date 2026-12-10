import { describe, expect, it } from "vitest";
import { LANDS } from "../../story/lands";
import { BIOME_CLIMATES, biomeFor, computeAmbientGust } from "./biomes";
import { LIVING_FRAG, LIVING_VERT } from "./biomeShader";

describe("biome climate engine", () => {
  it("defines distinct climates for every one of the 14 lands", () => {
    for (const land of LANDS) {
      const climate = biomeFor(land.id);
      expect(climate.id).toBe(land.id);
      expect(climate.waterStrength).toBeGreaterThan(0);
      expect(climate.foliageStrength).toBeGreaterThan(0);
      expect(climate.gustPeriodSec).toBeGreaterThan(0);
    }
    expect(BIOME_CLIMATES.reef.weatherKind).toBe("caustics");
    expect(BIOME_CLIMATES.reef.particleKind).toBe("bubbles");
    expect(BIOME_CLIMATES.polar.weatherKind).toBe("aurora");
    expect(BIOME_CLIMATES.wetlands.particleKind).toBe("rain");
    expect(BIOME_CLIMATES.space.particleKind).toBe("stardust");
  });

  it("falls back safely to jungle for unknown land identifiers", () => {
    expect(biomeFor("unknown-land").id).toBe("jungle");
  });

  it("computes bounded smooth gust waves over time", () => {
    for (const climate of Object.values(BIOME_CLIMATES)) {
      for (let t = 0; t <= 30; t += 1.5) {
        const g = computeAmbientGust(climate, t);
        expect(g).toBeGreaterThanOrEqual(0);
        expect(g).toBeLessThanOrEqual(1.5);
      }
    }
  });

  it("exposes WebGL2 biome, ripple, and habitat uniforms in LIVING_FRAG", () => {
    expect(LIVING_VERT).toContain("#version 300 es");
    expect(LIVING_FRAG).toContain("uniform int uWeatherKind;");
    expect(LIVING_FRAG).toContain("uniform int uParticleKind;");
    expect(LIVING_FRAG).toContain("uniform vec4 uRipples[4];");
    expect(LIVING_FRAG).toContain("uniform vec4 uHabitats[8];");
  });
});
