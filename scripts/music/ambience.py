"""Nature sounds for every land, synthesized with numpy and cyclic by construction.

Every layer is made over exactly N frames so it wraps: noise is shaped in the frequency domain over N
frames (so it repeats), amplitude movement uses a whole number of cycles per loop, and each event (a bird,
a bubble, a frog) is placed modulo N, so a tail that runs off the end comes back in at the start.

A land's sheet lists its layers (kind, level, rate, band). Continuous layers are scaled to unit RMS;
event layers to unit RMS while they sound, so `levelDb` always means "how loud it is when you hear it,
relative to the other layers". The mix is then low-passed, kept out of the 1-4 kHz speech band where
needed, and normalised to -30 LUFS by build.py.

Reading lands (activityProfile "quiet") get only steady layers, low-passed at 2.5 kHz with no discrete
events: their ambience plays under phoneme work (docs/plans/specs/audio-music-sfx.md, critique H5).
"""

from __future__ import annotations

import numpy as np

from dsp import SR, apply_response, band_share, freqs, highpass, lowpass

TAU = 2 * np.pi
# Every ambience is high-passed at 70 Hz (4th order) before build.py normalises it to -30 LUFS: below that a phone
# speaker plays nothing, so an ambience carried by sub-bass sounded 4-7 dB quieter on a phone than the other lands'
# and rumbled on headphones (audio review, 2026-11-29). The bodies of waves, rooms and drones sit in 150-600 Hz.
AMBIENCE_HIGHPASS_HZ = 70
AMBIENCE_HIGHPASS_ORDER = 4


# ----------------------------------------------------------------------------------------- building blocks

def band(f: np.ndarray, lo: float, hi: float, edge: float = 0.5) -> np.ndarray:
    """0..1 band window with raised-cosine edges `edge` octaves wide outside [lo, hi]."""
    lf = np.log2(np.maximum(f, 1.0))
    a, b = np.log2(lo), np.log2(hi)
    w = ((lf >= a) & (lf <= b)).astype(float)
    below = (lf < a) & (lf > a - edge)
    above = (lf > b) & (lf < b + edge)
    w[below] = 0.5 * (1 + np.cos(np.pi * (a - lf[below]) / edge))
    w[above] = 0.5 * (1 + np.cos(np.pi * (lf[above] - b) / edge))
    return w


def colour(f: np.ndarray, kind: str) -> np.ndarray:
    g = np.maximum(f, 20.0)
    return {"white": np.ones_like(g), "pink": 1 / np.sqrt(g), "brown": 1 / g}[kind]


def shaped_noise(n: int, rng: np.random.Generator, lo: float, hi: float, kind: str = "pink",
                 corr: float = 0.3, edge: float = 0.5) -> np.ndarray:
    """Stereo cyclic noise in a band. `corr` is the shared part between the channels (width control)."""
    f = freqs(n)
    mag = colour(f, kind) * band(f, lo, hi, edge)
    mag[0] = 0.0

    def one() -> np.ndarray:
        spec = (rng.standard_normal(len(f)) + 1j * rng.standard_normal(len(f))) * mag
        return np.fft.irfft(spec, n=n)

    common, left, right = one(), one(), one()
    a, b = np.sqrt(1 - corr), np.sqrt(corr)
    out = np.stack([a * left + b * common, a * right + b * common], axis=1)
    return out / max(np.sqrt(np.mean(out**2)), 1e-12)


def smooth_env(n: int, rng: np.random.Generator, max_cycles: int, depth: float, min_cycles: int = 1) -> np.ndarray:
    """A cyclic, smooth random envelope with mean 1 and range [1 - depth, 1 + depth]."""
    t = np.arange(n) / n
    e = np.zeros(n)
    for k in range(min_cycles, max_cycles + 1):
        e += rng.uniform(0.3, 1.0) / k**0.7 * np.sin(TAU * k * t + rng.uniform(0, TAU))
    peak = np.abs(e).max()
    return 1 + depth * e / peak if peak > 0 else np.ones(n)


def env_ar(n: int, attack: float, release: float) -> np.ndarray:
    """An attack-release envelope over n samples (raised-cosine attack, exponential-ish decay to 0)."""
    t = np.arange(n) / SR
    a = np.minimum(1.0, t / max(attack, 1e-4))
    a = 0.5 - 0.5 * np.cos(np.pi * a)
    tail = np.clip((t[-1] - t) / max(release, 1e-4), 0, 1)
    return a * tail


def tone(freq_curve: np.ndarray, partials: list[tuple[float, float]], env: np.ndarray, phase: float = 0.0) -> np.ndarray:
    """Additive tone following a frequency curve (Hz per sample). partials: (ratio, gain)."""
    ph = TAU * np.cumsum(freq_curve) / SR + phase
    out = np.zeros_like(freq_curve)
    for ratio, gain in partials:
        if np.max(freq_curve) * ratio < SR / 2 * 0.9:
            out += gain * np.sin(ratio * ph)
    return out * env


def glide(f0: float, f1: float, n: int, curve: float = 1.0) -> np.ndarray:
    """A frequency glide from f0 to f1 over n samples (log-spaced; curve > 1 bends late)."""
    x = np.linspace(0, 1, n) ** curve
    return f0 * (f1 / f0) ** x


def place(buf: np.ndarray, ev: np.ndarray, start: int, pan: float) -> None:
    """Add a mono event into a stereo cyclic buffer at `start` (wrapping), with an equal-power pan."""
    n = buf.shape[0]
    theta = (pan + 1) * np.pi / 4
    gains = (np.cos(theta), np.sin(theta))
    start %= n
    first = min(len(ev), n - start)
    for ch in (0, 1):
        buf[start : start + first, ch] += ev[:first] * gains[ch]
        if first < len(ev):
            buf[: len(ev) - first, ch] += ev[first:] * gains[ch]


def event_times(rng: np.random.Generator, count: int, n: int, min_gap: float) -> list[int]:
    """`count` start frames spread over the loop, at least `min_gap` seconds apart (jittered grid)."""
    if count <= 0:
        return []
    slot = n / count
    gap = int(min_gap * SR)
    times = []
    for i in range(count):
        lo = int(i * slot)
        hi = int((i + 1) * slot) - gap
        times.append(int(rng.integers(lo, max(lo + 1, hi))))
    return times


# ----------------------------------------------------------------------------------------------- events

def ev_bird(rng: np.random.Generator, lo: float, hi: float, species: str) -> np.ndarray:
    """A short bird phrase: whistle, trill, chirp, warble or a two-note call."""
    parts = []
    if species == "chirp":
        for _ in range(rng.integers(2, 5)):
            n = int(rng.uniform(0.04, 0.08) * SR)
            f = glide(rng.uniform(lo, (lo + hi) / 2), rng.uniform((lo + hi) / 2, hi), n, 0.7)
            parts += [tone(f, [(1, 1), (2, 0.12)], env_ar(n, 0.005, 0.03)), np.zeros(int(rng.uniform(0.04, 0.09) * SR))]
    elif species == "trill":
        n = int(rng.uniform(0.35, 0.6) * SR)
        t = np.arange(n) / SR
        base = rng.uniform(lo, hi * 0.85)
        f = base * (1 + 0.08 * np.sin(TAU * rng.uniform(14, 22) * t))
        parts.append(tone(f, [(1, 1), (2, 0.1)], env_ar(n, 0.02, 0.12)))
    elif species == "whistle":
        for f0, f1 in ((rng.uniform(lo, hi), rng.uniform(lo, hi)), (rng.uniform(lo, hi), rng.uniform(lo, hi))):
            n = int(rng.uniform(0.12, 0.22) * SR)
            parts += [tone(glide(f0, f1, n), [(1, 1), (2, 0.08)], env_ar(n, 0.02, 0.06)), np.zeros(int(0.08 * SR))]
    elif species == "warble":
        n = int(rng.uniform(0.5, 0.9) * SR)
        t = np.arange(n) / SR
        f = rng.uniform(lo, hi) * (1 + 0.06 * np.sin(TAU * 7 * t) + 0.03 * np.sin(TAU * 2.3 * t))
        parts.append(tone(f, [(1, 1), (2, 0.15)], env_ar(n, 0.04, 0.2)))
    elif species == "call":  # two soft descending notes, far away
        f0 = rng.uniform(lo, hi)
        for f in (f0, f0 * 0.84):
            n = int(0.24 * SR)
            parts += [tone(np.full(n, f), [(1, 1), (2, 0.05)], env_ar(n, 0.04, 0.12)), np.zeros(int(0.1 * SR))]
    else:
        raise ValueError(species)
    return np.concatenate(parts)


def ev_frog(rng: np.random.Generator, lo: float, hi: float, deep: bool) -> np.ndarray:
    """A "ribbit": two bursts of soft pulses through a resonance (deep = a slow bullfrog hum)."""
    res = rng.uniform(lo, hi)
    rate = rng.uniform(18, 26) if deep else rng.uniform(32, 48)
    out = []
    for burst in range(2 if not deep else 1):
        n = int((0.45 if deep else rng.uniform(0.1, 0.16)) * SR)
        t = np.arange(n) / SR
        pulses = np.maximum(0, np.sin(TAU * rate * t)) ** 6
        carrier = np.sin(TAU * res * t) + 0.3 * np.sin(TAU * 2 * res * t)
        out += [carrier * pulses * env_ar(n, 0.02, 0.05), np.zeros(int(0.06 * SR) if burst == 0 else 0)]
    return np.concatenate(out)


def ev_bubbles(rng: np.random.Generator, lo: float, hi: float) -> np.ndarray:
    """A small cluster of rising bubbles (sines whose pitch rises as they decay)."""
    total = np.zeros(int(0.45 * SR))
    for _ in range(rng.integers(2, 6)):
        f0 = rng.uniform(lo, hi)
        n = int(rng.uniform(0.03, 0.07) * SR)
        t = np.arange(n) / SR
        f = f0 * (1 + rng.uniform(2, 6) * t)
        b = tone(f, [(1, 1)], np.exp(-t / rng.uniform(0.012, 0.025)) * env_ar(n, 0.002, 0.004))
        s = int(rng.uniform(0, 0.35) * SR)
        total[s : s + n] += b * rng.uniform(0.5, 1.0)
    return total


def ev_drop(rng: np.random.Generator, lo: float, hi: float) -> np.ndarray:
    """A single drip or raindrop plink: a short sine with a quick upward glide."""
    n = int(rng.uniform(0.04, 0.07) * SR)
    t = np.arange(n) / SR
    f = rng.uniform(lo, hi) * (1 + 3 * t)
    return tone(f, [(1, 1)], np.exp(-t / 0.015) * env_ar(n, 0.001, 0.005))


def ev_creak(rng: np.random.Generator, lo: float, hi: float) -> np.ndarray:
    """Ice creak: an irregular, slowing train of soft low resonant clicks."""
    n = int(rng.uniform(0.6, 1.1) * SR)
    out = np.zeros(n)
    res = rng.uniform(lo, hi)
    k = int(0.03 * SR)
    t = np.arange(k) / SR
    click = np.sin(TAU * res * t) * np.exp(-t / 0.006)
    pos = 0.0
    while pos < n - k:
        p = int(pos)
        out[p : p + k] += click * rng.uniform(0.5, 1)
        pos += SR / rng.uniform(16, 40)
    return out * env_ar(n, 0.15, 0.3)


def ev_whale(rng: np.random.Generator, lo: float, hi: float) -> np.ndarray:
    """A far whale song: a slow rising-then-falling glide with vibrato."""
    n = int(rng.uniform(2.4, 3.4) * SR)
    t = np.arange(n) / SR
    up = glide(rng.uniform(lo, lo * 1.15), rng.uniform(hi * 0.85, hi), n // 2, 0.8)
    down = glide(up[-1], rng.uniform(lo, lo * 1.3), n - n // 2, 1.2)
    f = np.concatenate([up, down]) * (1 + 0.012 * np.sin(TAU * 4.5 * t))
    return tone(f, [(1, 1), (2, 0.25), (3, 0.08)], env_ar(n, 0.6, 0.9))


def ev_bell(rng: np.random.Generator, freqs_hz: list[float], partials: list[tuple[float, float, float]],
            count: tuple[int, int], spread: float) -> np.ndarray:
    """A cluster of bell strikes (wind chimes, twinkles). partials: (ratio, gain, decay seconds)."""
    length = int((spread + 1.6) * SR)
    out = np.zeros(length)
    for _ in range(rng.integers(count[0], count[1] + 1)):
        f0 = float(rng.choice(freqs_hz))
        n = int(1.5 * SR)
        t = np.arange(n) / SR
        strike = np.zeros(n)
        for ratio, gain, decay in partials:
            if f0 * ratio < 9000:
                strike += gain * np.sin(TAU * f0 * ratio * t + rng.uniform(0, TAU)) * np.exp(-t / decay)
        strike *= env_ar(n, 0.002, 0.05)
        s = int(rng.uniform(0, spread) * SR)
        out[s : s + n] += strike * rng.uniform(0.5, 1.0)
    return out


def ev_rumble(rng: np.random.Generator, seconds: float) -> np.ndarray:
    """Far hooves: low brown noise under 150 Hz with an irregular galloping swell."""
    n = int(seconds * SR)
    noise = shaped_noise(n, rng, 40, 150, "brown", corr=1.0)[:, 0]
    t = np.arange(n) / SR
    gallop = 0.6 + 0.4 * np.abs(np.sin(TAU * rng.uniform(2.6, 3.4) * t + 0.7 * np.sin(TAU * 0.9 * t)))
    return noise * gallop * env_ar(n, seconds * 0.4, seconds * 0.5)


def ev_bee(rng: np.random.Generator, seconds: float) -> tuple[np.ndarray, np.ndarray]:
    """A bee flying by: a soft buzz that comes and goes, pitch dipping as it passes. Returns (left, right)."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    f0 = rng.uniform(190, 240)
    f = f0 * (1.03 - 0.06 * t / seconds) * (1 + 0.01 * np.sin(TAU * 9 * t))
    partials = [(k, 1.0 / k) for k in range(1, 14)]
    buzz = tone(f, partials, np.ones(n))
    amp = np.sin(np.pi * t / seconds) ** 2
    pan = np.linspace(-0.8, 0.8, n) * (1 if rng.random() < 0.5 else -1)
    theta = (pan + 1) * np.pi / 4
    return buzz * amp * np.cos(theta), buzz * amp * np.sin(theta)


def ev_clink(rng: np.random.Generator, lo: float, hi: float) -> np.ndarray:
    """A small metal clink: inharmonic partials with a quick decay."""
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    f0 = rng.uniform(lo, hi)
    out = np.zeros(n)
    for ratio, gain, decay in ((1, 1, 0.16), (2.32, 0.5, 0.09), (4.25, 0.25, 0.05)):
        if f0 * ratio < 9000:
            out += gain * np.sin(TAU * f0 * ratio * t) * np.exp(-t / decay)
    return out * env_ar(n, 0.001, 0.05)


def ev_grains(rng: np.random.Generator, count: int, seconds: float, lo: float, hi: float, hump: bool) -> np.ndarray:
    """A run of tiny clicks (pebbles trickling, a rain stick): band-passed noise grains."""
    n = int(seconds * SR)
    out = np.zeros(n + int(0.01 * SR))
    g = int(0.004 * SR)
    grain_base = shaped_noise(g * 64, rng, lo, hi, "white", corr=1.0)[:, 0]
    tt = np.arange(g) / SR
    for i in range(count):
        if hump:
            pos = rng.beta(2.2, 2.2)
        else:
            pos = (i / count) ** 1.6
        s = int(pos * n)
        k = int(rng.integers(0, 63))
        grain = grain_base[k * g : (k + 1) * g] * np.exp(-tt / 0.0012)
        out[s : s + g] += grain * rng.uniform(0.3, 1.0)
    return out


# --------------------------------------------------------------------------------------------- the layers

# Layers that sound all the time (shaped noise with slow, smooth movement). Cicadas are one of them: a
# continuous band with no pulse rate, so nothing in an ambience ticks (critique M14).
CONTINUOUS = ("noise", "wind", "leaves", "rain", "waves", "hush", "cicadas", "room", "water", "breeze", "sea", "whistle")

def layer(n: int, spec: dict, rng: np.random.Generator, scale_hz: list[float]) -> np.ndarray:
    """One ambience layer from its sheet entry, as a stereo cyclic buffer."""
    kind = spec["kind"]
    lo, hi = spec.get("bandHz", (200, 2000))
    seconds = n / SR
    stationary = spec.get("stationary", False)
    depth = 0.08 if stationary else spec.get("depth", 0.4)
    cycles = spec.get("cycles", max(1, int(seconds / 6)))

    if kind in CONTINUOUS:
        colour_kind = spec.get("colour", {"waves": "brown", "sea": "brown", "room": "brown", "water": "pink"}.get(kind, "pink"))
        x = shaped_noise(n, rng, lo, hi, colour_kind, corr=spec.get("corr", 0.3), edge=spec.get("edge", 0.5))
        env = smooth_env(n, rng, cycles, depth, spec.get("minCycles", 1))
        return x * env[:, None]
    if kind == "drone":
        t = np.arange(n) / SR
        out = np.zeros(n)
        for i, f in enumerate(spec["hz"]):
            f_exact = round(f * seconds) / seconds  # a whole number of cycles per loop
            out += np.sin(TAU * f_exact * t + i) / (i + 1)
        out *= smooth_env(n, rng, cycles, depth)
        x = np.stack([out, out], axis=1)
        return x / np.sqrt(np.mean(x**2))
    if kind == "hum":  # a far beehive: several steady buzzes blended into one hum
        t = np.arange(n) / SR
        out = np.zeros((n, 2))
        for i in range(6):
            f = round(rng.uniform(lo, hi) * seconds) / seconds
            b = sum(np.sin(TAU * f * k * t + rng.uniform(0, TAU)) / k for k in range(1, 12) if f * k < 2400)
            out[:, i % 2] += b * smooth_env(n, rng, cycles, 0.08)
        return out / np.sqrt(np.mean(out**2))

    # Event layers: unit RMS while sounding.
    buf = np.zeros((n, 2))
    count = int(round(spec.get("perMinute", 6) * seconds / 60))
    if spec.get("count") is not None:
        count = spec["count"]
    for start in event_times(rng, count, n, spec.get("minGap", 0.5)):
        pan = float(rng.uniform(-0.7, 0.7))
        if kind == "birds":
            ev = ev_bird(rng, lo, hi, str(rng.choice(spec.get("species", ["chirp", "whistle", "trill"]))))
        elif kind == "frogs":
            ev = ev_frog(rng, lo, hi, spec.get("deep", False))
        elif kind == "bubbles":
            ev = ev_bubbles(rng, lo, hi)
        elif kind == "drops":
            ev = ev_drop(rng, lo, hi)
        elif kind == "creaks":
            ev = ev_creak(rng, lo, hi)
        elif kind == "whale":
            ev = ev_whale(rng, lo, hi)
        elif kind == "chimes":
            ev = ev_bell(rng, scale_hz, [(1, 1, 1.2), (2.76, 0.4, 0.5), (5.4, 0.15, 0.2)], (3, 5), 1.2)
        elif kind == "twinkles":
            ev = ev_bell(rng, [float(rng.uniform(lo, hi)) for _ in range(5)], [(1, 1, 0.35), (1.5, 0.3, 0.2)], (1, 3), 0.6)
        elif kind == "rumble":
            ev = ev_rumble(rng, spec.get("seconds", 3.0))
        elif kind == "bee":
            left, right = ev_bee(rng, spec.get("seconds", 2.6))
            place(buf, left, start, -1.0)
            place(buf, right, start, 1.0)
            continue
        elif kind == "clinks":
            ev = ev_clink(rng, lo, hi)
        elif kind == "pebbles":
            ev = ev_grains(rng, int(rng.integers(6, 14)), rng.uniform(0.3, 0.6), lo, hi, hump=False)
        elif kind == "rainstick":
            ev = ev_grains(rng, 180, 2.6, lo, hi, hump=True)
        else:
            raise ValueError(f"unknown ambience kind {kind}")
        place(buf, ev, start, pan)
    active = np.abs(buf).sum(axis=1) > 1e-6
    if not active.any():
        return buf
    return buf / np.sqrt(np.mean(buf[active] ** 2))


def make_ambience(sheet: dict, seed: int) -> tuple[np.ndarray, dict]:
    """A land's ambience loop (stereo, not yet loudness-normalised) and notes on the shaping applied."""
    spec = sheet["ambience"]
    if spec["seconds"] != int(spec["seconds"]):
        raise ValueError(f"{sheet['land']}: ambience must be a whole number of seconds")
    if sheet["activityProfile"] == "quiet":  # critique H5: under phoneme work, steady and dull, no events
        if spec.get("lowpassHz", 99999) > 3000:
            raise ValueError(f"{sheet['land']}: a reading land's ambience is low-passed at 3 kHz or lower")
        for lay in spec["layers"]:
            if lay["kind"] not in CONTINUOUS or not lay.get("stationary"):
                raise ValueError(f"{sheet['land']}: reading-land ambience layer {lay['kind']} must be continuous and stationary")
    n = int(spec["seconds"] * SR)
    rng = np.random.default_rng(seed)
    tonic_hz = 440.0 * 2 ** ((sheet["tonicMidi"] - 69) / 12)
    pent = [0, 2, 4, 7, 9]
    chime_hz = [tonic_hz * 4 * 2 ** (s / 12) for s in pent]  # the land's pentatonic, two octaves up
    mix = np.zeros((n, 2))
    for lay in spec["layers"]:
        mix += layer(n, lay, rng, chime_hz) * 10 ** (lay["levelDb"] / 20)
    f = freqs(n)
    lp = spec.get("lowpassHz", 9500)
    mix = apply_response(mix, lowpass(f, lp, 8) * highpass(f, AMBIENCE_HIGHPASS_HZ, AMBIENCE_HIGHPASS_ORDER))
    share = band_share(mix, 1000, 4000)
    dip_db = 0.0
    target = spec.get("speechShareMax", 0.27)
    if share > target:  # deliberate shaping: lower 1-4 kHz until at most `target` of the energy is there
        from dsp import band_gain

        lo_db, hi_db = -30.0, 0.0
        for _ in range(30):
            mid = (lo_db + hi_db) / 2
            trial = apply_response(mix, band_gain(f, 1000, 4000, mid))
            if band_share(trial, 1000, 4000) > target:
                hi_db = mid
            else:
                lo_db = mid
        dip_db = lo_db
        mix = apply_response(mix, band_gain(f, 1000, 4000, dip_db))
    return mix, {"speechDipDb": round(dip_db, 2), "lowpassHz": lp}
