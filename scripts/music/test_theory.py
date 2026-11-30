"""Consonance by construction: the chord table and the clash finder (python3 -m unittest discover scripts/music)."""

import unittest

from theory import CHORDS, COUNT_SCALES, SCALES, chord_in_scale, dissonant_pairs, is_dissonant, voice_chord


class TheoryTest(unittest.TestCase):
    def test_no_chord_holds_a_semitone_tritone_or_major_seventh(self):
        for symbol, pcs in CHORDS.items():
            for i, a in enumerate(pcs):
                for b in pcs[i + 1 :]:
                    self.assertNotIn((b - a) % 12, (1, 6, 11), symbol)
                    self.assertNotIn((a - b) % 12, (1, 6, 11), symbol)

    def test_count_scales_are_five_notes_of_their_mode(self):
        for name, count in COUNT_SCALES.items():
            self.assertEqual(len(count), 5, name)
            self.assertTrue(set(count) <= set(SCALES[name]), name)

    def test_clashes_are_found_only_inside_an_octave(self):
        self.assertTrue(is_dissonant(60, 61))
        self.assertTrue(is_dissonant(60, 66))
        self.assertTrue(is_dissonant(60, 71))
        self.assertFalse(is_dissonant(60, 73))  # a minor ninth, more than an octave apart
        self.assertEqual(dissonant_pairs([(0, 10, 60), (5, 15, 61)]), [(5, 60, 61)])
        self.assertEqual(dissonant_pairs([(0, 10, 60), (10, 20, 61)]), [])  # one ends as the other starts

    def test_voicings_stay_in_the_chord(self):
        for symbol in ("I", "vi", "IVadd9", "Vsus4", "II", "i7"):
            notes = voice_chord(symbol, 60, 62, 3)
            self.assertTrue(all((n - 60) % 12 in CHORDS[symbol] for n in notes), symbol)
            self.assertLessEqual(notes[-1] - notes[0], 14)

    def test_chord_membership(self):
        self.assertTrue(chord_in_scale("I", SCALES["majorPentatonic"]))
        self.assertFalse(chord_in_scale("IV", SCALES["majorPentatonic"]))
        self.assertTrue(chord_in_scale("II", SCALES["lydian"]))


if __name__ == "__main__":
    unittest.main()
