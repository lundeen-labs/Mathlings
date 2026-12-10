"""Signal processing for the music pipeline: zero-phase FFT filters, BS.1770 loudness, true peak, file I/O.

Loops are periodic, so every filter here works on one period in the frequency domain (circular
convolution): the output is exactly what a filter would give on the endlessly repeating loop, and the
filtered loop still wraps seamlessly. One-shot cues are padded with silence first.

Loudness follows ITU-R BS.1770-4 (K-weighting, 400 ms gating blocks, absolute -70 LUFS and relative
-10 LU gates) and EBU Tech 3342 for the loudness range. `ffmpeg -af ebur128` cross-checks it in
test_dsp.py and in every build's report.
"""

from __future__ import annotations

import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 48000

# BS.1770 K-weighting at 48 kHz: a high shelf, then the RLB high-pass.
_K1_B = [1.53512485958697, -2.69169618940638, 1.19839281085285]
_K1_A = [1.0, -1.69065929318241, 0.73248077421585]
_K2_B = [1.0, -2.0, 1.0]
_K2_A = [1.0, -1.99004745483398, 0.99007225036621]


def db(x: float) -> float:
    """Decibels of an amplitude ratio (-inf for 0)."""
    return float(20 * np.log10(x)) if x > 0 else float("-inf")


def from_db(d: float) -> float:
    """Amplitude ratio of a decibel value."""
    return float(10 ** (d / 20))


def freqs(n: int, sr: int = SR) -> np.ndarray:
    return np.fft.rfftfreq(n, 1.0 / sr)


def apply_response(x: np.ndarray, response: np.ndarray) -> np.ndarray:
    """Multiply a periodic signal's spectrum (per channel) by a response sampled at rfftfreq(len(x))."""
    spec = np.fft.rfft(x, axis=0)
    spec *= response[:, None] if x.ndim == 2 else response
    return np.fft.irfft(spec, n=x.shape[0], axis=0)


def lowpass(f: np.ndarray, fc: float, order: int = 8) -> np.ndarray:
    """Butterworth magnitude, zero phase."""
    return 1.0 / np.sqrt(1.0 + (f / fc) ** (2 * order))


def highpass(f: np.ndarray, fc: float, order: int = 2) -> np.ndarray:
    r = np.maximum(f, 1e-9) / fc
    return r**order / np.sqrt(1.0 + r ** (2 * order))


def band_gain(f: np.ndarray, lo: float, hi: float, gain_db: float, edge_octaves: float = 0.35) -> np.ndarray:
    """A smooth shelf-edged band of `gain_db` between lo and hi (raised-cosine edges in log frequency)."""
    lf = np.log2(np.maximum(f, 1.0))
    a, b = np.log2(lo), np.log2(hi)
    w = np.zeros_like(f)
    inside = (lf >= a) & (lf <= b)
    w[inside] = 1.0
    for edge, direction in ((a, -1), (b, 1)):
        zone = (lf - edge) * direction
        m = (zone > 0) & (zone < edge_octaves)
        w[m] = np.maximum(w[m], 0.5 * (1 + np.cos(np.pi * zone[m] / edge_octaves)))
    return 10 ** (gain_db * w / 20)


def biquad_response(b: list[float], a: list[float], f: np.ndarray, sr: int = SR) -> np.ndarray:
    z = np.exp(-1j * 2 * np.pi * f / sr)
    return (b[0] + b[1] * z + b[2] * z * z) / (a[0] + a[1] * z + a[2] * z * z)


def k_weight(x: np.ndarray, periodic: bool) -> np.ndarray:
    """K-weighted copy of x. Periodic: circular (steady state). Otherwise padded with 1 s of silence."""
    pad = 0 if periodic else SR
    y = np.concatenate([x, np.zeros((pad, x.shape[1]))]) if pad else x
    f = freqs(y.shape[0])
    h = biquad_response(_K1_B, _K1_A, f) * biquad_response(_K2_B, _K2_A, f)
    spec = np.fft.rfft(y, axis=0) * h[:, None]
    return np.fft.irfft(spec, n=y.shape[0], axis=0)


def _block_powers(kx: np.ndarray, window: int, hop: int, periodic: bool) -> np.ndarray:
    """Mean square per block, summed over channels (BS.1770 channel weights are 1 for L and R)."""
    sq = (kx**2).sum(axis=1)
    n = len(sq)
    if periodic:
        c = np.concatenate([[0.0], np.cumsum(np.concatenate([sq, sq[:window]]))])
        starts = np.arange(0, n, hop)
    else:
        c = np.concatenate([[0.0], np.cumsum(sq)])
        starts = np.arange(0, max(1, n - window + 1), hop)
    return (c[starts + window] - c[starts]) / window


def _lufs(power: np.ndarray) -> np.ndarray:
    with np.errstate(divide="ignore"):
        return -0.691 + 10 * np.log10(np.maximum(power, 1e-20))


def loudness(x: np.ndarray, periodic: bool) -> dict:
    """Integrated loudness, momentary and short-term maxima, loudness range. x: (frames, 2) float."""
    kx = k_weight(x, periodic)
    if not periodic:
        kx = kx[: x.shape[0] + SR]  # keep the 1 s pad: the windows may end in it
    return loudness_kw(kx, periodic)


def loudness_kw(kx: np.ndarray, periodic: bool) -> dict:
    """loudness() of a signal that is already K-weighted (K-weighting is linear: a sum of weighted signals is
    the weighted sum, so gain searches can weight once)."""
    blocks = _block_powers(kx, int(0.4 * SR), int(0.1 * SR), periodic)
    lb = _lufs(blocks)
    above = blocks[lb > -70]
    integrated = float("-inf")
    if len(above):
        rel = _lufs(np.array([above.mean()]))[0] - 10
        gated = blocks[(lb > -70) & (lb > rel)]
        integrated = float(_lufs(np.array([gated.mean()]))[0])
    short = _block_powers(kx, 3 * SR, int(0.1 * SR), periodic) if kx.shape[0] >= 3 * SR or periodic else blocks
    ls = _lufs(short)
    st_above = short[ls > -70]
    lra = 0.0
    if len(st_above) > 1:
        rel = _lufs(np.array([st_above.mean()]))[0] - 20
        vals = ls[(ls > -70) & (ls > rel)]
        if len(vals) > 1:
            lra = float(np.percentile(vals, 95) - np.percentile(vals, 10))
    return {
        "lufs": integrated,
        "momentaryMax": float(lb.max()),
        "shortTermMax": float(ls.max()),
        "lra": lra,
    }


def true_peak_db(x: np.ndarray, periodic: bool, factor: int = 4) -> float:
    """dBTP: the largest absolute value after 4x band-limited oversampling."""
    y = x if periodic else np.concatenate([x, np.zeros((4096, x.shape[1]))])
    n = y.shape[0]
    spec = np.fft.rfft(y, axis=0)
    up = np.zeros((n * factor // 2 + 1, y.shape[1]), dtype=complex)
    up[: spec.shape[0]] = spec
    z = np.fft.irfft(up, n=n * factor, axis=0) * factor
    return db(float(np.abs(z).max()))


def band_share(x: np.ndarray, lo: float, hi: float) -> float:
    """Fraction of the signal's energy between lo and hi Hz (all channels)."""
    spec = np.abs(np.fft.rfft(x, axis=0)) ** 2
    f = freqs(x.shape[0])
    total = spec.sum()
    return float(spec[(f >= lo) & (f < hi)].sum() / total) if total > 0 else 0.0


def centroid(x: np.ndarray) -> float:
    """Spectral centroid in Hz of a (frames, channels) signal."""
    mono = x.mean(axis=1) if x.ndim == 2 else x
    spec = np.abs(np.fft.rfft(mono * np.hanning(len(mono))))
    f = freqs(len(mono))
    return float((spec * f).sum() / max(spec.sum(), 1e-12))


def rms_db(x: np.ndarray) -> float:
    return db(float(np.sqrt(np.mean(x**2)))) if x.size else float("-inf")


# --------------------------------------------------------------------------------------------- file I/O

def read_audio(path: Path, rate: int = SR, channels: int = 2) -> np.ndarray:
    """Decode any file ffmpeg reads to (frames, channels) float64 at `rate` (ffmpeg's resampler, which, like a
    browser's decode-time resampling, is a band-limited one)."""
    out = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", str(channels), "-ar", str(rate), "pipe:1"],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(out, dtype="<f4").reshape(-1, channels).astype(np.float64)


def write_wav16(path: Path, x: np.ndarray, rate: int = SR) -> None:
    """A 16-bit PCM WAV (auditions, spectrogram input). Raises when the signal would clip."""
    if np.abs(x).max() >= 1.0:
        raise ValueError(f"{path.name}: would clip")
    data = np.round(x * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(x.shape[1])
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(data.tobytes())


def to_f32_bytes(x: np.ndarray) -> bytes:
    return np.ascontiguousarray(x, dtype="<f4").tobytes()
