"""Render the game pieces with Blender: every asset of the named families, as WebP sprites plus one
manifest per family.

Linux / CI (EEVEE needs a display, xvfb gives it one):
  xvfb-run -a blender -b -noaudio --python scripts/blender/build.py -- reef [jungle ...]
  npm run art:pieces -- reef
Windows (PowerShell, from the repo root; Blender's own window system is enough):
  & "C:\\Program Files\\Blender Foundation\\Blender 4.x\\blender.exe" -b -noaudio --python scripts/blender/build.py -- reef

Options after the family names:
  --only shell,clam   render just these assets (the rest of the family's manifest is kept)
  --preview DIR       also write <DIR>/<family>/<asset>[_<state>].png: the sprite on the app's light
                      background and on the family's land painting, beside a character for scale
  --all               every family in models/

Writes public/sprites/pieces/<family>/<id>[_<state>]@<d>x.webp and game/piece-sprites/<family>.json:
  { "<id>": { "w": cssW, "h": cssH, "states": ["base", ...], "densities": [2],
              "files": { "base": { "2": "sprites/pieces/<family>/<id>@2x.webp" }, ... } } }
One manifest per family, so modellers working on different families never write the same file.
A full family render also deletes the family's sprites that no asset produced any more.
"""

from __future__ import annotations

import argparse
import importlib
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE / "models"))

import stylekit as kit  # noqa: E402

MANIFESTS = kit.ROOT / "game" / "piece-sprites"
ID = re.compile(r"[a-z][a-z0-9-]*")
SPEC_KEYS = {"size", "build", "states", "view", "anchor"}


def families_on_disk() -> list[str]:
    return sorted(p.stem for p in (HERE / "models").glob("*.py") if not p.stem.startswith("_"))


def parse(argv: list[str]) -> argparse.Namespace:
    ap = argparse.ArgumentParser(prog="build.py", description="Render Wonderlings piece sprites with Blender.")
    ap.add_argument("families", nargs="*", help="model files under scripts/blender/models/, without .py")
    ap.add_argument("--all", action="store_true", help="every family")
    ap.add_argument("--only", default="", help="comma-separated asset ids")
    ap.add_argument("--preview", default="", help="directory for look-at-it composites")
    args = ap.parse_args(argv)
    if args.all:
        args.families = families_on_disk()
    if not args.families:
        ap.error(f"name a family ({', '.join(families_on_disk()) or 'none yet'}) or pass --all")
    return args


def check_spec(family: str, asset_id: str, spec: dict) -> dict:
    """Validate one ASSETS entry and fill its defaults."""
    where = f"models/{family}.py ASSETS[{asset_id!r}]"
    if not ID.fullmatch(asset_id):
        raise ValueError(f"{where}: ids are lower-case letters, digits and hyphens")
    unknown = set(spec) - SPEC_KEYS
    if unknown:
        raise ValueError(f"{where}: unknown keys {sorted(unknown)} (allowed: {sorted(SPEC_KEYS)})")
    if "size" not in spec or "build" not in spec:
        raise ValueError(f"{where}: needs 'size' and 'build'")
    size = spec["size"]
    w, h = (size, size) if isinstance(size, int) else tuple(size)
    if not (isinstance(w, int) and isinstance(h, int) and 8 <= w <= 512 and 8 <= h <= 512):
        raise ValueError(f"{where}: size is whole CSS px, 8 to 512 (an int, or (w, h))")
    states = list(spec.get("states", []))
    for s in states:
        if not ID.fullmatch(s) or s == "base":
            raise ValueError(f"{where}: state {s!r} must be lower-case letters/digits/hyphens and not 'base'")
    elevation, azimuth = spec.get("view", (0.0, 0.0))
    anchor = spec.get("anchor", "center")
    if anchor not in ("center", "bottom"):
        raise ValueError(f"{where}: anchor is 'center' or 'bottom'")
    return {"w": w, "h": h, "build": spec["build"], "states": states, "view": (float(elevation), float(azimuth)), "anchor": anchor}


def other_ids(family: str) -> dict[str, str]:
    """Asset ids already claimed by other families' manifests: ids are global (pieceSprite(id))."""
    taken: dict[str, str] = {}
    for path in MANIFESTS.glob("*.json"):
        if path.stem != family:
            for asset_id in json.loads(path.read_text(encoding="utf-8")):
                taken[asset_id] = path.stem
    return taken


def render_family(family: str, only: set[str], preview: Path | None) -> None:
    module = importlib.import_module(family)
    declared = getattr(module, "FAMILY", family)
    if declared != family:
        raise ValueError(f"models/{family}.py says FAMILY = {declared!r}; it must match the file name")
    assets = getattr(module, "ASSETS", None)
    if not isinstance(assets, dict) or not assets:
        raise ValueError(f"models/{family}.py needs a non-empty ASSETS dict")
    specs = {asset_id: check_spec(family, asset_id, spec) for asset_id, spec in assets.items()}
    missing = only - set(specs)
    if missing:
        raise ValueError(f"--only names assets {sorted(missing)} that models/{family}.py does not have")
    taken = other_ids(family)
    clash = sorted(set(specs) & set(taken))
    if clash:
        raise ValueError(f"asset ids {clash} already belong to {[taken[c] for c in clash]}: ids are global")

    manifest_path = MANIFESTS / f"{family}.json"
    manifest: dict = {}
    if only and manifest_path.exists():
        manifest = {k: v for k, v in json.loads(manifest_path.read_text(encoding="utf-8")).items() if k in specs}
    written: set[str] = set()
    for asset_id, spec in specs.items():
        if only and asset_id not in only:
            continue
        entry = {"w": spec["w"], "h": spec["h"], "states": ["base", *spec["states"]], "densities": list(kit.DENSITIES), "files": {}}
        for state in [None, *spec["states"]]:
            kit.reset_scene()
            target = spec["build"](state)
            elevation, azimuth = spec["view"]
            files = kit.render_sprite(
                target,
                asset_id,
                (spec["w"], spec["h"]),
                state,
                family=family,
                elevation=elevation,
                azimuth=azimuth,
                anchor=spec["anchor"],
            )
            entry["files"][state or "base"] = files
            written.update(files.values())
            label = asset_id if state is None else f"{asset_id} ({state})"
            print(f"[pieces] {family}/{label}: {', '.join(files.values())}", flush=True)
            if preview is not None:
                top = max(files, key=int)
                kit.run_post(
                    "preview",
                    {
                        "sprite": str(kit.PUBLIC / files[top]),
                        "density": int(top),
                        "css": [spec["w"], spec["h"]],
                        "backdrop": str(kit.PUBLIC / getattr(module, "PREVIEW_BACKDROP", "sprites/lands/reef/map.webp")),
                        "focus": list(getattr(module, "PREVIEW_FOCUS", (0.5, 0.5))),
                        "reference": str(kit.PUBLIC / getattr(module, "PREVIEW_CHARACTER", "sprites/shelly/idle_01.webp")),
                        "out": str(preview / family / f"{asset_id if state is None else asset_id + '_' + state}.png"),
                    },
                )
        manifest[asset_id] = entry

    if not only:  # a full render owns the family's folder: drop sprites nothing produced
        folder = kit.PUBLIC / kit.PIECES_DIR / family
        for stale in sorted(folder.glob("*.webp")):
            if f"{kit.PIECES_DIR}/{family}/{stale.name}" not in written:
                print(f"[pieces] removing stale {stale.relative_to(kit.ROOT)}")
                stale.unlink()
    MANIFESTS.mkdir(parents=True, exist_ok=True)
    ordered = {k: manifest[k] for k in sorted(manifest)}
    manifest_path.write_text(json.dumps(ordered, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"[pieces] wrote {manifest_path.relative_to(kit.ROOT)} ({len(ordered)} assets)", flush=True)


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    args = parse(argv)
    only = {s for s in args.only.split(",") if s}
    preview = Path(args.preview).resolve() if args.preview else None
    for family in args.families:
        render_family(family, only, preview)


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except BaseException:
        import traceback

        traceback.print_exc()
        sys.exit(1)  # make Blender exit non-zero so npm and CI see the failure
