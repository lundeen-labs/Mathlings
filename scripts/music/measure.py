"""The objective audio checks of docs/plans/specs/audio-music-sfx.md section 4.3, plus the critique's additions.

Nothing here can tell whether a loop is pleasant. These functions only measure: loudness, peaks, clipping,
loop seams after the runtime weld, silence gaps, speech-band share, tick-like pulses, the images a 24 kHz
decode leaves after the browser's linear upsampling (critique M6) and, for the reading lands, how far the
ambience stays below the fricative band of speech (critique H5). Tyler must listen.

All signals are (frames, channels) float64 arrays at 48 kHz unless a function says otherwise.
"""

from __future__ import annotations

import numpy as np

from dsp import SR, apply_response, band_share, centroid, db, freqs, highpass, k_weight, lowpass

# ------------------------------------------------------------------------------------------- thresholds

# Every number the checks compare against, in one place (section 4.3 with the critique's changes). The vitest
# test audio/musicManifest.test.ts reads report.json and repeats the most important of them.
THRESHOLDS = {
    "landMixLufs": -24.0,  # bed + land motif, integrated, as played (a mono file plays on both speakers)
    "areaMixLufs": -24.5,  # bed + one area motif
    "ambienceLufs": -30.0,
    "cueMomentaryMaxLufs": -22.0,  # a cue's loudest 400 ms: 4 LU under the -18 LUFS narration target
    "lufsToleranceBeforeEncode": 0.5,
    "lufsToleranceAfterEncode": 1.0,
    "cueTolerance": 1.0,
    "momentaryOverIntegratedLu": 6.0,  # loops: no jump scares
    "lraLu": 7.0,
    "loopTruePeakDb": -3.0,
    "cueTruePeakDb": -1.0,
    "clipLevel": 0.999,
    "cycleDiff": 1e-4,  # cycle 3 vs cycle 4 of the FluidSynth render
    "seamStepRatio": 2.0,  # seam step at most 2 x the 99.9th percentile of the in-body steps
    "seamResidualDb": 1.0,  # the wrap's error against the continuous source, over the codec's worst elsewhere
    "seamRmsDb": 1.0,  # the 50 ms either side of the wrap vs the same file played straight through there (dB)
    "seamCentroid": 0.10,  # relative spectral-centroid difference, likewise
    "silenceDbfs": -50.0,
    "silenceSec": 1.5,  # beds and ambience: no stretch longer than this below silenceDbfs
    "ambienceSpeechShare": 0.30,  # 1-4 kHz
    "bedSpeechShare": 0.35,
    "codecDriftDb": 3.0,  # ambience: decoded-minus-source level per band may vary at most this much over the loop
    # (events such as birds or drops move it 1-3 dB; Opus's mode switching moved it 3.5-12 dB)
    "imageDb": -40.0,  # 12-17 kHz energy after a 24 kHz decode and linear upsampling, relative to the total
    "fricativeSnrDb": 20.0,  # reading lands: speech's 4-8 kHz band over the ambience's loudest 400 ms in it
    "tickRunOnsets": 8,  # a run of this many evenly spaced, same-sounding high-band onsets is tick-like
}

# The runtime weld (audio/weld.ts WELD_SECONDS) and the codec start-up offsets the seam check simulates.
WELD_SECONDS = 0.01
CODEC_OFFSETS_48K = (0, 1056, 2112)  # none, half an AAC priming, a full AAC priming (Opus pre-skip is 312)
DECODE_RATE = 24000  # the engine decodes every stem at 24 kHz (audio/musicLoader.ts DECODE_RATE)


def dual(x: np.ndarray) -> np.ndarray:
    """A mono stem as it is played: the same signal on both speakers (Web Audio up-mixes mono that way)."""
    return np.repeat(x, 2, axis=1) if x.shape[1] == 1 else x


# ------------------------------------------------------------------------------------------- loudness

def peak_and_clip(x: np.ndarray, clip: float = THRESHOLDS["clipLevel"]) -> tuple[float, int]:
    """Sample peak (dBFS) and the number of samples at or above the clip level."""
    a = np.abs(x)
    return db(float(a.max())), int((a >= clip).sum())


def cue_loudness(x: np.ndarray) -> dict:
    """A cue's loudness: padded with 3 s of silence so the 3 s short-term window holds the whole cue."""
    from dsp import loudness

    padded = np.concatenate([x, np.zeros((3 * SR, x.shape[1]))])
    return loudness(dual(padded), periodic=False)


# ------------------------------------------------------------------------------------------- the seam

def weld(samples: np.ndarray, loop_start: int, loop_frames: int, weld_frames: int) -> np.ndarray:
    """The runtime weld (audio/weld.ts weldLoop), per channel: an equal-gain crossfade of the continuation after
    the loop's end into the loop's head. Returns a welded copy."""
    out = samples.copy()
    end = loop_start + loop_frames
    n = max(0, min(weld_frames, samples.shape[0] - end, loop_frames))
    t = (np.arange(n) / n)[:, None] if n else np.zeros((0, 1))
    out[loop_start : loop_start + n] = (1 - t) * samples[end : end + n] + t * samples[loop_start : loop_start + n]
    return out


def periodic_resample(x: np.ndarray, rate: int) -> np.ndarray:
    """A loop period at 48 kHz resampled exactly (band-limited, circular) to `rate`."""
    n = round(x.shape[0] * rate / SR)
    spec = np.fft.rfft(x, axis=0)
    keep = n // 2 + 1
    out = np.zeros((keep, x.shape[1]), dtype=complex)
    out[: min(keep, spec.shape[0])] = spec[: min(keep, spec.shape[0])]
    return np.fft.irfft(out, n=n, axis=0) * (n / x.shape[0])


def _texture(loop: np.ndarray, at: int, k: int) -> tuple[float, float] | None:
    """RMS delta (dB) and relative centroid delta between the k frames before and after `at` (cyclic)."""
    before = np.take(loop, np.arange(at - k, at), axis=0, mode="wrap")
    after = np.take(loop, np.arange(at, at + k), axis=0, mode="wrap")
    rb, ra = np.sqrt(np.mean(before**2)), np.sqrt(np.mean(after**2))
    floor = 10 ** (THRESHOLDS["silenceDbfs"] / 20)
    if rb < floor or ra < floor:  # a rest or a dying ring on one side (a phrase break): no texture to compare
        return None
    cb, ca = centroid(before), centroid(after)
    return abs(db(rb / ra)), abs(cb - ca) / max(cb, ca, 1.0)


def _texture_error(loop: np.ndarray, ref: np.ndarray, k: int) -> tuple[float, float]:
    """How far the wrapped playback's texture around the seam (k frames each side) is from the source played
    continuously at the same moment: the worst RMS difference (dB) and relative centroid difference of the two
    windows. A cyclic render played across its seam has the source's texture there; a cut does not."""
    floor = 10 ** (THRESHOLDS["silenceDbfs"] / 20)
    rms_err = cen_err = 0.0
    for got, want in ((loop[-k:], ref[-k:]), (loop[:k], ref[:k])):
        rg, rw = np.sqrt(np.mean(got**2)), np.sqrt(np.mean(want**2))
        if rg < floor and rw < floor:
            continue
        rms_err = max(rms_err, abs(db(max(rg, 1e-9) / max(rw, 1e-9))))
        cg, cw = centroid(got), centroid(want)
        cen_err = max(cen_err, abs(cg - cw) / max(cg, cw, 1.0))
    return rms_err, cen_err


def _copy_variation(shifted: np.ndarray, start: int, frames: int, k: int, span: int) -> tuple[float, float]:
    """How much the codec's two encodings of the same audio differ, window by window: the loop's head in the body
    against its copy in the post-roll margin, and the loop's tail against its copy in the pre-roll margin
    (worst RMS dB and relative centroid over `span` frames of k-frame windows). A noisy texture under a low
    bitrate is rebuilt differently each time it is encoded, so this is the floor a seam is judged against."""
    floor = 10 ** (THRESHOLDS["silenceDbfs"] / 20)
    rms_err = cen_err = 0.0
    pairs = [(start + o, start + frames + o) for o in range(0, span - k + 1, k)]
    pairs += [(start - span + o, start + frames - span + o) for o in range(0, span - k + 1, k)]
    for a, b in pairs:
        x, y = shifted[a : a + k], shifted[b : b + k]
        rx, ry = np.sqrt(np.mean(x**2)), np.sqrt(np.mean(y**2))
        if rx < floor and ry < floor:
            continue
        rms_err = max(rms_err, abs(db(max(rx, 1e-9) / max(ry, 1e-9))))
        cx, cy = centroid(x), centroid(y)
        cen_err = max(cen_err, abs(cx - cy) / max(cx, cy, 1.0))
    return rms_err, cen_err


def seam_metrics(decoded: np.ndarray, rate: int, margin_48k: int, loop_48k: int, source: np.ndarray,
                 period_48k: int) -> dict:
    """The seam after the runtime weld, at each simulated codec offset. Inputs: the decoded file at `rate`, the
    manifest's margin and loop length (48 kHz frames), the source loop (48 kHz, before encoding) and the musical
    period to compare textures at (a bar, or 1 s for ambience).

    For each offset d (frames at 48 kHz, scaled to `rate`) the decoded audio is shifted by d, as if the decoder
    had not trimmed its priming, then welded at the manifest's loop points exactly as the engine does
    (audio/weld.ts). Three measures:
      * step: the jump across the wrap, against the 99.9th percentile of the in-body steps (spec 4.3);
      * residual: the 100 ms around the wrap compared with the source played continuously, against the same
        residual in every other 100 ms of the loop (the codec's own error): a seam is invisible when its residual
        is no larger than the codec's anywhere else;
      * texture: the RMS and centroid of the 50 ms either side of the wrap against the same file played
        straight through that moment (spec 4.3: within 1 dB and 10%), over how much the codec's two encodings of
        the same audio (the loop's ends and their copies in the margins) already differ. The change across the wrap itself and
        the largest change at the loop's bar lines are reported too; they describe the music (a phrase may
        start at the seam), not a defect, so they are not gated.
    """
    scale = rate / SR
    start = round(margin_48k * scale)
    frames = round(loop_48k * scale)
    w = round(WELD_SECONDS * rate)
    src = periodic_resample(source, rate)
    if src.shape[1] != decoded.shape[1]:
        src = src.mean(axis=1, keepdims=True) if decoded.shape[1] == 1 else np.repeat(src, decoded.shape[1], axis=1)
    k = round(0.05 * rate)
    period = max(1, round(period_48k * scale))
    steps, ratios, residuals = [], [], []
    seam_rms = seam_cen = 0.0
    bar_rms = bar_cen = 0.0
    tex_rms_err = tex_cen_err = 0.0
    codec_rms_err = codec_cen_err = 0.0
    copy_rms_err = copy_cen_err = 0.0
    for d48 in CODEC_OFFSETS_48K:
        d = round(d48 * scale)
        shifted = np.concatenate([np.zeros((d, decoded.shape[1])), decoded])[: decoded.shape[0]]
        welded = weld(shifted, start, frames, w)
        loop = welded[start : start + frames]
        body = np.abs(np.diff(loop, axis=0)).max(axis=1)
        ref = float(np.percentile(body, 99.9))
        seam = float(np.abs(loop[0] - loop[-1]).max())
        steps.append(seam)
        ratios.append(seam / max(ref, 1e-9))
        # Residual: the wrapped, welded playback around the seam against the source played continuously, over
        # the codec's own error at the same musical moment in the unwrapped file (around the loop's start and
        # around its end, both continuous there). A seam artefact shows as extra error; the codec's does not.
        ref = np.roll(src, d, axis=0)
        wrapped = np.concatenate([loop[-k:], loop[:k]])
        expect = np.concatenate([ref[-k:], ref[:k]])
        e_wrap = float(np.mean((wrapped - expect) ** 2))
        e_cont = max(
            float(np.mean((shifted[start - k : start + k] - expect) ** 2)),
            float(np.mean((shifted[start + frames - k : start + frames + k] - expect) ** 2)),
        )
        floor_e = 10 ** (-90 / 10)  # under -90 dBFS both are silence
        residuals.append(10 * np.log10(max(e_wrap, floor_e) / max(e_cont, floor_e)))
        # Texture: the wrapped, welded playback around the seam against the same decoded file playing straight
        # through the same musical moment (into the loop at its start, out of it at its end: the margins hold the
        # loop's own wrap-around). Comparing decoded with decoded keeps the codec's own error at low levels (a
        # ring dying under a 20 kbps encoder) out of it; the residual above compares with the source.
        errs = [_texture_error(wrapped, shifted[at - k : at + k], k) for at in (start, start + frames)]
        best = (min(e[0] for e in errs), min(e[1] for e in errs))  # each measure against its closer playback
        tex_rms_err, tex_cen_err = max(tex_rms_err, best[0]), max(tex_cen_err, best[1])
        span = min(start - d, round(0.4 * rate))  # inside the margins at every offset
        v_rms, v_cen = _copy_variation(shifted, start, frames, k, span)
        copy_rms_err, copy_cen_err = max(copy_rms_err, v_rms), max(copy_cen_err, v_cen)
        c_rms, c_cen = _texture_error(loop, ref, k)  # the codec's texture error against the source, reported only
        codec_rms_err, codec_cen_err = max(codec_rms_err, c_rms), max(codec_cen_err, c_cen)
        tex = _texture(loop, 0, k)
        if tex:
            seam_rms, seam_cen = max(seam_rms, tex[0]), max(seam_cen, tex[1])
        # The same offset moves every bar line by the same amount, so the bar lines are measured at it too
        # (comparing a seam shifted by up to 44 ms with unshifted bar lines would be unfair to the seam).
        for at in range(period, frames, period):
            t = _texture(loop, at, k)
            if t:
                bar_rms, bar_cen = max(bar_rms, t[0]), max(bar_cen, t[1])
    return {
        "seamStep": [round(s, 6) for s in steps],
        "seamStepRatio": round(max(ratios), 3),
        "seamResidualDb": round(max(residuals), 2),
        "seamRmsDeltaDb": round(seam_rms, 3),
        "seamCentroidDelta": round(seam_cen, 4),
        "barRmsDeltaDbMax": round(bar_rms, 3),
        "barCentroidDeltaMax": round(bar_cen, 4),
        "seamTextureErrDb": round(tex_rms_err, 3),
        "seamCentroidErr": round(tex_cen_err, 4),
        "copyTextureErrDb": round(copy_rms_err, 3),
        "copyCentroidErr": round(copy_cen_err, 4),
        "sourceTextureErrDb": round(codec_rms_err, 3),
        "sourceCentroidErr": round(codec_cen_err, 4),
    }


def seam_bump_db(loop: np.ndarray, rate: int, weld_frames: int) -> float:
    """How much louder the welded head is than its neighbours (critique M8: an equal-gain weld has no bump)."""
    k = weld_frames
    head = loop[:k]
    around = np.concatenate([loop[-4 * k :], loop[k : 5 * k]])
    return db(np.sqrt(np.mean(head**2)) / max(np.sqrt(np.mean(around**2)), 1e-12))


# ------------------------------------------------------------------------------------------- silence

def longest_silence(x: np.ndarray, periodic: bool, level_dbfs: float = THRESHOLDS["silenceDbfs"]) -> float:
    """Seconds of the longest stretch whose 50 ms RMS stays below `level_dbfs` (wrapping for loops)."""
    mono = np.sqrt((x**2).mean(axis=1))
    hop = int(0.05 * SR)
    n = len(mono) // hop
    blocks = mono[: n * hop].reshape(n, hop)
    rms = np.sqrt((blocks**2).mean(axis=1))
    quiet = rms < 10 ** (level_dbfs / 20)
    if quiet.all():
        return n * hop / SR
    seq = np.concatenate([quiet, quiet]) if periodic else quiet
    best = run = 0
    for q in seq:
        run = run + 1 if q else 0
        best = max(best, run)
    return min(best, n) * hop / SR


# ------------------------------------------------------------------------------------------- ticks

def _onsets(x: np.ndarray, periodic: bool) -> tuple[np.ndarray, np.ndarray]:
    """High-band (over 2 kHz) onsets: frame energy every 5 ms, a rise of 6 dB over the previous 20 ms that is a
    local maximum within 20 ms and no more than 45 dB under the loudest frame. Returns (frame index, energy dB)."""
    mono = x.mean(axis=1)
    f = freqs(len(mono))
    hp = apply_response(mono, highpass(f, 2000, 4)) if periodic else apply_response(
        np.concatenate([mono, np.zeros(SR)]), highpass(freqs(len(mono) + SR), 2000, 4)
    )[: len(mono)]
    hop = int(0.005 * SR)
    n = len(hp) // hop
    e = (hp[: n * hop].reshape(n, hop) ** 2).mean(axis=1)
    e_db = 10 * np.log10(np.maximum(e, 1e-14))
    floor = e_db.max() - 45
    base = np.array([e_db[max(0, i - 4) : i].mean() if i else e_db[0] for i in range(n)])
    rise = e_db - base
    out = []
    for i in range(1, n):
        if rise[i] >= 6 and e_db[i] >= floor and e_db[i] == e_db[max(0, i - 4) : i + 5].max():
            if not out or i - out[-1] > 4:
                out.append(i)
    return np.array(out, dtype=int), e_db


def _band_spectrum(mono: np.ndarray, start: int) -> np.ndarray:
    """Unit-length magnitudes in 24 log-spaced bands from 2 to 10 kHz of the 20 ms after `start`."""
    k = int(0.02 * SR)
    seg = mono[start : start + k]
    if len(seg) < k:
        seg = np.concatenate([seg, mono[: k - len(seg)]])
    spec = np.abs(np.fft.rfft(seg * np.hanning(k)))
    f = np.fft.rfftfreq(k, 1 / SR)
    edges = np.geomspace(2000, 10000, 25)
    bands = np.array([spec[(f >= a) & (f < b)].sum() for a, b in zip(edges[:-1], edges[1:], strict=True)])
    return bands / max(np.linalg.norm(bands), 1e-12)


def tick_runs(x: np.ndarray, periodic: bool, min_run: int = THRESHOLDS["tickRunOnsets"],
              interval_tol: float = 0.03, similarity: float = 0.97) -> int:
    """How many tick-like runs a stem holds: `min_run` or more consecutive high-band onsets whose intervals are
    all within `interval_tol` of the run's first interval and whose 2-10 kHz band spectra all have a cosine
    similarity of at least `similarity` with the run's first onset (the same sound, evenly repeated: a clock).
    A loop is scanned twice over so a run across the seam counts. test_measure.py checks a synthetic tick
    train is caught and a plucked arpeggio in even eighths is not."""
    onsets, _ = _onsets(x, periodic)
    if len(onsets) < min_run:
        return 0
    hop = int(0.005 * SR)
    mono = x.mean(axis=1)
    frames = onsets * hop
    spectra = [_band_spectrum(mono, int(s)) for s in frames]
    times = frames.astype(float)
    if periodic:
        n = x.shape[0]
        times = np.concatenate([times, times + n])
        spectra = spectra + spectra
    runs = 0
    i = 0
    while i < len(times) - 1:
        first = times[i + 1] - times[i]
        j = i + 1
        while j < len(times) - 1:
            step = times[j + 1] - times[j]
            if abs(step - first) > interval_tol * first or float(np.dot(spectra[j + 1], spectra[i])) < similarity:
                break
            j += 1
        if float(np.dot(spectra[i + 1], spectra[i])) >= similarity and j - i + 1 >= min_run:
            if not periodic or times[i] < x.shape[0]:
                runs += 1
            i = j
        else:
            i += 1
    return runs


# ------------------------------------------------------------------------------------------- what the child hears

def linear_upsample2(x: np.ndarray) -> np.ndarray:
    """2x linear interpolation, the way an AudioBufferSourceNode plays a 24 kHz buffer on a 48 kHz output
    (Chromium and WebKit interpolate linearly). Periodic: the last sample interpolates towards the first."""
    nxt = np.roll(x, -1, axis=0)
    out = np.empty((x.shape[0] * 2, x.shape[1]))
    out[0::2] = x
    out[1::2] = 0.5 * (x + nxt)
    return out


def image_db(heard_48k: np.ndarray, lo: float = 12000, hi: float = 17000) -> float:
    """Energy between lo and hi relative to the total, in dB: what linear upsampling of a 24 kHz decode adds.

    Linear interpolation images a component at f to 24 kHz - f, about 10 dB under it for f near 6 kHz. The
    gate is the 12-17 kHz band (images of 7-12 kHz content), which phone speakers and children's ears both
    reach; images above 17 kHz (of content under 7 kHz) are reported as imageHighDb, not gated."""
    share = band_share(heard_48k, lo, hi)
    return db(np.sqrt(max(share, 1e-20)))


def band_momentary_max_db(x: np.ndarray, lo: float, hi: float) -> float:
    """The loudest 400 ms (hop 100 ms) of the lo-hi band, mean square over channels, in dB (full scale = 0)."""
    f = freqs(x.shape[0])
    resp = ((f >= lo) & (f < hi)).astype(float)
    y = apply_response(x, resp)
    sq = (y**2).mean(axis=1)
    w, h = int(0.4 * SR), int(0.1 * SR)
    c = np.concatenate([[0.0], np.cumsum(np.concatenate([sq, sq[:w]]))])
    starts = np.arange(0, len(sq), h)
    p = (c[starts + w] - c[starts]) / w
    return float(10 * np.log10(max(p.max(), 1e-20)))


def fricative_snr_db(ambience: np.ndarray, ambience_lufs: float, playback_gain_db: float,
                     narration_lufs: float, fricative_below_db: float = 25.0) -> float:
    """Critique H5: how far speech's 4-8 kHz band stays above the reading ambience's loudest 400 ms in that band.

    Speech: the narration's level (audio/narrationLevels.json) minus `fricative_below_db` (the /s/ /f/ /th/ band
    sits 20-30 dB under the vowels; 25 is the middle). Ambience: the file's 4-8 kHz momentary maximum, moved to
    its playback level (`playback_gain_db`: the activity trim and the reading duck). Both on the same
    full-scale reference; the ambience's K-weighting offset is folded in through its measured LUFS.
    """
    band = band_momentary_max_db(ambience, 4000, 8000)  # the band's loudest 400 ms
    full = float(10 * np.log10(max(float((ambience**2).mean(axis=1).mean()), 1e-20)))  # the whole loop, on average
    band_lufs = ambience_lufs + (band - full)  # the band's loudest moment on the ambience's LUFS scale
    speech_band = narration_lufs - fricative_below_db
    return speech_band - (band_lufs + playback_gain_db)


def codec_drift_db(decoded: np.ndarray, source: np.ndarray, segments: int = 10) -> float:
    """How unevenly the codec treats a loop over time: the decoded-minus-source level of each of `segments`
    stretches, per octave-ish band from 100 Hz to 8 kHz, and the largest max-minus-min of those across the
    loop (dB). A steady loop that comes back with a step in it (the codec changing its mind half-way) shows here."""
    n = min(decoded.shape[0], source.shape[0]) // segments
    edges = [(100, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000)]

    def levels(x: np.ndarray) -> np.ndarray:
        out = []
        for i in range(segments):
            seg = x[i * n : (i + 1) * n].mean(axis=1)
            sp = np.abs(np.fft.rfft(seg)) ** 2
            f = np.fft.rfftfreq(len(seg), 1 / SR)
            out.append([10 * np.log10(sp[(f >= lo) & (f < hi)].sum() + 1e-20) for lo, hi in edges])
        return np.array(out)

    src = levels(source)
    keep = src.min(axis=0) > src.max() - 40  # bands with real content all through the loop
    if not keep.any():
        return 0.0
    d = (levels(decoded) - src)[:, keep]
    return float((d.max(axis=0) - d.min(axis=0)).max())


def k_weighted_rms_db(x: np.ndarray) -> float:
    """Diagnostic: the K-weighted RMS of a periodic signal in dB."""
    kx = k_weight(x, periodic=True)
    return db(float(np.sqrt(np.mean(kx**2))))


def lowpass_periodic(x: np.ndarray, hz: float, order: int = 8) -> np.ndarray:
    """Zero-phase circular low-pass of one loop period."""
    return apply_response(x, lowpass(freqs(x.shape[0]), hz, order))
