"""Compose a land's stems from its music sheet: bed, land motif, area motifs and the two cues.

A sheet (scripts/music/sheets/<land>.json) names the key, metre, tempo, chord progression and the
instruments; this module turns it into notes, checks the composition rules of
docs/plans/specs/audio-music-sfx.md section 3.2, and writes MIDI for FluidSynth.

Time: MIDI files use 8000 ticks per second (tempo 1,000,000 us per quarter, division 8000), so one tick is
exactly 0.125 ms and FluidSynth's tick arithmetic is exact. A loop is a whole number of seconds (FluidSynth's
reverb only repeats exactly then), and cycle k of a loop is cycle 0 shifted by exactly k x loop ticks.

Every choice that looks random comes from a `random.Random` seeded with the land and stem name, so the
same sheet always gives the same notes.
"""

from __future__ import annotations

import hashlib
import json
import random
from dataclasses import dataclass, field
from pathlib import Path

import mido

from theory import (
    COUNT_SCALES,
    chord_in_scale,
    chord_pcs,
    dissonant_pairs,
    is_dissonant,
    nearest_pitch,
    scale_of,
    third_of,
    voice_chord,
)

TPS = 8000  # MIDI ticks per second
HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]


class ComposeError(Exception):
    """A sheet or a generated part broke a composition rule."""


@dataclass
class Note:
    start: int  # ticks from the start of the cycle
    dur: int  # ticks
    pitch: int  # MIDI note
    vel: int  # 1..127


@dataclass
class Part:
    name: str  # e.g. "pad", "bass", "lead"
    program: int  # GM program (0-based); ignored for drums
    notes: list[Note] = field(default_factory=list)
    drum: bool = False
    pan: float = 0.0  # -1 (left) .. 1 (right)
    reverb: int = 50  # CC91 send, 0..127
    volume: int = 100  # CC7
    bed: bool = False  # True when the consonance rule for beds applies
    level: float = 0.0  # dB: this part's loudness relative to the stem's other parts (set from the sheet)
    echo: dict | None = None  # {"beats", "repeats", "decayDb"}: a circular echo applied to this part (build.py)


@dataclass
class Stem:
    name: str  # "bed", "motif", "area_<place>", "celebrate", "reward"
    parts: list[Part]
    length_ticks: int  # one cycle (loops) or the cue length
    loop: bool  # True for loops (rendered as 4 cycles)


# ----------------------------------------------------------------------------------------------- the grid

class Grid:
    """Bars and steps of a metre at a tempo. A step is a sixteenth note."""

    def __init__(self, meter: str, bpm: float):
        self.meter = meter
        self.bpm = bpm
        if meter == "4/4":
            self.steps_per_bar = 16
            step_seconds = 60.0 / bpm / 4  # a sixteenth of a quarter-note beat
            self.strong = {0, 8}
            self.beat = 4
        elif meter == "3/4":
            self.steps_per_bar = 12
            step_seconds = 60.0 / bpm / 4
            self.strong = {0}
            self.beat = 4
        elif meter == "6/8":
            self.steps_per_bar = 12
            step_seconds = 60.0 / bpm / 6  # bpm counts dotted quarters (6 sixteenths)
            self.strong = {0, 6}
            self.beat = 6
        else:
            raise ComposeError(f"unknown meter {meter}")
        self.ticks_per_step = step_seconds * TPS

    def tick(self, step: float) -> int:
        """The tick of a step position (steps may be fractional for strums)."""
        return int(round(step * self.ticks_per_step))

    def bar_seconds(self) -> float:
        return self.steps_per_bar * self.ticks_per_step / TPS

    def is_strong(self, step: int) -> bool:
        return step % self.steps_per_bar in self.strong


def loop_seconds(sheet: dict, bars: int) -> float:
    """Seconds in `bars` bars of the sheet's metre and tempo."""
    return Grid(sheet["meter"], sheet["bpm"]).bar_seconds() * bars


def seeded(*parts: str) -> random.Random:
    """A deterministic random source for one land and stem (the seed is a hash of the names)."""
    digest = hashlib.sha256("/".join(parts).encode()).digest()
    return random.Random(int.from_bytes(digest[:8], "big"))


# ------------------------------------------------------------------------------------------- the sheet

def load_sheet(land: str) -> dict:
    """Read and check one sheet. Raises ComposeError when a structural rule is broken."""
    sheet = json.loads((HERE / "sheets" / f"{land}.json").read_text(encoding="utf-8"))
    check_sheet(sheet)
    return sheet


def check_sheet(sheet: dict) -> None:
    """The sheet-level rules: tempo, whole-second loops, bar counts, progression, scale membership."""
    land = sheet["land"]
    if not 60 <= sheet["bpm"] <= 100:
        raise ComposeError(f"{land}: tempo {sheet['bpm']} outside 60-100 bpm")
    loop_bars, area_bars = sheet["loopBars"], sheet["areaBars"]
    if loop_bars % area_bars:
        raise ComposeError(f"{land}: loopBars {loop_bars} is not a multiple of areaBars {area_bars}")
    for bars, what in ((loop_bars, "loop"), (area_bars, "area loop")):
        secs = loop_seconds(sheet, bars)
        if abs(secs - round(secs)) > 1e-9:
            raise ComposeError(f"{land}: {what} of {bars} bars is {secs:.4f} s, not a whole number of seconds")
    if len(sheet["progression"]) != area_bars:
        raise ComposeError(f"{land}: the progression must have one chord per area bar ({area_bars})")
    scale = scale_of(sheet["scaleName"])
    if scale != sheet["scale"]:
        raise ComposeError(f"{land}: scale {sheet['scale']} does not match {sheet['scaleName']}")
    for symbol in sheet["progression"]:
        if not chord_in_scale(symbol, scale):
            raise ComposeError(f"{land}: chord {symbol} has notes outside the scale")
    head = sheet["motif"]["head"]
    if not 3 <= len(head) <= 6:
        raise ComposeError(f"{land}: a motif head has 3 to 6 notes")
    for h in head:
        if h % 12 not in COUNT_SCALES[sheet["scaleName"]]:
            raise ComposeError(f"{land}: motif head note {h} is outside the land's count scale")
    if any(abs(a - b) > 5 for a, b in zip(head, head[1:], strict=False)):
        raise ComposeError(f"{land}: motif head {head} leaps more than 5 semitones (read literally)")
    if head[0] % 12 not in chord_pcs(sheet["progression"][0]):
        raise ComposeError(f"{land}: the head's first note is not in the first chord")
    if sheet["activityProfile"] not in ("music", "quiet") or "bedCore" not in sheet:
        raise ComposeError(f"{land}: activityProfile and bedCore are required")


# ------------------------------------------------------------------------------------------------ registers

# The tonic placement (a MIDI centre) for a melodic instrument in a low, middle and high register. A big
# animal's area plays low, a small one's high, the same size rule as the cartoon voices.
REGISTER_CENTRES: dict[int, tuple[int, int, int]] = {
    0: (60, 67, 72),  # piano
    8: (72, 76, 81),  # celesta
    9: (76, 81, 86),  # glockenspiel
    10: (72, 77, 82),  # music box
    11: (62, 67, 72),  # vibraphone
    12: (57, 64, 70),  # marimba
    13: (72, 77, 82),  # xylophone
    14: (62, 67, 72),  # tubular bells
    15: (60, 65, 70),  # dulcimer
    24: (55, 60, 65),  # nylon guitar
    25: (55, 60, 66),  # steel guitar
    45: (55, 62, 69),  # pizzicato strings
    46: (60, 67, 74),  # harp
    48: (55, 62, 67),  # strings
    49: (55, 62, 67),
    60: (53, 58, 62),  # French horn
    68: (64, 69, 74),  # oboe
    71: (55, 62, 67),  # clarinet
    73: (67, 72, 77),  # flute
    74: (67, 72, 77),  # recorder
    75: (64, 69, 74),  # pan flute
    77: (62, 67, 69),  # shakuhachi
    79: (62, 67, 72),  # ocarina
    92: (62, 67, 72),  # bowed glass
    4: (60, 65, 72),  # electric piano
    40: (67, 72, 77),  # violin
    42: (48, 55, 60),  # cello
    52: (60, 65, 70),  # choir aahs
    98: (72, 77, 82),  # crystal
    114: (62, 67, 72),  # steel drums
    105: (57, 62, 67),  # banjo
    108: (64, 70, 76),  # kalimba
}


def register_of(target_hz: float) -> int:
    """0 (low), 1 (middle) or 2 (high) from a guide's cartoon-voice target pitch."""
    if target_hz < 125:
        return 0
    if target_hz < 200:
        return 1
    return 2


def guide_hz(cast: str) -> float:
    """A guide's cartoon voice target pitch (scripts/narration/voice-credits.json)."""
    credits = json.loads((REPO / "scripts" / "narration" / "voice-credits.json").read_text(encoding="utf-8"))
    if cast not in credits:
        raise ComposeError(f"no voice credit for {cast}")
    return float(credits[cast]["target_hz"])


# ---------------------------------------------------------------------------------------------- the bed

# Default loudness of a part relative to its stem's lead (dB), by role; a sheet's "level" overrides it.
ROLE_LEVELS: dict[str, float] = {
    "pad": -6.0, "sustain": -6.0, "bass": -8.0, "arp": -6.0, "ostinato": -6.0, "roll": -6.0, "strum": -6.0,
    "waltz": -4.0, "perc": -16.0, "counter": -8.0, "bells": -12.0, "phraseBell": -12.0, "double": -10.0,
}

def chord_at(sheet: dict, bar: int) -> str:
    """The chord symbol of a bar (the progression repeats every areaBars bars)."""
    prog = sheet["progression"]
    return prog[bar % len(prog)]


def cyclic_voicings(sheet: dict, centre: int, voices: int) -> list[list[int]]:
    """Voicings for one progression period, led smoothly and also from the last chord back to the first."""
    tonic = sheet["tonicMidi"]
    prog = sheet["progression"]
    prev: list[int] | None = None
    out: list[list[int]] = []
    for _ in range(2):  # the second pass leads chord 0 from the last chord, so the wrap is smooth too
        out = []
        for symbol in prog:
            v = voice_chord(symbol, tonic, centre, voices, prev)
            out.append(v)
            prev = v
    return out


def pitch_for(pc: int, tonic: int, target: float, lo: int, hi: int) -> int:
    return nearest_pitch(pc, tonic, target, lo, hi)


def bed_part(sheet: dict, spec: dict, grid: Grid, bars: int, rng: random.Random) -> Part:
    """One bed instrument over `bars` bars, by role (pad, bass, arp, ostinato, strum, waltz, roll, perc)."""
    role = spec["role"]
    tonic = sheet["tonicMidi"]
    spb = grid.steps_per_bar
    vel0 = spec.get("velocity", 45)
    part = Part(
        name=spec.get("name", role),
        program=spec.get("program", 0),
        drum="drum" in spec or role == "perc",
        pan=spec.get("pan", 0.0),
        reverb=spec.get("reverb", 60),
        volume=spec.get("volume", 100),
        bed=role != "perc",
        level=spec.get("level", ROLE_LEVELS.get(role, -6.0)),
    )
    period = sheet["areaBars"]

    def vel(base: int) -> int:
        return max(30, min(80, base + rng.randint(-3, 3)))

    def add(step: float, dur_steps: float, pitch: int, v: int) -> None:
        start = grid.tick(step)
        end = grid.tick(step + dur_steps)
        part.notes.append(Note(start, max(1, end - start), pitch, v))

    if role in ("pad", "sustain"):
        voicings = cyclic_voicings(sheet, spec["centre"], spec.get("voices", 3))
        restrike = spec.get("restrike", 1)  # strikes per bar
        for bar in range(bars):
            v = voicings[bar % period]
            seg = spb / restrike
            for k in range(restrike):
                for p in v:
                    add(bar * spb + k * seg, seg, p, vel(vel0 - (4 if k else 0)))
    elif role == "bass":
        pattern = spec.get("pattern", "1")
        prev = spec.get("centre", 43)
        for bar in range(bars):
            pcs = chord_pcs(chord_at(sheet, bar))
            root = pitch_for(pcs[0], tonic, prev, 38, 55)  # D2-G3: above most of the bed's 140 Hz high-pass
            prev = root
            fifth = pitch_for(pcs[2] if len(pcs) > 2 else pcs[0], tonic, root + 5, 38, 58)
            hits: list[tuple[int, int, int]]
            if pattern == "1":
                hits = [(0, spb, root)]
            elif pattern == "1-3":  # 4/4: root, then the fifth on beat 3
                hits = [(0, 8, root), (8, 8, fifth if bar % 2 else root)]
            elif pattern == "1-4":  # 6/8: root, then the fifth on the second dotted beat
                hits = [(0, 6, root), (6, 6, fifth)]
            elif pattern == "1-3w":  # 3/4: root, then the fifth on beat 3
                hits = [(0, 8, root), (8, 4, fifth)]
            else:
                raise ComposeError(f"unknown bass pattern {pattern}")
            for st, du, p in hits:
                add(bar * spb + st, du, p, vel(vel0))
    elif role in ("arp", "ostinato", "roll"):
        voicings = cyclic_voicings(sheet, spec["centre"], 3)
        patterns = spec["patterns"]  # one per progression repeat, cycling
        rate = spec.get("rate", 2)  # steps between notes
        ring = spec.get("ring", 2.0)  # note length in units of `rate`
        offsets = spec.get("offsets")  # optional explicit onsets (steps) per bar
        for bar in range(bars):
            v = voicings[bar % period]
            tones = []
            for octave in range(spec.get("octaves", 2)):
                tones += [p + 12 * octave for p in v]
            pat = patterns[(bar // period) % len(patterns)]
            onsets = offsets if offsets else list(range(0, spb, rate))
            for i, st in enumerate(onsets):
                idx = pat[i % len(pat)]
                if idx is None:
                    continue
                p = tones[idx % len(tones)]
                dur = min(rate * ring, spb - st)
                accent = 5 if grid.is_strong(st) else 0
                add(bar * spb + st, dur, p, vel(vel0 + accent))
    elif role == "strum":
        voicings = cyclic_voicings(sheet, spec["centre"], spec.get("voices", 4))
        strokes = spec["strokes"]  # per bar: [step, velocity offset, "d"|"u"], cycling over bar variants
        for bar in range(bars):
            v = voicings[bar % period]
            variant = strokes[bar % len(strokes)]
            for i, (st, dv, direction) in enumerate(variant):
                nxt = variant[i + 1][0] if i + 1 < len(variant) else spb
                order = v if direction == "d" else list(reversed(v))
                for k, p in enumerate(order):
                    add(bar * spb + st + k * 0.12, max(1.0, nxt - st - k * 0.12), p, vel(vel0 + dv - k))
    elif role == "waltz":
        voicings = cyclic_voicings(sheet, spec["centre"], 3)
        prev = spec.get("bassCentre", 50)
        for bar in range(bars):
            pcs = chord_pcs(chord_at(sheet, bar))
            root = pitch_for(pcs[0], tonic, prev, 40, 55)
            prev = root
            add(bar * spb, 4, root, vel(vel0 + 4))
            for st in (4, 8):
                for p in voicings[bar % period]:
                    add(bar * spb + st, 3, p, vel(vel0 - 4))
    elif role == "perc":
        bars_spec = spec["bars"]  # a list of bars, each a list of [step, drum note, velocity]
        for bar in range(bars):
            for st, note, v in bars_spec[bar % len(bars_spec)]:
                add(bar * spb + st, 2, note, max(30, min(80, v)))
    else:
        raise ComposeError(f"unknown bed role {role}")
    return part


# --------------------------------------------------------------------------------------------- melodies

# Rhythm templates per metre: one bar each, as (onset step, length in steps).
TEMPLATES: dict[str, dict[str, list[tuple[int, int]]]] = {
    "4/4": {
        "qqqq": [(0, 4), (4, 4), (8, 4), (12, 4)],
        "eeqqq": [(0, 2), (2, 2), (4, 4), (8, 4), (12, 4)],
        "qqh": [(0, 4), (4, 4), (8, 8)],
        "qeeh": [(0, 4), (4, 2), (6, 2), (8, 8)],
        "hqq": [(0, 8), (8, 4), (12, 4)],
        "q.eh": [(0, 6), (6, 2), (8, 8)],
        "eeeeh": [(0, 2), (2, 2), (4, 2), (6, 2), (8, 8)],
        "qqeeq": [(0, 4), (4, 4), (8, 2), (10, 2), (12, 4)],
        "eqeqq": [(0, 2), (2, 4), (6, 2), (8, 4), (12, 4)],  # syncopated
        "qeqeq": [(0, 4), (4, 2), (6, 4), (10, 2), (12, 4)],  # syncopated
        "hh": [(0, 8), (8, 8)],
        "h.q": [(0, 12), (12, 4)],
        "w": [(0, 16)],
        "eeeeeeee": [(0, 2), (2, 2), (4, 2), (6, 2), (8, 2), (10, 2), (12, 2), (14, 2)],
    },
    "3/4": {
        "qqq": [(0, 4), (4, 4), (8, 4)],
        "eeqq": [(0, 2), (2, 2), (4, 4), (8, 4)],
        "hq": [(0, 8), (8, 4)],
        "qh": [(0, 4), (4, 8)],
        "q.eq": [(0, 6), (6, 2), (8, 4)],
        "qeeq": [(0, 4), (4, 2), (6, 2), (8, 4)],
        "eqeq": [(0, 2), (2, 4), (6, 2), (8, 4)],  # syncopated
        "h.": [(0, 12)],
        "eeeeee": [(0, 2), (2, 2), (4, 2), (6, 2), (8, 2), (10, 2)],
        "qqee": [(0, 4), (4, 4), (8, 2), (10, 2)],
    },
    "6/8": {
        "qeqe": [(0, 4), (4, 2), (6, 4), (10, 2)],
        "q.q.": [(0, 6), (6, 6)],
        "eeeq.": [(0, 2), (2, 2), (4, 2), (6, 6)],
        "q.eee": [(0, 6), (6, 2), (8, 2), (10, 2)],
        "qeq.": [(0, 4), (4, 2), (6, 6)],
        "eeeeee": [(0, 2), (2, 2), (4, 2), (6, 2), (8, 2), (10, 2)],
        "eqeq.": [(0, 2), (2, 4), (6, 6)],  # syncopated
        "d.h.": [(0, 12)],
        "qeqee": [(0, 4), (4, 2), (6, 4), (10, 1), (11, 1)],
    },
}
# The last bar of a phrase: a long note, then a breath.
END_TEMPLATES: dict[str, list[list[tuple[int, int]]]] = {
    "4/4": [[(0, 12)], [(0, 4), (4, 10)], [(0, 2), (2, 2), (4, 10)], [(0, 8)], [(0, 4), (4, 8)]],
    "3/4": [[(0, 10)], [(0, 4), (4, 6)], [(0, 8)], [(0, 2), (2, 2), (4, 6)]],
    "6/8": [[(0, 10)], [(0, 4), (4, 2), (6, 4)], [(0, 6)], [(0, 6), (6, 4)]],
}
SYNCOPATED = {"eqeqq", "qeqeq", "eqeq", "eqeq."}

# Melodic styles: which templates, how many notes per bar, direction and articulation.
STYLES: dict[str, dict] = {
    "flowing": {"onsets": (3, 5), "art": 0.92, "dir": 0},
    "bouncy": {"onsets": (4, 8), "art": 0.5, "dir": 0},
    "syncopated": {"onsets": (3, 5), "art": 0.75, "dir": 0, "sync": True},
    "sustained": {"onsets": (1, 3), "art": 1.0, "dir": 0},
    "sparse": {"onsets": (1, 2), "art": 1.0, "dir": 0},
    "climbing": {"onsets": (3, 5), "art": 0.85, "dir": 1},
    "arpeggio": {"onsets": (3, 6), "art": 1.0, "dir": 0, "chordTones": True},
    "staccato": {"onsets": (3, 6), "art": 0.45, "dir": 0},
    "calm": {"onsets": (2, 3), "art": 1.0, "dir": -1},
}


def realize_head(head: list[int], base: int) -> list[int]:
    """Head semitones -> MIDI pitches, folding octaves so no leap exceeds 5 semitones (7,0,2,4 -> 7-12,0,2,4)."""
    best: list[int] | None = None
    for first_shift in (0, -12, 12):
        pitches = [base + head[0] + first_shift]
        for h in head[1:]:
            options = [base + h + 12 * k for k in (-1, 0, 1)]
            pitches.append(min(options, key=lambda p: (abs(p - pitches[-1]), abs(p - base))))
        leaps = max(abs(a - b) for a, b in zip(pitches, pitches[1:], strict=False))
        if leaps <= 5 and (best is None or abs(sum(pitches) / len(pitches) - base - 5) < abs(sum(best) / len(best) - base - 5)):
            best = pitches
    if best is None:
        raise ComposeError(f"head {head} has a leap over 5 semitones in every octave folding")
    return best


@dataclass
class MelodyContext:
    sheet: dict
    grid: Grid
    tonic: int  # the melody's tonic MIDI note (its register)
    scale: list[int]
    lo: int
    hi: int
    style: dict
    vel: int


def scale_pitches(ctx: MelodyContext) -> list[int]:
    return [p for p in range(ctx.lo, ctx.hi + 1) if (p - ctx.tonic) % 12 in ctx.scale]


def chord_pitches(ctx: MelodyContext, bar: int) -> list[int]:
    pcs = set(chord_pcs(chord_at(ctx.sheet, bar)))
    return [p for p in range(ctx.lo, ctx.hi + 1) if (p - ctx.tonic) % 12 in pcs]


def pick_rhythm(ctx: MelodyContext, rng: random.Random, final: bool, at_least: int = 0) -> list[tuple[int, int]]:
    """One bar's rhythm for the style. `at_least`: the bar opens a phrase with a head of that many notes, so it
    needs at least that many onsets (the head sets the first bar's rhythm, as a motif does)."""
    if final and not at_least:
        return list(rng.choice(END_TEMPLATES[ctx.grid.meter]))
    lo, hi = ctx.style["onsets"]
    if at_least:
        fits = [n for n, t in TEMPLATES[ctx.grid.meter].items() if at_least <= len(t) <= at_least + 2]
        return list(TEMPLATES[ctx.grid.meter][rng.choice(fits)])
    names = [n for n, t in TEMPLATES[ctx.grid.meter].items() if lo <= len(t) <= hi]
    if ctx.style.get("sync"):
        sync = [n for n in names if n in SYNCOPATED]
        names = sync + names[: max(1, len(names) // 3)]
    return list(TEMPLATES[ctx.grid.meter][rng.choice(names)])


def gen_phrase(
    ctx: MelodyContext,
    first_bar: int,
    bars: int,
    opening: list[int],
    cadence_pcs: set[int],
    next_start: int,
    rng: random.Random,
) -> list[Note] | None:
    """One phrase. `opening` are fixed first pitches (the head); returns None when the rules cannot be met."""
    spb = ctx.grid.steps_per_bar
    onsets: list[tuple[int, int]] = []  # (absolute step, length)
    for b in range(bars):
        head_bar = b == 0 and len(opening) > 0
        for st, du in pick_rhythm(ctx, rng, final=(b == bars - 1), at_least=len(opening) if head_bar else 0):
            onsets.append(((first_bar + b) * spb + st, du))
    if len(onsets) < len(opening) + 1:
        return None
    pitches: list[int] = []
    in_scale = scale_pitches(ctx)
    for i, (st, du) in enumerate(onsets):
        bar = st // spb
        chord_tones = chord_pitches(ctx, bar)
        # Chord tones on strong beats, on long notes (two beats or more) and in arpeggio styles; elsewhere any
        # note of the scale may pass between them.
        need_chord = ctx.grid.is_strong(st) or du >= 2 * ctx.grid.beat or ctx.style.get("chordTones")
        if i < len(opening):
            p = opening[i]
            if need_chord and p not in chord_tones:
                return None
            pitches.append(p)
            continue
        prev = pitches[-1] if pitches else (ctx.lo + ctx.hi) // 2
        last = i == len(onsets) - 1
        if last:
            cands = [p for p in chord_tones if (p - ctx.tonic) % 12 in cadence_pcs]
            if not cands:  # the cadence note over a chord without it: a suspension, never a semitone rub
                cands = [p for p in in_scale if (p - ctx.tonic) % 12 in cadence_pcs
                         and not any(is_dissonant(p, c) or is_dissonant(p + 12, c) or is_dissonant(p, c + 12)
                                     for c in chord_tones)]
        else:
            cands = chord_tones if need_chord else in_scale
        scored = []
        for p in cands:
            d = p - prev
            if abs(d) > 5:
                continue
            cost = abs(d) * 0.45 + (1.2 if d == 0 else 0.0) + rng.random() * 0.9
            if ctx.style["dir"] and d and (d > 0) != (ctx.style["dir"] > 0):
                cost += 0.8
            if last:
                cost += 0.25 * max(0, abs(p - next_start) - 5)
            scored.append((cost, p))
        if last:  # a phrase's last note leads back to the head: never a leap over a fifth into it
            near = [(c, p) for c, p in scored if abs(p - next_start) <= 7]
            scored = near
        if not scored:
            return None
        pitches.append(min(scored)[1])
    notes = []
    art = ctx.style["art"]
    for i, ((st, du), p) in enumerate(zip(onsets, pitches, strict=True)):
        accent = 6 if ctx.grid.is_strong(st) else 0
        v = max(30, min(80, ctx.vel + accent + rng.randint(-3, 3)))
        length = max(1.0, du * art) if i < len(onsets) - 1 else du
        start = ctx.grid.tick(st)
        notes.append(Note(start, max(1, ctx.grid.tick(st + length) - start), p, v))
    return notes


def transpose_in_scale(pitches: list[int], steps: int, ctx: MelodyContext) -> list[int]:
    """Move pitches by scale steps (a diatonic sequence)."""
    table = scale_pitches(ctx)
    out = []
    for p in pitches:
        if p not in table:
            return []
        i = table.index(p) + steps
        if not 0 <= i < len(table):
            return []
        out.append(table[i])
    return out


def compose_melody(
    sheet: dict,
    grid: Grid,
    tonic: int,
    head: list[int],
    bars: int,
    style_name: str,
    vel: int,
    rng: random.Random,
    form: str,
) -> list[Note]:
    """A melody of `bars` bars in phrases: A A' B A'' (4 phrases) or A B A' (3) or A A' (2)."""
    scale = sheet["scale"]
    head_p = realize_head(head, tonic)
    lo = min(head_p) - 3
    hi = lo + 14
    if hi < max(head_p) + 2:
        hi = max(head_p) + 2
        lo = hi - 14
    style = dict(STYLES[style_name])
    ctx = MelodyContext(sheet, grid, tonic, scale, lo, hi, style, vel)
    n_phr = {"AA'BA''": 4, "ABA'": 3, "AA'": 2}[form]
    if bars % n_phr:
        raise ComposeError(f"{bars} bars do not split into {n_phr} phrases")
    pb = bars // n_phr
    third = third_of(scale)
    ends = {0, third, 7}
    kinds = {4: ["A", "A", "B", "A"], 3: ["A", "B", "A"], 2: ["A", "A"]}[n_phr]
    for _attempt in range(400):
        notes: list[Note] = []
        ok = True
        for k, kind in enumerate(kinds):
            final = k == n_phr - 1
            cadence = ends if final else set(chord_pcs(chord_at(sheet, (k + 1) * pb - 1)))
            # An A phrase states the head, or (when its first bar's chord does not hold the head's first note)
            # the nearest diatonic sequence of it; a B phrase starts from a sequence a step or two away.
            # A B phrase that no sequence fits starts freely (a contrast is what B is for).
            shifts = [0, -1, 1, -2, 2, 3, -3] if kind == "A" else rng.sample([2, -2, 1, 3, -1, -3], 6) + [None]
            phrase = None
            for steps in shifts:
                opening = [] if steps is None else head_p if steps == 0 else transpose_in_scale(head_p, steps, ctx)
                if not opening and steps is not None:
                    continue
                if opening and notes and abs(opening[0] - notes[-1].pitch) > 7:
                    continue  # never a leap over a fifth from one phrase into the next
                for _try in range(6):
                    phrase = gen_phrase(ctx, k * pb, pb, opening, cadence, head_p[0], rng)
                    if phrase is not None:
                        break
                if phrase is not None:
                    break
            if phrase is None:
                ok = False
                break
            notes += phrase
        if ok and not melody_violations(notes, ctx, wrap=True):
            return notes
    raise ComposeError(f"{sheet['land']}: no melody met the rules for head {head} ({style_name})")


def melody_violations(notes: list[Note], ctx: MelodyContext, wrap: bool) -> list[str]:
    """The melody rules of section 3.2. Returns a list of problems (empty = fine)."""
    out = []
    pitches = [n.pitch for n in notes]
    if max(pitches) - min(pitches) > 14:
        out.append(f"span {max(pitches) - min(pitches)} > 14")
    for p in pitches:
        if (p - ctx.tonic) % 12 not in ctx.scale:
            out.append(f"{p} outside the scale")
    moves = [abs(a - b) for a, b in zip(pitches, pitches[1:], strict=False)]
    if wrap:
        moves.append(abs(pitches[0] - pitches[-1]))
    if any(m > 7 for m in moves):
        out.append(f"a leap of {max(moves)} semitones")
    table = scale_pitches(ctx)
    pairs = list(zip(pitches, pitches[1:], strict=False)) + ([(pitches[-1], pitches[0])] if wrap else [])

    def is_step(a: int, b: int) -> bool:  # a move of at most 2 semitones, or to the next note of the scale
        if abs(a - b) <= 2:
            return True
        return a in table and b in table and abs(table.index(a) - table.index(b)) == 1

    steps = sum(1 for a, b in pairs if is_step(a, b))
    if moves and steps / len(moves) < 0.4:
        out.append(f"only {steps}/{len(moves)} moves are steps")
    third = third_of(ctx.scale)
    if (pitches[-1] - ctx.tonic) % 12 not in {0, third, 7}:
        out.append("does not end on degree 1, 3 or 5")
    vels = [n.vel for n in notes]
    if any(v < 30 or v > 80 for v in vels):
        out.append("velocity outside 30-80")
    if any(abs(a - b) > 20 for a, b in zip(vels, vels[1:], strict=False)):
        out.append("a velocity jump over 20")
    return out


# --------------------------------------------------------------------------------------- stems for a land

def motif_tonic(sheet: dict, program: int, register: int | None = None, centre: int | None = None) -> int:
    """Where the melody's tonic sits: an explicit centre, or the instrument's register centre."""
    if centre is None:
        centre = REGISTER_CENTRES.get(program, (60, 67, 72))[1 if register is None else register]
    return nearest_pitch(0, sheet["tonicMidi"], centre, 36, 96)


def compose_bed(sheet: dict) -> Stem:
    grid = Grid(sheet["meter"], sheet["bpm"])
    bars = sheet["loopBars"]
    rng = seeded(sheet["land"], "bed")
    parts = [bed_part(sheet, spec, grid, bars, rng) for spec in sheet["bed"]]
    stem = Stem("bed", parts, grid.tick(bars * grid.steps_per_bar), loop=True)
    check_bed(sheet, stem)
    return stem


def check_bed(sheet: dict, stem: Stem) -> None:
    """No clash between bed notes; every pitched note in the scale; percussion rules."""
    tonic, scale = sheet["tonicMidi"], sheet["scale"]
    triples = []
    for part in stem.parts:
        if part.drum:
            check_percussion(sheet, part)
            continue
        for n in part.notes:
            if (n.pitch - tonic) % 12 not in scale:
                raise ComposeError(f"{sheet['land']} bed {part.name}: {n.pitch} outside the scale")
            triples.append((n.start, n.start + n.dur, n.pitch))
    clashes = dissonant_pairs(triples)
    if clashes:
        raise ComposeError(f"{sheet['land']} bed clashes: {clashes[:5]}")


def check_percussion(sheet: dict, part: Part) -> None:
    """At most 4 hits a bar, never the same drum on every beat for more than 2 bars, no wood blocks or claves."""
    grid = Grid(sheet["meter"], sheet["bpm"])
    bar_ticks = grid.tick(grid.steps_per_bar)
    if any(n.pitch in (75, 76, 77, 42, 44, 46) for n in part.notes):
        raise ComposeError(f"{sheet['land']}: claves, wood blocks and hi-hats are tick-like (spec 1.8)")
    bars: dict[int, list[Note]] = {}
    for n in part.notes:
        bars.setdefault(n.start // bar_ticks, []).append(n)
    for b, hits in bars.items():
        if len(hits) > 4:
            raise ComposeError(f"{sheet['land']}: {len(hits)} percussion hits in bar {b}")
    beats = [grid.tick(s) for s in range(0, grid.steps_per_bar, grid.beat)]
    run = 0
    for b in sorted(bars):
        notes_by_time = {(n.start - b * bar_ticks): n.pitch for n in bars[b]}
        same = len({notes_by_time.get(t) for t in beats}) == 1 and all(t in notes_by_time for t in beats)
        run = run + 1 if same else 0
        if run > 2:
            raise ComposeError(f"{sheet['land']}: the same drum on every beat for more than 2 bars")


def extra_layers(sheet: dict, grid: Grid, bars: int, layers: list[dict], melody: list[Note], rng: random.Random) -> list[Part]:
    """Optional parts beside a melody: a counter-line, far bells, a phrase-end bell, a doubling, percussion."""
    out = []
    spb = grid.steps_per_bar
    tonic = sheet["tonicMidi"]
    for spec in layers:
        role = spec["role"]
        part = Part(spec.get("name", role), spec.get("program", 0), pan=spec.get("pan", 0.0),
                    reverb=spec.get("reverb", 70), volume=spec.get("volume", 100), drum=role == "perc",
                    level=spec.get("level", ROLE_LEVELS.get(role, -8.0)), echo=spec.get("echo"))
        v0 = spec.get("velocity", 36)
        if role == "counter":  # a sustained chord tone per bar (the chord's third or root), soft
            prev = spec["centre"]
            for bar in range(bars):
                pcs = chord_pcs(chord_at(sheet, bar))
                pc = pcs[1] if bar % 2 == 0 else pcs[0]
                p = nearest_pitch(pc, tonic, prev, spec["centre"] - 7, spec["centre"] + 7)
                prev = p
                st = grid.tick(bar * spb)
                part.notes.append(Note(st, grid.tick((bar + 1) * spb) - st, p, max(30, min(80, v0 + rng.randint(-2, 2)))))
        elif role == "bells":  # one far bell at the start of each phrase
            every = spec.get("everyBars", 2)
            for bar in range(0, bars, every):
                pcs = chord_pcs(chord_at(sheet, bar))
                p = nearest_pitch(pcs[0] if (bar // every) % 2 == 0 else pcs[2 % len(pcs)], tonic, spec["centre"], 48, 96)
                st = grid.tick(bar * spb)
                part.notes.append(Note(st, grid.tick(bar * spb + spb) - st, p, v0))
        elif role == "phraseBell":  # two quick strikes of the fifth at the end of each phrase (a tram bell)
            every = spec.get("everyBars", 4)
            p = nearest_pitch(7, tonic, spec["centre"], 60, 100)
            for bar in range(every - 1, bars, every):
                for k, off in enumerate((spb - 4, spb - 2)):
                    st = grid.tick(bar * spb + off)
                    part.notes.append(Note(st, grid.tick(2), p, max(30, v0 - 4 * k)))
        elif role == "double":  # the melody's strong-beat notes an octave (or two) lower
            shift = spec.get("shift", -12)
            for n in melody:
                step = round(n.start / grid.ticks_per_step)
                if grid.is_strong(step):
                    part.notes.append(Note(n.start, n.dur, n.pitch + shift, max(30, min(80, n.vel - 6))))
        elif role == "perc":
            for bar in range(bars):
                for st, note, v in spec["bars"][bar % len(spec["bars"])]:
                    t = grid.tick(bar * spb + st)
                    part.notes.append(Note(t, grid.tick(2), note, max(30, min(80, v))))
            check_percussion(sheet, part)
        else:
            raise ComposeError(f"unknown layer role {role}")
        out.append(part)
    return out


def compose_motif(sheet: dict) -> Stem:
    grid = Grid(sheet["meter"], sheet["bpm"])
    spec = sheet["motif"]
    bars = sheet["loopBars"]
    rng = seeded(sheet["land"], "motif")
    tonic = motif_tonic(sheet, spec["program"], centre=spec.get("centre"))
    melody = compose_melody(sheet, grid, tonic, spec["head"], bars, spec.get("style", "flowing"),
                            spec.get("velocity", 58), rng, spec.get("form", "AA'BA''"))
    lead = Part("lead", spec["program"], melody, pan=spec.get("pan", 0.0), reverb=spec.get("reverb", 60),
                echo=spec.get("echo"))
    parts = [lead] + extra_layers(sheet, grid, bars, spec.get("layers", []), melody, rng)
    return Stem("motif", parts, grid.tick(bars * grid.steps_per_bar), loop=True)


def compose_area(sheet: dict, place: str) -> Stem:
    grid = Grid(sheet["meter"], sheet["bpm"])
    spec = sheet["areas"][place]
    bars = sheet["areaBars"]
    rng = seeded(sheet["land"], "area", place)
    register = register_of(guide_hz(spec["cast"]))
    tonic = motif_tonic(sheet, spec["program"], register=register, centre=spec.get("centre"))
    melody = compose_melody(sheet, grid, tonic, sheet["motif"]["head"], bars, spec.get("style", "flowing"),
                            spec.get("velocity", 56), rng, "AA'")
    lead = Part("lead", spec["program"], melody, pan=spec.get("pan", 0.0), reverb=spec.get("reverb", 60),
                echo=spec.get("echo"))
    parts = [lead] + extra_layers(sheet, grid, bars, spec.get("layers", []), melody, rng)
    return Stem(f"area_{place}", parts, grid.tick(bars * grid.steps_per_bar), loop=True)


CUE_TAIL = 0.5  # seconds between the last note's release and the cue's end (the ring dies, then a fade)


def compose_cue(sheet: dict, kind: str, world_head: list[int]) -> Stem:
    """The celebration cue (the land's motif head, harmonised, with a sparkle) or the reward cue (the World's
    head on the land's lead over its tonic chord). Absolute times; a held final tonic; then CUE_TAIL seconds of
    ring. Lengths come from the sheet: celebrate 1.8 s and reward 2.2 s, so a mastery moment that earns a
    reward too stays inside one shared 4 s (critique H3)."""
    spec = sheet["cues"][kind]
    seconds = spec["seconds"]
    tonic_m = sheet["tonicMidi"]
    scale = sheet["scale"]
    lead_prog = sheet["motif"]["program"]
    lead_tonic = motif_tonic(sheet, lead_prog, centre=sheet["motif"].get("centre"))
    if kind == "celebrate":
        head = sheet["motif"]["head"]
    else:
        # The World's head (degrees 1 3 5 6 5) in the land's own mode.
        major = [0, 2, 4, 5, 7, 9, 11]
        deg = [major.index(h % 12) for h in world_head]
        seven = scale if len(scale) == 7 else [0, 2, 4, 5, 7, 9, 11]
        head = [seven[d] + 12 * (h // 12) for d, h in zip(deg, world_head, strict=True)]
        if any(h % 12 not in scale for h in head):  # a pentatonic land: fold onto its own notes
            head = [min(scale, key=lambda s, h=h: abs(s - h % 12)) for h in head]
    end_hold = seconds - CUE_TAIL  # the last notes are released here; the tail then rings and fades
    gap = min(0.24, (end_hold - 0.4) / len(head))
    pitches = realize_head(head, lead_tonic)
    t0 = 0.01
    lead = Part("lead", lead_prog, pan=0.0, reverb=70, level=0.0)
    for i, p in enumerate(pitches):
        start = t0 + i * gap
        lead.notes.append(Note(int(start * TPS), int(gap * 0.95 * TPS), p, 62 + (4 if i == 0 else 0)))
    final_t = t0 + len(pitches) * gap
    final = nearest_pitch(0, tonic_m, pitches[-1], pitches[-1] - 7, pitches[-1] + 7)
    lead.notes.append(Note(int(final_t * TPS), int((end_hold - final_t) * TPS), final, 64))
    # Harmony: the tonic chord (the IV chord under the last note in a Dorian land, so the end is bright).
    minor = third_of(scale) == 3
    first_chord = "i" if minor else "I"
    last_chord = ("IV" if kind == "celebrate" else "i") if minor else "I"
    core = next(s for s in sheet["bed"] if s["role"] not in ("perc", "bass"))
    pad = Part("harmony", core.get("program", 0), pan=-0.15, reverb=70, level=-7.0)
    for symbol, a, b in ((first_chord, t0, final_t), (last_chord, final_t, end_hold)):
        for p in voice_chord(symbol, tonic_m, core.get("centre", 60), 3):
            pad.notes.append(Note(int(a * TPS), max(1, int((b - a) * TPS)), p, 46))
    bass = Part("bass", 32, pan=0.0, reverb=40, level=-10.0)
    for symbol, a, b in ((first_chord, t0, final_t), (last_chord, final_t, end_hold)):
        root = nearest_pitch(chord_pcs(symbol)[0], tonic_m, 45, 36, 52)
        bass.notes.append(Note(int(a * TPS), max(1, int((b - a) * TPS)), root, 50))
    parts = [lead, pad, bass]
    if kind == "celebrate":  # a harp (or celesta) sparkle up the final chord
        sparkle = Part("sparkle", 46 if lead_prog != 46 else 8, pan=0.2, reverb=80, level=-8.0)
        tones = voice_chord(last_chord, tonic_m, lead_tonic + 7, 3)
        tones = tones + [tones[0] + 12]
        for k, p in enumerate(tones):
            sparkle.notes.append(Note(int((final_t + 0.06 * k) * TPS), int(0.6 * TPS), p, 44))
        parts.append(sparkle)
    for part in parts:
        for n in part.notes:
            if (n.pitch - tonic_m) % 12 not in scale:
                raise ComposeError(f"{sheet['land']} {kind}: {n.pitch} outside the scale")
    return Stem(kind, parts, int(round(seconds * TPS)), loop=False)


# ---------------------------------------------------------------------------------------------- MIDI out

def fix_overlaps(notes: list[Note]) -> list[Note]:
    """Shorten a note that would still sound when the same pitch strikes again on its channel."""
    out = sorted(notes, key=lambda n: (n.start, n.pitch))
    last: dict[int, Note] = {}
    for n in out:
        prev = last.get(n.pitch)
        if prev and prev.start + prev.dur > n.start:
            prev.dur = max(1, n.start - prev.start)
        last[n.pitch] = n
    return out


def write_midi(stem: Stem, path: Path, cycles: int) -> None:
    """A MIDI file of `cycles` copies of the stem (loops) or one copy (cues), plus 2 s for the tail."""
    mid = mido.MidiFile(ticks_per_beat=TPS, type=1)
    meta = mido.MidiTrack()
    meta.append(mido.MetaMessage("set_tempo", tempo=1_000_000, time=0))
    mid.tracks.append(meta)
    channels = [c for c in range(16) if c != 9]
    end_tick = stem.length_ticks * cycles + 2 * TPS
    for i, part in enumerate(stem.parts):
        ch = 9 if part.drum else channels[i]
        events: list[tuple[int, int, mido.Message]] = []
        if not part.drum:
            events.append((0, 0, mido.Message("program_change", program=part.program, channel=ch)))
        for cc, value in ((7, part.volume), (10, int(round(64 + part.pan * 63))), (11, 127), (91, part.reverb), (93, 0)):
            events.append((0, 1, mido.Message("control_change", control=cc, value=max(0, min(127, value)), channel=ch)))
        notes = fix_overlaps(part.notes)
        for c in range(cycles):
            off = c * stem.length_ticks
            for n in notes:
                events.append((off + n.start + 0, 3, mido.Message("note_on", note=n.pitch, velocity=n.vel, channel=ch)))
                events.append((off + n.start + n.dur, 2, mido.Message("note_off", note=n.pitch, velocity=0, channel=ch)))
        events.append((end_tick, 4, mido.Message("control_change", control=11, value=127, channel=ch)))
        events.sort(key=lambda e: (e[0], e[1]))
        track = mido.MidiTrack()
        last = 0
        for t, _order, msg in events:
            track.append(msg.copy(time=t - last))
            last = t
        mid.tracks.append(track)
    mid.save(str(path))


def compose_land(land: str) -> tuple[dict, list[Stem]]:
    """Every stem of a land: bed, motif, each area, celebrate, reward."""
    sheet = load_sheet(land)
    world = json.loads((HERE / "sheets" / "world.json").read_text(encoding="utf-8"))
    stems = [compose_bed(sheet), compose_motif(sheet)]
    for place in sheet["areas"]:
        stems.append(compose_area(sheet, place))
    stems.append(compose_cue(sheet, "celebrate", world["motif"]["head"]))
    stems.append(compose_cue(sheet, "reward", world["motif"]["head"]))
    return sheet, stems
