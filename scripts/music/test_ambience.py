"""Ambience loops wrap, follow their sheets and never tick (python3 -m unittest discover scripts/music)."""

import json
import unittest
from pathlib import Path

import numpy as np

from ambience import CONTINUOUS, make_ambience
from dsp import SR, band_share
from measure import tick_runs

SHEETS = Path(__file__).resolve().parent / "sheets"


def sheet(land: str) -> dict:
    return json.loads((SHEETS / f"{land}.json").read_text())


class AmbienceTest(unittest.TestCase):
    def test_every_land_wraps_with_no_step(self):
        for path in sorted(SHEETS.glob("*.json")):
            s = json.loads(path.read_text())
            x, _ = make_ambience(s, seed=7)
            self.assertEqual(x.shape[0], int(s["ambience"]["seconds"] * SR), path.stem)
            steps = np.abs(np.diff(x, axis=0)).max(axis=1)
            wrap = float(np.abs(x[0] - x[-1]).max())
            self.assertLessEqual(wrap, 3 * float(np.median(steps)) + 1e-9, path.stem)
            self.assertLessEqual(band_share(x, 1000, 4000), s["ambience"].get("speechShareMax", 0.27) + 0.005, path.stem)

    def test_deterministic_for_a_seed(self):
        a, _ = make_ambience(sheet("reef"), seed=11)
        b, _ = make_ambience(sheet("reef"), seed=11)
        self.assertTrue(np.array_equal(a, b))

    def test_reading_lands_refuse_events(self):
        s = sheet("orchard")
        s["ambience"]["layers"].append({"kind": "birds", "perMinute": 10, "levelDb": -10})
        with self.assertRaises(ValueError):
            make_ambience(s, seed=1)

    def test_cicadas_are_continuous_with_no_pulse(self):
        self.assertIn("cicadas", CONTINUOUS)
        x, _ = make_ambience(sheet("savanna"), seed=3)
        self.assertEqual(tick_runs(x, periodic=True), 0)
        # No amplitude pulse between 3 and 60 Hz in the cicada band's envelope.
        f = np.fft.rfftfreq(x.shape[0], 1 / SR)
        spec = np.fft.rfft(x.mean(axis=1))
        band = np.fft.irfft(spec * ((f > 4200) & (f < 6200)), n=x.shape[0])
        env = np.abs(band)
        env_spec = np.abs(np.fft.rfft(env - env.mean()))
        ef = np.fft.rfftfreq(len(env), 1 / SR)
        pulse = env_spec[(ef > 3) & (ef < 60)].max()
        floor = np.median(env_spec[(ef > 3) & (ef < 60)])
        self.assertLess(pulse / floor, 8.0)


if __name__ == "__main__":
    unittest.main()
