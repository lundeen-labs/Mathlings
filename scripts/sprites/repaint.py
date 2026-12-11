"""The chibi repaint's queue: every render planned up front, written to a manifest, drawn in order, resumable.

Tyler (2026-12-11): "set up the chibi repaint on my PC". Runbook: docs/product/chibi-repaint.md.

Order (each stage skips what is already drawn, so the queue can be stopped and started again at any time):
  1. maps    every land's map (3 candidates each), the Jungle's two maps and five backgrounds (3 each): few, big impact
  2. bases   four base-picture candidates for each of the 67 animals
  -- STOP: choose a base for each animal (contact sheets in <raw>/sheets/, then `repaint.py choose <animal> <n>`) --
  3. frames  every sequence of each animal whose base is chosen: the existing ones plus its idle routine and signature
  (scenes)   optional, not in the default run: a close-up scene for every place beyond the Jungle (3 each)

Usage (ComfyUI running; on Windows use scripts/sprites/repaint_chibi.ps1, which wraps these):
  python scripts/sprites/repaint.py plan --dry-run              # every job, prompt and path; no GPU, no ComfyUI
  python scripts/sprites/repaint.py run                         # maps, bases, then frames for chosen bases
  python scripts/sprites/repaint.py run --stages frames --only beaker,rhythm
  python scripts/sprites/repaint.py status                      # counts and an ETA from the measured times
  python scripts/sprites/repaint.py choose beaker 2             # the chosen base (writes <raw>/beaker/chosen.txt)
  python scripts/sprites/repaint.py reroll bases/beaker/base2   # move a bad render aside; the next run redraws it on a new seed
  python scripts/sprites/repaint.py check                       # is ComfyUI up, with every model it needs?

Everything lands under SPRITE_RAW (default E:/tmp/sprites-chibi), never in the repo and never over the shipped art or
the old raw art (E:/tmp/sprites-raw). The manifest is <raw>/manifest.json (and .csv): one row per job with its status
(pending, waiting, done, failed), seconds and error. Only pack.py, run on purpose, writes to public/sprites.
"""

import argparse
import csv
import json
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from dataclasses import asdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import cast  # noqa: E402
import chibi  # noqa: E402
from generate import BIREFNET, CLIP, FRAMES, LORA, SIDE, UNET_EDIT, UNET_T2I, VAE, Job, raw_root  # noqa: E402

STAGES = ("maps", "bases", "frames", "scenes")
DEFAULT_STAGES = ("maps", "bases", "frames")
MAP_SEEDS = 3  # candidates per land map, jungle map and jungle background
BASE_SEEDS = 4  # candidates per animal
SCENE_SEEDS = 3
LAND_IDS = [land for land in chibi.LANDS if land != "jungle"]  # the 13 lands beyond the Jungle, in spec order
ANIMAL_IDS = list(chibi.ANIMALS)  # all 67, in spec order (land by land)


# ---- Planning (pure: no PIL, no network) ------------------------------------------------------------------------------

def _wide(art: str = "landscape") -> tuple[int, int]:
    return (928, 1664) if art == "portrait" else (1664, 928)


def map_jobs(seeds: int = MAP_SEEDS, seed_offset: int = 0, lands: list[str] | None = None) -> list[Job]:
    """Stage 1: land maps, then the Jungle's maps and backgrounds. Stems start with chibi_ so pack.py finds them in the
    chibi folder and they can never be mistaken for the old renders of the same land."""
    jobs = []
    for land in [x for x in (lands or LAND_IDS) if x != "jungle"]:
        for s in range(seeds):
            stem = f"chibi_land_{land}_{s + seed_offset}"
            jobs.append(Job(f"maps/{land}/{stem}", "maps", land, "t2i", chibi.land_map_prompt(land), 5000 + s + seed_offset,
                            _wide(), "world", stem, f"chibi/{stem}"))
    if lands is None or "jungle" in lands:
        for art in chibi.JUNGLE_ARTS:
            for s in range(seeds):
                stem = f"chibi_world_{art}_{s + seed_offset}"
                jobs.append(Job(f"maps/jungle/{stem}", "maps", "jungle", "t2i", chibi.jungle_map_prompt(art),
                                5000 + s + seed_offset, _wide(art), "world", stem, f"chibi/{stem}"))
        for scene in chibi.JUNGLE_BACKGROUNDS:
            for s in range(seeds):
                stem = f"chibi_background_{scene}_{s + seed_offset}"
                jobs.append(Job(f"maps/jungle/{stem}", "maps", "jungle", "t2i", chibi.jungle_background_prompt(scene),
                                2000 + s + seed_offset, _wide(), "world", stem, f"chibi/{stem}"))
    return jobs


def base_jobs(animals: list[str] | None = None, seeds: int = BASE_SEEDS) -> list[Job]:
    """Stage 2: base-picture candidates, cut out, as base0..base3 in each animal's folder."""
    return [Job(f"bases/{a}/base{s}", "bases", a, "t2i", chibi.base_prompt(a), 1000 + s, (1024, 1024), a, f"base{s}",
                f"chibi/{a}_base{s}", cutout=True)
            for a in animals or ANIMAL_IDS for s in range(seeds)]


def chosen_base(raw: Path, animal: str) -> int | None:
    """The base chosen for an animal (<raw>/<animal>/chosen.txt, the file pack.py reads), or None."""
    f = raw / animal / "chosen.txt"
    if not f.exists():
        return None
    text = f.read_text(encoding="utf-8").strip()
    return int(text) if text.isdigit() else None


def frame_jobs(raw: Path, animals: list[str] | None = None, base: int | None = None, only: str = "",
               seed_offset: int = 0) -> list[Job]:
    """Stage 3: every frame of every sequence (the breathing idle is made from the base by pack.py). An animal with no
    chosen base gets its jobs listed as waiting, so the total is known from the start."""
    keep = [x for x in only.split(",") if x]
    jobs = []
    for a in animals or ANIMAL_IDS:
        n = base if base is not None else chosen_base(raw, a)
        for seq, phrases in chibi.sequences(a).items():
            if seq == "idle" or (keep and seq not in keep):
                continue
            for i, phrase in enumerate(phrases, 1):
                stem = f"{a}_{seq}_{i:02d}"
                jobs.append(Job(f"frames/{a}/{stem}", "frames", a, "edit", chibi.frame_prompt(a, phrase, seq),
                                7 + i + seed_offset, (SIDE, SIDE), f"{a}/{FRAMES}", stem, f"chibi/{stem}", cutout=True,
                                ref=f"{a}/base{n}.raw.png" if n is not None else None, retry_black=True,
                                waiting="" if n is not None else f"choose a base for {a} (repaint.py choose {a} <n>)"))
    return jobs


def scene_jobs(seeds: int = SCENE_SEEDS, seed_offset: int = 0, places: list[str] | None = None) -> list[Job]:
    """Optional: each place's close-up scene beyond the Jungle (the app does not show these yet)."""
    ids = places or [p for land in LAND_IDS for p in cast.LANDS[land]["places"]]
    return [Job(f"scenes/{p}/chibi_scene_{p}_{s + seed_offset}", "scenes", p, "t2i", chibi.place_scene_prompt(p),
                5000 + s + seed_offset, _wide(), "world", f"chibi_scene_{p}_{s + seed_offset}", f"chibi/chibi_scene_{p}_{s + seed_offset}")
            for p in ids for s in range(seeds)]


def plan(raw: Path, stages: tuple[str, ...] = DEFAULT_STAGES, only: list[str] | None = None) -> list[Job]:
    """Every job of the asked stages, in queue order. `only` narrows to these lands, animals or places."""

    def pick(universe) -> list[str] | None:
        return [x for x in only if x in universe] if only else None

    jobs: list[Job] = []
    for stage in STAGES:
        if stage not in stages:
            continue
        universe = {"maps": chibi.LANDS, "bases": chibi.ANIMALS, "frames": chibi.ANIMALS, "scenes": chibi.PLACES}[stage]
        ids = pick(universe)
        if only and not ids:
            continue
        if stage == "maps":
            jobs += map_jobs(lands=ids)
        elif stage == "bases":
            jobs += base_jobs(ids)
        elif stage == "frames":
            jobs += frame_jobs(raw, ids)
        else:
            jobs += scene_jobs(places=[x for x in ids if x not in chibi.PLACES or chibi.PLACES[x]["land"] != "jungle"] if ids else None)
    return with_rerolls(jobs, raw)


def unknown_ids(only: list[str]) -> list[str]:
    """The --only names that are no land, animal or place (a typo would otherwise plan nothing and exit quietly)."""
    return [x for x in only if x not in chibi.LANDS and x not in chibi.ANIMALS and x not in chibi.PLACES]


def jobs_for(what: str, ident: str, raw: Path, seeds: int = 4, base: int | None = None, only: str = "",
             seed_offset: int = 0) -> list[Job]:
    """generate.py --chibi's commands as jobs (the same jobs the queue runs, for one subject). `base` None means the
    animal's chosen base (chosen.txt), as the queue uses."""
    if what == "base":
        jobs = base_jobs([ident], seeds)
    elif what == "frames":
        jobs = frame_jobs(raw, [ident], base=base, only=only, seed_offset=seed_offset)
    elif what == "land":
        jobs = map_jobs(seeds, seed_offset, lands=[ident])
    elif what == "world":
        jobs = [j for j in map_jobs(seeds, seed_offset, lands=["jungle"]) if f"_world_{ident}_" in j.stem]
    elif what == "background":
        jobs = [j for j in map_jobs(seeds, seed_offset, lands=["jungle"]) if f"_background_{ident}_" in j.stem]
    elif what == "scene":
        jobs = scene_jobs(seeds, seed_offset, places=[ident])
    else:
        raise ValueError(what)
    return with_rerolls(jobs, raw)


# ---- Re-rolls: a rejected render is moved aside and its job drawn again on a new seed -----------------------------

REROLL_STEP = 10007  # seed added per re-roll: a prime far from every planned seed (maps 5000+, bases 1000+, frames 8+)
_REJECTED = "rejected"  # <dest>/rejected/<stem>.r<N>.raw.png: a subfolder, so no pack or sheet glob ever reads it


def rerolls(raw: Path, job: Job) -> int:
    """How many times this job's render was rejected (its next draw uses seed + REROLL_STEP x this)."""
    folder = raw / job.dest / _REJECTED
    if not folder.is_dir():
        return 0
    pat = re.compile(rf"^{re.escape(job.stem)}\.r(\d+)\.(?:raw|cut)\.png$")
    return len({m.group(1) for f in folder.iterdir() if (m := pat.match(f.name))})


def with_rerolls(jobs: list[Job], raw: Path) -> list[Job]:
    """The jobs with each re-rolled one's seed moved on, so a redraw is a new picture (the same seed would draw the same
    picture again, and ComfyUI may even return it from its cache)."""
    for job in jobs:
        n = rerolls(raw, job)
        if n:
            job.seed += REROLL_STEP * n
    return jobs


def reroll(raw: Path, targets: list[str]) -> list[str]:
    """Move the renders of the jobs named by `targets` into <dest>/rejected/ so the next run draws them again on a new
    seed. A target is a job key ("bases/beaker/base2"), a key prefix ("bases/beaker" = all four candidates,
    "frames/beaker" = every frame), or an output stem ("beaker_routine_03", "chibi_land_reef_1"). Returns the keys moved."""
    jobs = plan(raw, STAGES)
    moved = []
    for t in targets:
        t = t.strip().strip("/").replace("\\", "/")
        hit = [j for j in jobs if j.key == t or j.key.startswith(t + "/") or j.stem == t]
        if not hit:
            raise SystemExit(f"nothing matches {t!r}: give a job key (bases/beaker/base2), a prefix (bases/beaker) or a "
                             "stem (beaker_routine_03); keys are in manifest.csv")
        for job in hit:
            files = [raw / job.dest / f"{job.stem}.{kind}.png" for kind in ("raw", "cut")]
            if not any(f.exists() for f in files):
                continue
            n = 1 + max([0] + [int(m.group(1)) for f in (raw / job.dest / _REJECTED).glob(f"{job.stem}.r*.png")
                               if (m := re.match(rf"^{re.escape(job.stem)}\.r(\d+)\.", f.name))])
            (raw / job.dest / _REJECTED).mkdir(parents=True, exist_ok=True)
            for f, kind in zip(files, ("raw", "cut")):
                if f.exists():
                    os.replace(f, raw / job.dest / _REJECTED / f"{job.stem}.r{n}.{kind}.png")
            moved.append(job.key)
    return moved


# ---- The manifest: status per job, so the queue resumes and progress can be counted -----------------------------------

def manifest_path(raw: Path) -> Path:
    return raw / "manifest.json"


def load_manifest(raw: Path) -> dict:
    p = manifest_path(raw)
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    return {"version": 1, "jobs": {}}


def refresh(jobs: list[Job], raw: Path, manifest: dict) -> dict:
    """The manifest brought up to date with the plan and the disk: a job whose output exists is done (so deleting a bad
    render queues it again), a job that cannot run yet is waiting, a job that failed last time stays failed (it is
    retried on the next run), every other job is pending. Measured seconds and errors are kept."""
    old = manifest.get("jobs", {})
    rows = {}
    for job in jobs:
        prev = old.get(job.key, {})
        if (raw / job.done).exists():
            status = "done"
        elif job.waiting:
            status = "waiting"
        elif prev.get("status") == "failed":
            status = "failed"
        else:
            status = "pending"
        rows[job.key] = {
            "stage": job.stage, "subject": job.subject, "mode": job.mode, "status": status, "out": job.done,
            "seconds": prev.get("seconds"), "error": prev.get("error", "") if status == "failed" else "",
            "waiting": job.waiting, "seed": job.seed, "prompt": job.prompt,
        }
    for key, row in old.items():  # jobs of stages not in this plan keep their rows
        rows.setdefault(key, row)
    return {"version": 1, "updated": time.strftime("%Y-%m-%d %H:%M:%S"), "jobs": rows}


def _replace(tmp: Path, dest: Path, tries: int = 10, wait: float = 0.5) -> bool:
    """os.replace, retried: on Windows a reader (`-Status`, an editor, Excel) holding the file makes it fail for a moment."""
    for i in range(tries):
        try:
            os.replace(tmp, dest)
            return True
        except PermissionError:
            if i < tries - 1:
                time.sleep(wait)
    return False


def save_manifest(raw: Path, manifest: dict, wait: float = 0.5) -> bool:
    """manifest.json and manifest.csv, each written to a temporary file and then moved into place (a stop mid-write never
    corrupts them). A manifest that stays locked (manifest.csv open in Excel) is skipped with a note, never fatal: the
    PNGs on disk are the real record, and the next save catches up. Returns whether both were written."""
    raw.mkdir(parents=True, exist_ok=True)
    ok = True
    try:
        tmp = raw / "manifest.json.tmp"
        tmp.write_text(json.dumps(manifest, indent=1), encoding="utf-8")
        if not _replace(tmp, manifest_path(raw), wait=wait):
            ok = False
            print(f"(manifest.json is locked by another program; not updated this time)", file=sys.stderr, flush=True)
    except OSError as e:
        ok = False
        print(f"(manifest.json not written: {e})", file=sys.stderr, flush=True)
    try:
        tmp = raw / "manifest.csv.tmp"
        with open(tmp, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["key", "stage", "subject", "mode", "status", "seconds", "out", "waiting", "error"])
            for key, r in manifest["jobs"].items():
                w.writerow([key, r["stage"], r["subject"], r["mode"], r["status"], r.get("seconds") or "", r["out"],
                            r.get("waiting", ""), r.get("error", "")])
        if not _replace(tmp, raw / "manifest.csv", tries=3, wait=wait):
            ok = False
            print("(manifest.csv is open in another program, probably Excel; not updated this time. Close it, or read a "
                  "copy: Import-Csv E:\\tmp\\sprites-chibi\\manifest.csv)", file=sys.stderr, flush=True)
    except OSError as e:
        ok = False
        print(f"(manifest.csv not written: {e})", file=sys.stderr, flush=True)
    return ok


def counts(manifest: dict) -> dict[str, Counter]:
    """stage -> Counter of statuses."""
    out: dict[str, Counter] = defaultdict(Counter)
    for r in manifest["jobs"].values():
        out[r["stage"]][r["status"]] += 1
    return out


def eta_parts(manifest: dict) -> tuple[float, dict[str, float], dict[str, int]]:
    """(seconds left for the stages already timed, mean seconds a job per timed stage, jobs left per stage not timed yet).
    Work left is pending, failed and waiting jobs; each stage (t2i maps, t2i bases, edit frames) is timed from its own
    drawn jobs."""
    times: dict[str, list[float]] = defaultdict(list)
    for r in manifest["jobs"].values():
        if r.get("seconds") is not None:
            times[r["stage"]].append(float(r["seconds"]))
    means = {k: sum(v) / len(v) for k, v in times.items()}
    left, untimed = 0.0, Counter()
    for r in manifest["jobs"].values():
        if r["status"] in ("pending", "failed", "waiting"):
            if r["stage"] in means:
                left += means[r["stage"]]
            else:
                untimed[r["stage"]] += 1
    return left, means, dict(untimed)


def eta_seconds(manifest: dict) -> tuple[float | None, dict[str, float]]:
    """Seconds left for all the work in the manifest, or None while a stage with work left has not been timed."""
    left, means, untimed = eta_parts(manifest)
    return (None if untimed else left), means


def only_stages(manifest: dict, stages) -> dict:
    """The manifest narrowed to some stages (a dry run of every stage leaves rows the queue will not draw)."""
    return dict(manifest, jobs={k: r for k, r in manifest["jobs"].items() if r["stage"] in stages})


def status_stages(manifest: dict) -> tuple[str, ...]:
    """The stages `status` reports: the default run's, plus any other stage the queue has drawn or tried (scenes)."""
    tried = {r["stage"] for r in manifest.get("jobs", {}).values() if r.get("status") in ("done", "failed")}
    return tuple(s for s in STAGES if s in DEFAULT_STAGES or s in tried)


def status_text(manifest: dict) -> str:
    lines = []
    total = Counter()
    for stage in STAGES:
        c = counts(manifest).get(stage)
        if not c:
            continue
        total.update(c)
        lines.append(f"  {stage:7s} " + ", ".join(f"{k} {v}" for k, v in sorted(c.items())) + f"  (of {sum(c.values())})")
    left, means, untimed = eta_parts(manifest)
    lines.append(f"  total   {total['done']} done of {sum(total.values())}")
    if means:
        lines.append("  measured: " + ", ".join(f"{k} {v:.0f} s a job" for k, v in means.items()))
    timed = sorted({r["stage"] for r in manifest["jobs"].values()
                    if r["status"] in ("pending", "failed", "waiting") and r["stage"] in means}, key=STAGES.index)
    if timed:
        lines.append(f"  time left: about {left / 3600:.1f} h for {', '.join(timed)} (an estimate from the measured times)")
    if untimed:
        lines.append("  not timed yet: " + ", ".join(f"{s} ({n} jobs)" for s, n in untimed.items())
                     + " (each stage is timed by its first drawn job)")
    if not timed and not untimed:
        lines.append("  time left: nothing left to draw")
    return "\n".join(lines)


# ---- Guards: one queue at a time, and ComfyUI ready ------------------------------------------------------------------

def pid_alive(pid: int) -> bool:
    """Whether a process with this id is running. os.kill(pid, 0) would send Ctrl+C on Windows, so Windows asks the
    kernel instead."""
    if pid <= 0:
        return False
    if os.name == "nt":
        import ctypes

        k32 = ctypes.windll.kernel32
        h = k32.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
        if not h:
            return False
        code = ctypes.c_ulong()
        k32.GetExitCodeProcess(h, ctypes.byref(code))
        k32.CloseHandle(h)
        return code.value == 259  # STILL_ACTIVE
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


class QueueBusy(RuntimeError):
    pass


class Lock:
    """<raw>/repaint.lock holds the running queue's process id. A second queue refuses to start while that process is
    alive (two queues at once each ran at 40% speed, 2026-11-02); a lock left by a queue that died is taken over."""

    def __init__(self, raw: Path):
        self.path = raw / "repaint.lock"

    def __enter__(self) -> "Lock":
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if self.path.exists():
            try:
                pid = int(json.loads(self.path.read_text(encoding="utf-8"))["pid"])
            except (ValueError, KeyError, json.JSONDecodeError):
                pid = 0
            if pid != os.getpid() and pid_alive(pid):
                raise QueueBusy(f"another repaint queue is running (process {pid}, lock {self.path}). Stop it first, or wait.")
            self.path.unlink()
        fd = os.open(self.path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump({"pid": os.getpid(), "since": time.strftime("%Y-%m-%d %H:%M:%S"), "argv": sys.argv}, f)
        return self

    def __exit__(self, *exc: object) -> None:
        self.path.unlink(missing_ok=True)


# What every graph needs from ComfyUI: (node class, input, file), and the folder the file belongs in.
MODELS = [
    ("UNETLoader", "unet_name", UNET_T2I, "models/diffusion_models"),
    ("UNETLoader", "unet_name", UNET_EDIT, "models/diffusion_models"),
    ("LoraLoaderModelOnly", "lora_name", LORA, "models/loras"),
    ("CLIPLoader", "clip_name", CLIP, "models/text_encoders"),
    ("VAELoader", "vae_name", VAE, "models/vae"),
    ("LoadBackgroundRemovalModel", "bg_removal_name", BIREFNET, "the folder LoadBackgroundRemovalModel reads"),
]
NODES = ["ModelSamplingAuraFlow", "TextEncodeQwenImageEditPlus", "EmptySD3LatentImage", "RemoveBackground", "InvertMask",
         "JoinImageWithAlpha", "KSampler", "VAEEncode", "VAEDecode", "ImageScale", "LoadImage", "SaveImage", "CLIPTextEncode"]


def _get(url: str, timeout: float = 10) -> dict:
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return json.load(r)


def _options(spec: list) -> list[str]:
    """A combo input's choices, in either of ComfyUI's /object_info shapes: [[...]] or ["COMBO", {"options": [...]}]."""
    if spec and isinstance(spec[0], list):
        return spec[0]
    if spec and spec[0] == "COMBO" and len(spec) > 1:
        return spec[1].get("options", [])
    return []


def preflight(host: str, comfy_dir: Path) -> list[str]:
    """What stops a queue from running, in plain words (empty when ComfyUI is ready): ComfyUI down, a node missing, a
    model file missing, ComfyUI's input or output folder missing."""
    try:
        _get(f"{host}/system_stats", timeout=5)
    except (urllib.error.URLError, OSError) as e:
        return [f"ComfyUI is not answering at {host} ({e}). Start it (for example `E:\\ComfyUI\\run_nvidia_gpu.bat`, "
                "or however you start it), wait for 'To see the GUI go to', then run this again."]
    problems = []
    for cls in sorted({m[0] for m in MODELS} | set(NODES)):
        try:
            info = _get(f"{host}/object_info/{cls}")
        except (urllib.error.URLError, OSError) as e:
            problems.append(f"ComfyUI could not describe node {cls} ({e})")
            continue
        if cls not in info:
            problems.append(f"ComfyUI has no node {cls}: update ComfyUI (Manager > Update ComfyUI) and restart it")
            continue
        for mcls, field, name, folder in MODELS:
            if mcls != cls:
                continue
            spec = info[cls].get("input", {}).get("required", {}).get(field, [])
            if name not in _options(spec):
                problems.append(f"model missing: {name} (node {cls}). Put it in {comfy_dir / folder} and restart ComfyUI")
    for d in (comfy_dir / "input", comfy_dir / "output"):
        if not d.is_dir():
            problems.append(f"ComfyUI folder missing: {d} (set COMFY_DIR to ComfyUI's home if it moved)")
    return problems


# ---- Running ---------------------------------------------------------------------------------------------------------

def log(raw: Path, text: str) -> None:
    print(text, flush=True)
    try:
        with open(raw / "repaint.log", "a", encoding="utf-8") as f:
            f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {text}\n")
    except OSError:
        pass


def run(raw: Path, stages: tuple[str, ...], only: list[str] | None = None, limit: int = 0, executor=None,
        sheets: bool = True) -> int:
    """Draw every pending job in order (failed ones are retried once per run), saving the manifest after each. Stops at
    the first failure (a sick GPU never burns the night) and returns 1; returns 0 when nothing runnable is left. `executor`
    draws one job (generate.execute unless a test passes its own)."""
    if executor is None:
        import generate

        executor = generate.execute
    jobs = plan(raw, stages, only)
    manifest = refresh(jobs, raw, load_manifest(raw))
    save_manifest(raw, manifest)
    todo = [j for j in jobs if manifest["jobs"][j.key]["status"] in ("pending", "failed")]
    log(raw, f"repaint: {len(todo)} to draw now, {sum(1 for j in jobs if j.waiting and not (raw / j.done).exists())} waiting for a choice")
    drawn = 0
    for n, job in enumerate(todo, 1):
        if limit and drawn >= limit:
            log(raw, f"stopped after {limit} jobs (--limit)")
            break
        t = time.time()
        try:
            executor(job, raw)
        except KeyboardInterrupt:
            log(raw, f"stopped by hand during {job.key}; run again to resume")
            raise
        except Exception as e:  # noqa: BLE001 - every failure is recorded, then the queue stops
            manifest["jobs"][job.key].update(status="failed", error=str(e)[:500])
            save_manifest(raw, manifest)
            log(raw, f"FAILED {job.key}: {e}\nThe queue stopped. Fix the cause and run again: it resumes here.")
            return 1
        secs = round(time.time() - t, 1)
        manifest["jobs"][job.key].update(status="done", seconds=secs, error="")
        save_manifest(raw, manifest)
        drawn += 1
        eta, _ = eta_seconds(only_stages(manifest, stages))
        left = f", about {eta / 3600:.1f} h left" if eta is not None else ""
        log(raw, f"[{n}/{len(todo)}] {job.key}: {secs:.0f}s{left}")
        nxt = todo[n] if n < len(todo) else None
        if sheets and (nxt is None or nxt.stage != job.stage) and job.stage in ("maps", "bases"):
            make_sheets(raw, job.stage)
    manifest = refresh(jobs, raw, load_manifest(raw))
    save_manifest(raw, manifest)
    waiting = sorted({r["subject"] for r in manifest["jobs"].values() if r["status"] == "waiting"})
    if waiting:
        log(raw, f"STOP: choose a base for {len(waiting)} animals ({', '.join(waiting[:8])}{' ...' if len(waiting) > 8 else ''}). "
                 f"Look at {raw / 'sheets'}, run `repaint.py choose <animal> <n>` for each, then run the queue again.")
    log(raw, status_text(only_stages(manifest, stages)))
    return 0


def make_sheets(raw: Path, stage: str) -> None:
    """Contact sheets for choosing, made as soon as a stage's candidates are drawn (needs PIL, so only on a real run)."""
    try:
        import contact_sheet
    except ImportError as e:  # PIL missing: the queue still runs, the sheets can be made later
        log(raw, f"(no contact sheets: {e})")
        return
    made = contact_sheet.maps(raw) if stage == "maps" else contact_sheet.bases(raw)
    log(raw, f"contact sheets: {len(made)} in {raw / 'sheets'}")


def dry_run(raw: Path, stages: tuple[str, ...], only: list[str] | None, out: Path | None) -> dict:
    """The whole plan written out without drawing: manifest.json/.csv and prompts.txt in `out` (the raw root by default;
    a temporary folder when the raw root is a Windows path on another system). Returns the manifest."""
    jobs = plan(raw, stages, only)
    if out is None:
        out = raw if raw.is_absolute() else Path(tempfile.gettempdir()) / "sprites-chibi-dry-run"
    manifest = refresh(jobs, raw, load_manifest(out) if out != raw else load_manifest(raw))
    save_manifest(out, manifest)
    with open(out / "prompts.txt", "w", encoding="utf-8") as f:
        for job in jobs:
            src = f"  edit of {job.ref}\n" if job.ref else ""
            wait = f"  WAITING: {job.waiting}\n" if job.waiting else ""
            f.write(f"[{job.stage}] {job.key}\n  -> {job.done}  ({job.mode} {job.size[0]}x{job.size[1]}, seed {job.seed})\n{src}{wait}  prompt: {job.prompt}\n\n")
    with open(out / "jobs.json", "w", encoding="utf-8") as f:
        json.dump([asdict(j) for j in jobs], f, indent=1)
    print(f"dry run: {len(jobs)} jobs planned, nothing drawn, ComfyUI not contacted. Written to {out}")
    print(status_text(manifest))
    return manifest


def choose(raw: Path, animal: str, n: int, force: bool = False) -> None:
    if animal not in chibi.ANIMALS:
        raise SystemExit(f"no animal {animal}")
    if not force and not (raw / animal / f"base{n}.raw.png").exists():
        raise SystemExit(f"{raw / animal / f'base{n}.raw.png'} does not exist (draw the bases first, or pass --force)")
    (raw / animal).mkdir(parents=True, exist_ok=True)
    (raw / animal / "chosen.txt").write_text(f"{n}\n", encoding="utf-8")
    print(f"{animal}: base {n} chosen; its frames are queued on the next run")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("plan", "run"):
        p = sub.add_parser(name)
        p.add_argument("--stages", default=",".join(DEFAULT_STAGES), help=f"comma list of {', '.join(STAGES)}")
        p.add_argument("--only", default="", help="comma list of lands, animals or places")
        p.add_argument("--dry-run", action="store_true")
        p.add_argument("--out", default="", help="dry run: where to write the plan")
        p.add_argument("--limit", type=int, default=0, help="run: stop after this many drawn jobs")
        p.add_argument("--no-check", action="store_true", help="run: skip the ComfyUI check")
    sub.add_parser("status")
    sub.add_parser("check")
    p = sub.add_parser("reroll", help="move renders aside so the next run draws them again on a new seed")
    p.add_argument("targets", nargs="+", help="job keys (bases/beaker/base2), key prefixes (bases/beaker) or stems")
    p = sub.add_parser("choose")
    p.add_argument("animal")
    p.add_argument("base", type=int)
    p.add_argument("--force", action="store_true")
    a = ap.parse_args(argv)

    raw = raw_root(chibi=True)
    if a.cmd == "choose":
        choose(raw, a.animal, a.base, a.force)
        return 0
    if a.cmd == "reroll":
        moved = reroll(raw, a.targets)
        print(f"{len(moved)} renders moved to their folder's rejected/ subfolder; the next run draws them again on new seeds"
              + (":\n  " + "\n  ".join(moved) if moved else " (none had been drawn yet)"))
        if any(k.startswith("bases/") for k in moved):
            print("A rejected base that was chosen: run `repaint.py choose` again, and reroll that animal's frames "
                  "(frames/<animal>) if any were drawn from it.")
        if (raw / "repaint.lock").exists():
            print("A queue holds the lock: it draws these on its next start, not in the run going on now.")
        return 0
    if a.cmd == "status":
        stages = status_stages(load_manifest(raw))
        manifest = only_stages(refresh(plan(raw, stages), raw, load_manifest(raw)), stages)
        print(status_text(manifest))
        return 0
    import generate

    if a.cmd == "check":
        problems = preflight(generate.HOST, generate.COMFY_DIR)
        print("\n".join(problems) if problems else f"ComfyUI at {generate.HOST} is ready: every node and model is there.")
        return 1 if problems else 0
    stages = tuple(s for s in a.stages.split(",") if s)
    bad = [s for s in stages if s not in STAGES]
    if bad:
        raise SystemExit(f"unknown stage {bad}; stages are {', '.join(STAGES)}")
    only = [x for x in a.only.replace(" ", ",").split(",") if x] or None
    if only and unknown_ids(only):
        raise SystemExit(f"--only: no land, animal or place called {', '.join(unknown_ids(only))}")
    if a.cmd == "plan" or a.dry_run:
        dry_run(raw, stages, only, Path(a.out) if a.out else None)
        return 0
    if not raw.is_absolute():
        raise SystemExit(f"{raw} is not a folder on this machine (a Windows path elsewhere?); set SPRITE_RAW")
    with Lock(raw):
        if not a.no_check:
            problems = preflight(generate.HOST, generate.COMFY_DIR)
            if problems:
                for line in problems:
                    log(raw, f"NOT READY: {line}")
                return 2
        return run(raw, stages, only, a.limit)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except QueueBusy as e:
        print(f"REFUSED: {e}", file=sys.stderr)
        sys.exit(3)
