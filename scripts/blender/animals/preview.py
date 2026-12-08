"""A readable contact sheet of the app frames for one land: one row per animal packed so far, 13 key frames each.

  python3 scripts/blender/animals/preview.py <land> [out.png]

The strips pack.py writes (art/animals/sheets/app-<land>.webp) hold all 67 frames in one line, too thin to judge;
this picks the frames that show each sequence at its peak, at 160 px, with labels.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
FRAMES = ["idle_01", "blink_01", "gesture_02", "welcome_03", "demonstrate_03", "celebrate1_03", "celebrate2_03",
          "celebrate3_04", "encourage_02", "hint_03", "support_03", "attention_03", "mouth_A", "mouth_D", "mouth_F"]


def main() -> None:
    land = sys.argv[1]
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "art" / "animals" / "sheets" / f"preview-{land}.png"
    sys.path.insert(0, str(HERE))
    from pack import lands  # LANDS without bpy
    ids = [a for a in lands()[land] if (ROOT / "public" / "sprites" / a / "mouth_F.webp").exists()]
    T, lab, top = 160, 90, 22
    im = Image.new("RGB", (lab + T * len(FRAMES), top + T * max(1, len(ids))), (226, 236, 222))
    d = ImageDraw.Draw(im)
    for c, f in enumerate(FRAMES):
        d.text((lab + c * T + 4, 6), f, fill=(60, 60, 60))
    for r, a in enumerate(ids):
        d.text((6, top + r * T + T // 2 - 6), a, fill=(30, 24, 20))
        for c, f in enumerate(FRAMES):
            t = Image.open(ROOT / "public" / "sprites" / a / f"{f}.webp").convert("RGBA").resize((T, T), Image.LANCZOS)
            im.paste(t, (lab + c * T, top + r * T), t)
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out)
    print(out, len(ids), "animals")


if __name__ == "__main__":
    main()
