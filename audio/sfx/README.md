# audio/sfx: the sound effects

SFX's package of `docs/plans/specs/audio-music-sfx.md` (sections 1.6, 1.7, 3.1, 6.2), with the critique's required
changes. Every land has its own version of all eleven effects, and every one of its 67 animals has its own sting.
Effects are synthesized at runtime with Web Audio (no audio files: 0 bytes to download, no decode wait on a tap),
except `celebrate` and `reward`, which play the per-land cues MUSIC renders (`public/audio/music/<land>/`).

**Nobody who built this can hear.** Every level, length and pitch was checked by measurement (below). Tyler must
listen (spec section 4.4) before this ships.

## Files

| File | Job | In the runtime chunk |
|---|---|---|
| `effects.ts` | What the engine loads lazily (its own chunk, `effects-*.js`): `sfxFor`, `playRecipe`, `SFX_PALETTES` | yes |
| `types.ts` | The contract with the engine (spec 6.2, plus `cents`, the `hum` timbre, palette `correct`/`tryAgain`/`reading`) | types only |
| `palettes.ts` | Each land's tonic, count scale, timbre, material, travel band, motif head ("arrival"), triad | yes |
| `recipes.ts` | `sfxFor(event, ctx)`: pure, deterministic recipes for every event | yes |
| `timbres.ts`, `materials.ts` | The instruments (sine partials with their own decays) and the touch materials (filtered noise) | yes |
| `plan.ts` | A recipe compiled into primitives, the W3C ramp/biquad/panner formulas, the seeded noise | yes |
| `synth.ts` | `playRecipe`: the plan as Web Audio nodes | yes |
| `stings.ts`, `levels.ts` | **Generated** by `scripts/sfx/make-stings.ts`: the 67 stings and every effect's measured level trim | yes |
| `stingRules.ts`, `soundWords.ts` | How a sound word becomes a sting; the sound words of Newton, Echo and Journey | no |
| `render.ts`, `loudness.ts` | The reference renderer and BS.1770 loudness, for tests and previews | no |

`playRecipe` and `renderRecipe` both read the same compiled plan, so what the tests measure is what plays: sine
oscillators only (no browser-specific band-limited waves), linear and exponential ramps (exactly specified by
W3C), the cookbook biquads with Web Audio's Q conventions, an equal-power panner, and noise drawn once at 48 kHz
from a seeded generator and resampled to the device's rate (so a 40 ms burst is the same burst, and the same
loudness, at 44.1 and 48 kHz).

## The events

| Event | Sound | Longest | Ceiling (LUFS-M) |
|---|---|---|---|
| tap | the land's material, a very soft click | 80 ms | -38 |
| page | a material swish and one tiny land note | 250 ms | -36 |
| travel | a whoosh under 500 Hz, then (after 0.5 s, critique L3) the destination's motif head | 1.2 s | -30 |
| pickup | a material lift | 150 ms | -34 |
| snap | a material touch and a note pitched by the count: 1-5 climb the count scale, 6-10 the octave above, every count equally loud (critique M15), reset every ten | 300 ms | -30 |
| return | a material slide and a soft downward step | 300 ms | -34 |
| correct | a rising major triad, 90 ms apart, the land's timbre (Dorian lands use the relative major's triad: critique M3) | 600 ms | -26 |
| tryAgain | two soft sine notes a whole step apart, rising ("hmm?"), centroid under 1.2 kHz, 6 dB under correct | 450 ms | -32 |
| celebrate | MUSIC's celebration cue (calm: the calm correct) | 2.5 s | MUSIC's |
| reward | MUSIC's reward cue (calm: 6 dB down, low-passed) | 3.5 s | MUSIC's |
| guide | the guide's sting, in its own land (critique M4) | 700 ms | -28 |

Variants (from the engine's round robin, never random): one scale step of filter pitch for tap, pickup and return
(each variant measured on its own), +-5 cents and +-1 dB for all. Calm mode: tap, page and pickup silent; the
rest 6 dB softer and low-passed at 2.5 kHz. Reading lands (Waterfall, Orchard, Town): material centres at most
1.8 kHz and every touch sound low-passed at 3 kHz, so less than 2% of a touch sound's power sits above 4 kHz, away
from the fricatives of phoneme work (critique H5). Everything else is low-passed at 8 kHz (critique M6).

## Stings

`stingRules.ts`: syllables become notes (at most 4); a long vowel or hum makes a long note (220 ms, else 120 ms:
absolute times, critique L4); "!" lifts the last note two steps, "." settles it on the tonic, a repeated word
repeats its pitches; the reader's pitch (`scripts/narration/voice-credits.json` `target_hz`: under 125 Hz, under
215 Hz, above) picks octave 4, 5 or 6 of the land's count scale, never above A6; water words drip, click and tap
words are soft wood, bird words a flute, whoosh/swish/zip add a breathy sweep ("Buzz, buzz!" stays a tone: no
/z/ hiss in Bea's letter-sound land). Newton, Echo and Journey guide no place, so their words are in
`soundWords.ts` (critique M4).

## Regenerate, preview, measure

```bash
npx tsx scripts/sfx/make-stings.ts   # rewrites stings.ts and levels.ts (idempotent: a second run changes nothing)
npm run sfx:preview                  # scripts/sfx/out/: a WAV and a sox spectrogram per land, sheet.png, measure.json
npm test -- audio/sfx/               # palettes, recipes, stings, synth, render, the module contract
npx tsx scripts/sfx/parity.ts        # every effect through Chromium's real Web Audio vs the reference renderer
```

`levels.ts` puts every effect 1.5 LU under its ceiling (the +1 dB variant stays 0.5 LU under). The preview
cross-checks our meter against `ffmpeg -af ebur128` on every effect alone (397 files): within 0.4 LU. The parity
check plays all 262 recipes (every land's effects, plain and calm, and the 67 stings) through Chromium's
OfflineAudioContext: no errors, median waveform correlation 1.00000 (worst 0.986), loudness within 0.005 LU.

Co-located tests: `effects.test.ts`, `palettes.test.ts`, `recipes.test.ts`, `render.test.ts`, `stings.test.ts`, `synth.test.ts`.

## Progress Log

### 2026-12-10
- Synced co-located SFX unit test inventory in `audio/sfx/README.md`.
