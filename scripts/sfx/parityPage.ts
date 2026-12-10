/**
 * The page side of scripts/sfx/parity.ts: bundled by Vite and run in Chromium. Plays every effect through the real
 * Web Audio (OfflineAudioContext + playRecipe) and through the reference renderer, and compares them.
 */
import { playRecipe, sfxFor } from "../../audio/sfx/effects";
import { renderRecipe } from "../../audio/sfx/render";
import { momentaryMaxLufs } from "../../audio/sfx/loudness";
import { SFX_EVENTS, SOUND_LANDS, type SfxEvent } from "../../audio/soundIds";
import { STINGS } from "../../audio/sfx/stings";
import type { SfxContext } from "../../audio/sfx/types";
import type { CastId } from "../../game/characters/types";

export interface ParityRow { id: string; err: string; corr: number; dLu: number }

async function runParity(): Promise<ParityRow[]> {
  const R = 48000;
  const cases: { event: SfxEvent; ctx: SfxContext }[] = [];
  for (const land of SOUND_LANDS) {
    for (const event of SFX_EVENTS) {
      if (event === "celebrate" || event === "reward" || event === "guide") continue;
      for (const calm of [false, true]) cases.push({ event, ctx: { land, calm, variant: 1, count: 7, pan: 0.3 } });
    }
  }
  for (const [cast, s] of Object.entries(STINGS)) cases.push({ event: "guide", ctx: { land: s.land, calm: false, variant: 2, cast: cast as CastId } });
  const rows: ParityRow[] = [];
  for (const c of cases) {
    const recipe = sfxFor(c.event, c.ctx);
    if (!recipe) continue;
    const ref = renderRecipe(recipe, R);
    const n = ref[0].length;
    const ac = new OfflineAudioContext(2, n, R);
    let err = "";
    try {
      playRecipe(ac, ac.destination, recipe, 0, {});
    } catch (e) {
      err = String(e);
    }
    const buffer = await ac.startRendering();
    const web = [buffer.getChannelData(0), buffer.getChannelData(1)];
    let dot = 0;
    let a2 = 0;
    let b2 = 0;
    for (let ch = 0; ch < 2; ch += 1) {
      for (let i = 0; i < n; i += 1) {
        dot += web[ch][i] * ref[ch][i];
        a2 += web[ch][i] ** 2;
        b2 += ref[ch][i] ** 2;
      }
    }
    const id = `${c.ctx.land}/${c.event}${c.ctx.calm ? "/calm" : ""}${c.ctx.cast ? `/${c.ctx.cast}` : ""}`;
    rows.push({ id, err, corr: dot / Math.sqrt(a2 * b2), dLu: momentaryMaxLufs(web, R) - momentaryMaxLufs(ref, R) });
  }
  return rows;
}

(window as unknown as { runParity: typeof runParity }).runParity = runParity;
