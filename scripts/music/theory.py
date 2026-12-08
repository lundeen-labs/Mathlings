"""Music theory for the Wonderlings music sheets: scales, chords, voicings and the consonance rules.

Everything here is pure (no files, no randomness). Pitches are MIDI note numbers; pitch classes and
scale steps are semitones above the land's tonic.

Rules from docs/plans/specs/audio-music-sfx.md section 3.2 ("consonance by construction"):
  * every note is in the sheet's scale;
  * chords are diatonic triads, sixth, add9 or sus chords (CHORDS below);
  * no two bed notes sounding together form a minor second, a tritone or a major seventh within one
    octave (DISSONANT_WITHIN_OCTAVE).
"""

from __future__ import annotations

# The five scales the lands use (semitones above the tonic).
SCALES: dict[str, list[int]] = {
    "major": [0, 2, 4, 5, 7, 9, 11],
    "majorPentatonic": [0, 2, 4, 7, 9],
    "lydian": [0, 2, 4, 6, 7, 9, 11],
    "dorian": [0, 2, 3, 5, 7, 9, 10],
    "mixolydian": [0, 2, 4, 5, 7, 9, 10],
}

# Chord symbols -> pitch classes above the tonic, root first. Every chord here is free of minor seconds,
# tritones and major sevenths between any two of its notes (test_theory.py checks it), so any voicing is clean.
CHORDS: dict[str, list[int]] = {
    "I": [0, 4, 7],
    "Iadd9": [0, 4, 7, 2],
    "I6": [0, 4, 7, 9],
    "Isus2": [0, 2, 7],
    "ii": [2, 5, 9],
    "ii7": [2, 5, 9, 0],
    "II": [2, 6, 9],  # the Lydian major II
    "IIsus": [2, 7, 9],
    "iii": [4, 7, 11],
    "IV": [5, 9, 0],
    "IVadd9": [5, 9, 0, 7],
    "V": [7, 11, 2],
    "Vsus2": [7, 9, 2],
    "Vsus4": [7, 0, 2],
    "vi": [9, 0, 4],
    "vi7": [9, 0, 4, 7],
    "vii": [11, 2, 6],  # the Lydian minor vii (B D F# in C)
    "i": [0, 3, 7],
    "i7": [0, 3, 7, 10],
    "III": [3, 7, 10],
    "v": [7, 10, 2],
    "VII": [10, 2, 5],
}

# The five-note "count scale" each mode's lands share with the sound effects (spec 1.7): major pentatonic for
# the major family, minor pentatonic for Dorian, the flat-seventh pentatonic for Mixolydian. Every motif head
# stays inside it, so the effects that quote a land's head (travel, arrival) stay in their own scale.
COUNT_SCALES: dict[str, list[int]] = {
    "major": [0, 2, 4, 7, 9],
    "majorPentatonic": [0, 2, 4, 7, 9],
    "lydian": [0, 2, 4, 7, 9],
    "dorian": [0, 3, 5, 7, 10],
    "mixolydian": [0, 2, 4, 7, 10],
}

# Intervals (in semitones, 0-12) that may not sound together inside one octave in a bed.
DISSONANT_WITHIN_OCTAVE = {1, 6, 11}


def scale_of(name: str) -> list[int]:
    """The semitone steps of a named scale. Raises KeyError for an unknown name."""
    return SCALES[name]


def third_of(scale: list[int]) -> int:
    """The scale's third degree as semitones (3 in Dorian, 4 in the major family)."""
    return 3 if 3 in scale and 4 not in scale else 4


def chord_pcs(symbol: str) -> list[int]:
    """Pitch classes (semitones above the tonic) of a chord symbol, root first."""
    if symbol not in CHORDS:
        raise KeyError(f"unknown chord symbol {symbol!r}")
    return CHORDS[symbol]


def chord_in_scale(symbol: str, scale: list[int]) -> bool:
    """True when every note of the chord belongs to the scale."""
    return all(pc in scale for pc in chord_pcs(symbol))


def is_dissonant(a: int, b: int) -> bool:
    """True when two MIDI pitches form a minor second, tritone or major seventh within one octave."""
    d = abs(a - b)
    return d <= 12 and d in DISSONANT_WITHIN_OCTAVE


def pitch_in_scale(pitch: int, tonic: int, scale: list[int]) -> bool:
    """True when a MIDI pitch belongs to the scale built on the tonic's pitch class."""
    return (pitch - tonic) % 12 in scale


def tonic_in_octave(tonic_midi: int, octave: int) -> int:
    """The tonic's MIDI note in a given octave (C4 = 60, so octave 4 of C is 60)."""
    return 12 * (octave + 1) + tonic_midi % 12


def nearest_pitch(pc: int, tonic: int, target: float, lo: int = 0, hi: int = 127) -> int:
    """The MIDI pitch of pitch class `pc` (semitones above `tonic`'s class) nearest to `target`, within [lo, hi]."""
    base = tonic % 12 + pc
    best = None
    for octave in range(-1, 11):
        p = base + 12 * octave
        if lo <= p <= hi and (best is None or abs(p - target) < abs(best - target)):
            best = p
    if best is None:
        raise ValueError(f"no pitch class {pc} in [{lo}, {hi}]")
    return best


def voice_chord(symbol: str, tonic: int, center: int, voices: int, prev: list[int] | None = None) -> list[int]:
    """A close voicing of a chord near `center` (MIDI), moving as little as possible from `prev`.

    Input: chord symbol, the tonic MIDI note, a register centre, how many notes (3 or 4), the previous
    voicing. Returns sorted MIDI pitches. Tries every inversion starting a few semitones around the centre
    and keeps the one with the least total movement (or nearest the centre when there is no previous chord).
    """
    pcs = chord_pcs(symbol)
    best: list[int] | None = None
    best_cost = float("inf")
    for start in range(len(pcs)):
        order = pcs[start:] + pcs[:start]
        while len(order) < voices:
            order = order + order  # double notes when the chord has fewer pitch classes than voices
        order = order[:voices]
        for low in range(center - 9, center + 3):
            if (low - tonic) % 12 != order[0]:
                continue
            notes = [low]
            for pc in order[1:]:
                p = notes[-1] + 1
                while (p - tonic) % 12 != pc:
                    p += 1
                notes.append(p)
            if notes[-1] - notes[0] > 14:
                continue
            if prev:
                cost = sum(abs(a - b) for a, b in zip(sorted(notes), sorted(prev), strict=False))
            else:
                cost = abs(sum(notes) / len(notes) - center)
            if cost < best_cost:
                best, best_cost = notes, cost
    if best is None:
        raise ValueError(f"cannot voice {symbol} near {center}")
    return sorted(best)


def dissonant_pairs(notes: list[tuple[int, int, int]]) -> list[tuple[int, int, int]]:
    """Every pair of overlapping notes that clashes. Input: (start, end, pitch) triples (end exclusive).

    Returns (time, pitch_a, pitch_b) for each clash, so a failing rule can say where. Sweeps the notes
    in start order and compares each with the notes still sounding.
    """
    events = sorted(notes)
    clashes: list[tuple[int, int, int]] = []
    active: list[tuple[int, int, int]] = []
    for start, end, pitch in events:
        active = [n for n in active if n[1] > start]
        for _s, _e, other in active:
            if is_dissonant(pitch, other):
                clashes.append((start, other, pitch))
        active.append((start, end, pitch))
    return clashes
