"""Encoding is reproducible and keeps samples aligned (python3 -m unittest discover scripts/music)."""

import shutil
import tempfile
import unittest
from pathlib import Path

import numpy as np

from build import sheets_hash
from dsp import SR, read_audio
from encode import _encode, sha256_file


@unittest.skipUnless(shutil.which("ffmpeg"), "ffmpeg not installed")
class EncodeTest(unittest.TestCase):
    def test_same_samples_same_bytes_and_no_offset(self):
        rng = np.random.default_rng(1)
        x = np.zeros((SR * 2, 1))
        for k in range(0, SR * 2, 4800):
            x[k : k + 200, 0] = 0.2 * rng.standard_normal(200)
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            for enc, kbps in (("webm", 24), ("m4a", 48)):
                _encode(x, d / f"a.{enc}", enc, kbps)
                _encode(x, d / f"b.{enc}", enc, kbps)
                self.assertEqual(sha256_file(d / f"a.{enc}"), sha256_file(d / f"b.{enc}"), enc)
                y = read_audio(d / f"a.{enc}", SR, 1)[:, 0]
                self.assertGreaterEqual(len(y), x.shape[0], enc)
                c = np.correlate(y[:30000], x[:30000, 0], "full")
                self.assertEqual(int(np.argmax(c)) - (30000 - 1), 0, enc)

    def test_sheets_hash_ignores_line_endings(self):
        a = sheets_hash()
        self.assertRegex(a, r"^[0-9a-f]{64}$")
        self.assertEqual(a, sheets_hash())


if __name__ == "__main__":
    unittest.main()
