"""Give every speaker in voices.json its own human reference voice for Chatterbox.

Each speaker is cloned from about 12 s of one real reader from LibriTTS-R (CC BY 4.0, Koizumi et al. 2023). A
speaker that already has a reference keeps it (the jungle cast and the narrator, picked 2026-11-01). Every other
speaker gets its own reader, not used by anyone else, by one optimal matching of target pitches to readers (least
total gap, at most TOLERANCE_HZ each), so no pitch shifting is needed and no two animals share a voice. Picking the
deepest first starved the highest voices (2026-11-02: 11 tiny animals got 120 Hz readers), so it is matched at once.

Input   scripts/narration/voices.json                the speakers and their target pitch
        E:/tools/chatterbox-voices/credits.json      the readers already given out
Output  E:/tools/chatterbox-voices/<speaker>.wav      each new speaker's reference clip (24 kHz mono, 16-bit)
        E:/tools/chatterbox-voices/credits.json      updated attribution
        scripts/narration/voice-credits.json         the same attribution, tracked in the repo

Run with the Chatterbox venv: E:/tools/chatterbox-venv/Scripts/python.exe -I scripts/narration/pick_voices.py
It streams LibriTTS-R (test.clean, dev.clean, then train.clean.100 only as far as needed); only the chosen clips are kept.
"""

import json  # the voice table and the credits
from pathlib import Path  # paths

import librosa  # resampling and pitch tracking (pyin)
import numpy as np  # audio arrays
import soundfile as sf  # WAV writing
from datasets import load_dataset  # streams LibriTTS-R without downloading it all

SR = 24_000  # the narration sample rate
REPO = Path(__file__).resolve().parents[2]  # the repo root
VOICES_JSON = REPO / "scripts" / "narration" / "voices.json"  # each speaker's target pitch
REPO_CREDITS = REPO / "scripts" / "narration" / "voice-credits.json"  # tracked attribution
REF_DIR = Path("E:/tools/chatterbox-voices")  # the reference clips Chatterbox clones
CREDITS = REF_DIR / "credits.json"  # attribution beside the clips
SECONDS = 12.0  # reference audio kept per reader
LICENCE = "CC BY 4.0 (LibriTTS-R, Koizumi et al. 2023)"  # the dataset licence
TOLERANCE_HZ = 12.0  # the largest pitch gap allowed between an animal and its reader


def readers(targets: list[float], taken: set[str]) -> tuple[dict[str, list[tuple[np.ndarray, str]]], dict[str, float]]:
    """Stream LibriTTS-R readers until every target pitch can have its own reader within TOLERANCE_HZ.

    Inputs: the target pitches still to fill and the readers already given out. Streams test.clean, dev.clean, then
    train.clean.100 (247 readers), keeping up to SECONDS of 3-12 s utterances per reader, and stops as soon as the
    optimal matching fits. Returns (speaker id -> [(audio, utterance id)], speaker id -> median pitch in Hz).
    """
    out: dict[str, list[tuple[np.ndarray, str]]] = {}  # speaker id -> clips at 24 kHz
    pitch: dict[str, float] = {}  # speaker id -> median voiced pitch, once the reader has enough audio
    for split in ("test.clean", "dev.clean", "train.clean.100"):  # small splits first, the big one only if needed
        for row in load_dataset("mythicinfinity/libritts_r", "clean", split=split, streaming=True):  # one utterance at a time
            spk = str(row["speaker_id"])  # who reads it
            if spk in taken or spk in pitch:  # already given out, or already measured
                continue
            a = row["audio"]  # the decoded audio
            y = np.asarray(a["array"], dtype=np.float32)  # samples
            dur = len(y) / a["sampling_rate"]  # its length in seconds
            items = out.setdefault(spk, [])  # this reader's clips so far
            if 3.0 <= dur <= 12.0:  # a usable length
                items.append((librosa.resample(y, orig_sr=a["sampling_rate"], target_sr=SR), row["id"]))  # keep it at 24 kHz
            if sum(len(c[0]) for c in items) / SR >= SECONDS:  # enough audio: measure this reader once
                pitch[spk] = median_pitch(np.concatenate([c[0] for c in items]))  # its natural pitch
                if len(pitch) % 20 == 0:  # every 20 readers, see whether the matching already fits
                    print(f"{split}: {len(pitch)} readers measured", flush=True)
                    if worst_gap(targets, pitch) <= TOLERANCE_HZ:  # every animal has a close reader
                        return out, pitch
        print(f"{split} done: {len(pitch)} readers measured", flush=True)
    return out, pitch


def match(targets: list[float], pitch: dict[str, float]) -> list[str]:
    """The optimal one-to-one matching of targets to readers (least total pitch gap). Returns one reader per target."""
    from scipy.optimize import linear_sum_assignment  # the Hungarian method

    spks = [s for s, hz in pitch.items() if not np.isnan(hz)]  # readers with a measured pitch
    cost = np.abs(np.array(targets)[:, None] - np.array([pitch[s] for s in spks])[None, :])  # pitch gap of every pairing
    rows, cols = linear_sum_assignment(cost)  # each target its own reader, smallest total gap
    chosen = [""] * len(targets)  # reader per target
    for r, c in zip(rows, cols):
        chosen[r] = spks[c]
    return chosen


def worst_gap(targets: list[float], pitch: dict[str, float]) -> float:
    """The largest pitch gap in the optimal matching, or infinity when there are fewer readers than targets."""
    if sum(1 for hz in pitch.values() if not np.isnan(hz)) < len(targets):  # not enough readers yet
        return float("inf")
    chosen = match(targets, pitch)  # the best matching so far
    return max(abs(pitch[s] - t) for s, t in zip(chosen, targets))  # its worst pairing


def median_pitch(y: np.ndarray) -> float:
    """A clip's median voiced pitch in Hz (pyin, 65-400 Hz), or NaN when nothing is voiced."""
    f0, voiced, _ = librosa.pyin(y, fmin=65, fmax=400, sr=SR)  # the pitch track
    return float(np.nanmedian(f0[voiced])) if np.any(voiced) else float("nan")  # median of the voiced frames


def main() -> None:
    """Pick and write a reference voice for every speaker that has none. Changes the files listed in the module doc."""
    voices = {k: v for k, v in json.loads(VOICES_JSON.read_text(encoding="utf-8")).items() if not k.startswith("_")}  # the speakers
    credits = json.loads(CREDITS.read_text(encoding="utf-8")) if CREDITS.exists() else {}  # readers already given out
    todo = sorted((k for k in voices if k not in credits), key=lambda k: voices[k]["target_hz"])  # the speakers still without a voice, deepest first
    if not todo:  # nothing to pick
        print("every speaker already has a reference voice")
        return
    targets = [float(voices[k]["target_hz"]) for k in todo]  # the pitch each animal should have
    used = {c["libritts_r_speaker"] for c in credits.values()}  # never give a reader out twice
    pool, pitch = readers(targets, used)  # candidate readers, measured
    chosen = match(targets, pitch)  # one reader per animal, smallest total pitch gap
    for name, spk, hz in zip(todo, chosen, targets):  # write each animal's voice
        y = np.concatenate([c[0] for c in pool[spk]])  # the reference audio
        sf.write(REF_DIR / f"{name}.wav", y, SR, subtype="PCM_16")  # the clip Chatterbox clones
        credits[name] = {"libritts_r_speaker": spk, "median_f0_hz": round(pitch[spk], 1), "target_hz": int(hz),
                         "utterances": [c[1] for c in pool[spk]], "licence": LICENCE}  # its attribution
        print(f"{name:11s} target {hz:3.0f} Hz -> reader {spk} ({pitch[spk]:.0f} Hz)", flush=True)  # the choice
    text = json.dumps(credits, indent=1) + "\n"  # one attribution record
    CREDITS.write_text(text, encoding="utf-8")  # beside the clips
    REPO_CREDITS.write_text(text, encoding="utf-8")  # and tracked in the repo


if __name__ == "__main__":
    main()
