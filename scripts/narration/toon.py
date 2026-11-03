"""Turn a human-sounding narration clip into an animated cartoon animal voice (Tyler, 2026-11-03: "the voices need to
be way more animated and cute, not actual human like").

Every clip is cloned from a real human reader (render.py, Chatterbox), so it sounds like an adult reading aloud. Three
changes, made with the WORLD vocoder (Morise et al. 2016, `pyworld`), which splits speech into its pitch track, its
spectral envelope (the shape of the throat) and its breathiness, so each can be changed on its own:

1. Pitch up: the whole voice is raised (`pitch` semitones), more for a big animal, whose reader is deepest.
2. A smaller throat: the spectral envelope is stretched up the frequency axis (`formant`, 1.0 = unchanged), which is
   what makes a voice sound like a small creature rather than a sped-up adult.
3. Bouncier tune: the pitch's swings around its average are widened (`bounce`, 1.0 = unchanged), so a line rises and
   falls like a cartoon character instead of an adult reading evenly.

The timing is unchanged sample for sample, so the lip-sync cues measured on the original clip still match.
Each speaker's settings come from `toon_settings` (its natural pitch and tone in voices.json), so no animal is tuned by
hand and a new animal is covered automatically.
"""

from __future__ import annotations

import math

import numpy as np
import pyworld as pw  # the WORLD vocoder: analysis into pitch, envelope and aperiodicity, and resynthesis

VERSION = 1  # bump when cartoonise changes, so every cartoon copy is made again
FRAME_MS = 5.0  # WORLD's analysis step: one pitch and envelope frame every 5 ms

# The pitch range the cartoon voices span, in Hz: the deepest animal (a 95 Hz elephant) lands near LOW_HZ and the
# smallest (a 270 Hz hummingbird) near HIGH_HZ, so every animal is raised but their order by size is kept.
LOW_HZ, HIGH_HZ = 165.0, 390.0
DEEPEST, HIGHEST = 95.0, 270.0  # the natural pitches of the deepest and highest readers (voices.json target_hz)


def toon_settings(target_hz: float, energy: float = 1.0) -> dict[str, float]:
    """One speaker's cartoon settings. Inputs: its reader's natural pitch in Hz (voices.json `target_hz`) and its tone's
    energy (voices.json `energy`: 1.25 lively, 1.0 warm, 0.8 calm). Returns {pitch: semitones up, formant: envelope
    stretch, bounce: intonation widening}. Big (deep) animals get the largest lift and the least throat shrink, small
    ones a smaller lift and the most, so a bear still sounds bigger than a bee; lively animals bounce most."""
    size = min(1.0, max(0.0, (target_hz - DEEPEST) / (HIGHEST - DEEPEST)))  # 0 = the deepest reader, 1 = the highest
    cartoon_hz = LOW_HZ + size * (HIGH_HZ - LOW_HZ)  # where this animal's average pitch should land
    pitch = 12.0 * math.log2(cartoon_hz / target_hz)  # the lift that takes it there, in semitones
    formant = 1.10 + 0.08 * size  # 10% smaller throat for the biggest animal, 18% for the smallest
    bounce = 1.3 + 0.2 * (energy - 0.8) / 0.45  # 1.3 for calm animals, 1.5 for lively ones
    return {"pitch": round(pitch, 2), "formant": round(formant, 3), "bounce": round(bounce, 3)}


def warp_envelope(sp: np.ndarray, factor: float) -> np.ndarray:
    """A spectral envelope stretched up the frequency axis by `factor` (each formant moves to factor x its frequency).
    Input: WORLD's envelope, frames x bins. Returns the warped envelope, same shape; bins past the top keep the edge value."""
    bins = sp.shape[1]  # frequency bins, 0 to Nyquist
    src = np.arange(bins) / factor  # the original bin each new bin reads from
    lo = np.clip(np.floor(src).astype(int), 0, bins - 1)  # the bin just below
    hi = np.clip(lo + 1, 0, bins - 1)  # and just above
    w = (src - lo)[None, :]  # how far between them
    return np.ascontiguousarray(sp[:, lo] * (1 - w) + sp[:, hi] * w)  # linear interpolation between neighbouring bins, laid out as WORLD needs


def cartoonise(audio: np.ndarray, sr: int, pitch: float, formant: float, bounce: float) -> np.ndarray:
    """The clip in its cartoon voice. Inputs: mono float audio, its sample rate, and the settings from toon_settings.
    Returns float32 audio of the same length (unvoiced sounds, like s and f, keep their noise; only their envelope is
    shifted). The loudness is matched to the input's peak, so render.py's loudness pass is not undone."""
    x = audio.astype(np.float64)  # WORLD works in double precision
    # Harvest, not the faster DIO: DIO's voicing mistakes (a pitch where there is none, a jump an octave off) turn into
    # buzz once the pitch is raised; Harvest scored higher on every sample clip (2026-11-03).
    f0, t = pw.harvest(x, sr, f0_floor=60.0, f0_ceil=500.0, frame_period=FRAME_MS)  # the pitch track
    f0 = pw.stonemask(x, f0, t, sr)  # refined to the true pitch
    sp = pw.cheaptrick(x, f0, t, sr)  # the spectral envelope (the throat's shape)
    ap = pw.d4c(x, f0, t, sr)  # the aperiodicity (breathiness)
    voiced = f0 > 0  # frames with a pitch
    if voiced.any():
        log_f0 = np.log(f0[voiced])  # pitch on the log scale, where a semitone is a fixed step
        centre = np.median(log_f0)  # the speaker's middle pitch in this clip
        log_f0 = centre + bounce * (log_f0 - centre) + pitch * math.log(2) / 12.0  # widen the tune, then lift it
        f0 = f0.copy()  # keep WORLD's array untouched
        f0[voiced] = np.exp(log_f0)  # back to Hz
    y = pw.synthesize(f0, warp_envelope(sp, formant), ap, sr, frame_period=FRAME_MS)  # the new voice
    y = y[: len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))  # exactly the input's length
    peak_in, peak_out = float(np.max(np.abs(x))), float(np.max(np.abs(y)))  # loudest sample before and after
    if peak_out > 0:
        y *= peak_in / peak_out  # same peak as the input
    return y.astype(np.float32)  # back to the pipeline's sample format
