"""measure_narration.py: per-speaker levels of a sprite and the worst 10th percentile (critique M1)."""

import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))

from dsp import SR, loudness  # noqa: E402
from measure_narration import clip_levels, summarise  # noqa: E402


def tone(seconds: float, amp: float) -> np.ndarray:
    t = np.arange(int(seconds * SR)) / SR
    x = amp * np.sin(2 * np.pi * 440 * t)
    return np.stack([x, x], axis=1)


class NarrationLevels(unittest.TestCase):
    def test_measures_each_clip_by_speaker_and_reports_the_quietest(self):
        loud, quiet = tone(1.0, 0.3), tone(1.0, 0.03)
        sprite = np.concatenate([loud, quiet, tone(0.2, 0.3)])
        sprite_map = {"a": [0, 1000], "b": [1000, 1000], "short": [2000, 200]}
        levels = clip_levels(sprite, sprite_map, {"a": "newton", "b": "beaker", "short": "newton"})
        self.assertEqual(sorted(levels), ["beaker", "newton"])
        self.assertEqual(len(levels["newton"]), 1)  # the 0.2 s clip is skipped
        self.assertAlmostEqual(levels["newton"][0], loudness(loud, False)["lufs"], places=3)
        data = summarise(levels)
        self.assertEqual(data["status"], "measured")
        self.assertAlmostEqual(data["narrationLufs"], round(loudness(quiet, False)["lufs"], 2), places=2)
        self.assertLess(data["perSpeaker"]["beaker"]["p10"], data["perSpeaker"]["newton"]["p10"])


if __name__ == "__main__":
    unittest.main()
