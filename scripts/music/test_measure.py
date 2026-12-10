"""The objective checks themselves: tick detector, weld, seam, loudness (python3 -m unittest discover scripts/music)."""

import subprocess
import tempfile
import unittest
from pathlib import Path

import numpy as np

from dsp import SR, loudness, write_wav16
from measure import (
    THRESHOLDS,
    image_db,
    linear_upsample2,
    longest_silence,
    seam_bump_db,
    seam_metrics,
    tick_runs,
    weld,
)

TAU = 2 * np.pi


def pluck(f0: float, seconds: float, rng: np.random.Generator) -> np.ndarray:
    """A harp-like pluck: decaying harmonics, brightest at the start."""
    t = np.arange(int(seconds * SR)) / SR
    out = sum((0.6**k) * np.sin(TAU * f0 * (k + 1) * t + rng.uniform(0, TAU)) * np.exp(-t * (3 + 2 * k)) for k in range(12)
              if f0 * (k + 1) < 12000)
    return out * np.minimum(1, t / 0.002)


class TickDetectorTest(unittest.TestCase):
    def test_catches_an_even_click_train(self):
        x = np.zeros(SR * 8)
        click = np.random.default_rng(1).standard_normal(240) * np.exp(-np.arange(240) / 40)
        for k in range(16):  # a clock: the same click every 0.5 s
            x[k * SR // 2 : k * SR // 2 + 240] += 0.3 * click
        self.assertGreaterEqual(tick_runs(np.stack([x, x], axis=1), periodic=False), 1)

    def test_lets_a_plucked_arpeggio_in_even_eighths_through(self):
        rng = np.random.default_rng(2)
        notes = [261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 349.2, 440.0, 587.3, 440.0, 349.2] * 2
        x = np.zeros(int(SR * 0.25 * len(notes)) + SR)
        for i, f in enumerate(notes):
            s = int(i * 0.25 * SR)
            p = pluck(f, 1.0, rng)
            x[s : s + len(p)] += 0.1 * p
        self.assertEqual(tick_runs(np.stack([x, x], axis=1), periodic=False), 0)

    def test_lets_steady_noise_through(self):
        x = np.random.default_rng(3).standard_normal((SR * 6, 2)) * 0.05
        self.assertEqual(tick_runs(x, periodic=True), 0)


class WeldAndSeamTest(unittest.TestCase):
    def test_equal_gain_weld_has_no_bump(self):
        n = SR * 2
        t = np.arange(n + 2 * 24000) / SR
        x = (0.3 * np.sin(TAU * 220 * t) + 0.05 * np.random.default_rng(4).standard_normal(len(t)))[:, None]
        welded = weld(x, 24000, n, 480)
        loop = welded[24000 : 24000 + n]
        self.assertLess(abs(seam_bump_db(loop, SR, 480)), 0.5)

    def test_a_cyclic_signal_has_an_invisible_seam_at_every_offset(self):
        n = SR * 2
        t = np.arange(n) / SR
        loop = (0.3 * np.sin(TAU * 5 * t) * np.sin(TAU * 440 * t))[:, None]  # whole cycles per loop
        content = np.concatenate([loop[-24000:], loop, loop[:24000]])
        dec24 = content[::2]  # a stand-in decode at 24 kHz (the signal is far below 12 kHz)
        m = seam_metrics(dec24, 24000, 24000, n, loop, SR)
        self.assertLessEqual(m["seamStepRatio"], THRESHOLDS["seamStepRatio"])
        self.assertLessEqual(m["seamResidualDb"], THRESHOLDS["seamResidualDb"])

    def test_a_hard_cut_is_caught(self):
        n = SR * 2
        t = np.arange(n) / SR
        loop = (0.3 * np.sin(TAU * 441.3 * t))[:, None]  # not a whole number of cycles: the wrap jumps
        content = np.concatenate([np.zeros((24000, 1)), loop, np.zeros((24000, 1))])  # no wrap-around margins
        m = seam_metrics(content[::2], 24000, 24000, n, loop, SR)
        self.assertGreater(m["seamStepRatio"], THRESHOLDS["seamStepRatio"])

    def test_a_texture_cut_is_caught_and_a_cyclic_noise_loop_is_not(self):
        rng = np.random.default_rng(7)
        n = SR * 2
        loop = 0.1 * rng.standard_normal((n, 1))
        good = np.concatenate([loop[-24000:], loop, loop[:24000]])  # the loop's own wrap-around as margins
        other = 0.4 * rng.standard_normal((24000, 1))
        bad = np.concatenate([other, loop, other])  # margins that are not the loop's continuation
        m_good = seam_metrics(good, SR, 24000, n, loop, SR)
        m_bad = seam_metrics(bad, SR, 24000, n, loop, SR)
        self.assertLessEqual(m_good["seamTextureErrDb"], THRESHOLDS["seamRmsDb"])
        self.assertLessEqual(m_good["seamCentroidErr"], THRESHOLDS["seamCentroid"])
        self.assertLessEqual(m_good["seamResidualDb"], THRESHOLDS["seamResidualDb"])
        self.assertGreater(m_bad["seamTextureErrDb"], THRESHOLDS["seamRmsDb"])

class LevelsTest(unittest.TestCase):
    def test_loudness_agrees_with_ffmpeg_ebur128(self):
        rng = np.random.default_rng(5)
        t = np.arange(SR * 6) / SR
        x = np.stack([0.1 * np.sin(TAU * 330 * t), 0.08 * np.sin(TAU * 550 * t)], axis=1) + 0.01 * rng.standard_normal((len(t), 2))
        ours = loudness(x, periodic=False)["lufs"]
        with tempfile.TemporaryDirectory() as tmp:
            wav = Path(tmp) / "x.wav"
            write_wav16(wav, x)
            out = subprocess.run(["ffmpeg", "-nostdin", "-i", str(wav), "-af", "ebur128", "-f", "null", "-"],
                                 capture_output=True, text=True).stderr
        theirs = float(out.rsplit("I:", 1)[1].split("LUFS")[0])
        self.assertLess(abs(ours - theirs), 0.3)

    def test_silence_runs_are_measured_cyclically(self):
        x = np.full((SR * 4, 2), 0.1)
        x[: SR] = 0
        x[-SR:] = 0  # one second at each end: two seconds across the wrap
        self.assertAlmostEqual(longest_silence(x, periodic=True), 2.0, delta=0.06)
        self.assertAlmostEqual(longest_silence(x, periodic=False), 1.0, delta=0.06)

    def test_linear_upsampling_images_high_content(self):
        t = np.arange(24000) / 24000
        high = np.sin(TAU * 9000 * t)[:, None]
        low = np.sin(TAU * 1000 * t)[:, None]
        self.assertGreater(image_db(linear_upsample2(high)), -20)
        self.assertLess(image_db(linear_upsample2(low)), -60)


if __name__ == "__main__":
    unittest.main()
