"""Contact sheet of every shipped frame for a set of animals, one row per animal, so a land can be checked by eye
before its animals join DRAWN_NATIVES. Input: animal ids. Writes E:/tmp/sheet_<first id>.png (outside the repo).
Usage: python scripts/sprites/land_sheet.py bluebell albert hummy gus"""
import sys  # the animal ids
from pathlib import Path  # paths

from PIL import Image, ImageDraw  # drawing

SPRITES = Path(__file__).resolve().parents[2] / "public" / "sprites"  # the shipped frames
TILE = 96  # each frame's tile size in pixels


def main() -> None:
    """Lay every frame of each animal in a row (mouths last) and save the sheet; prints its path."""
    ids = sys.argv[1:]  # the animals
    rows = [sorted(p for p in (SPRITES / a).glob("*.webp")) for a in ids]  # each animal's frames, by name
    cols = 23  # frames per line: 67 frames wrap onto three lines per animal
    lines = [(frames[i:i + cols]) for frames in rows for i in range(0, len(frames), cols)]  # every line of tiles
    sheet = Image.new("RGB", (cols * TILE, len(lines) * (TILE + 14)), "white")  # canvas
    pen = ImageDraw.Draw(sheet)  # for labels
    for y, frames in enumerate(lines):  # one line of tiles at a time
        for x, p in enumerate(frames):  # every frame on it
            im = Image.open(p).convert("RGBA")  # the frame
            im.thumbnail((TILE, TILE))  # fit the tile
            sheet.paste(im, (x * TILE, y * (TILE + 14)), im)  # place it
            pen.text((x * TILE + 2, y * (TILE + 14) + TILE), p.stem[:14], fill="#555")  # its frame name
    out = Path(r"E:\tmp") / f"sheet_{ids[0]}.png"  # where
    sheet.save(out)  # write
    print(out, sheet.size)  # report


if __name__ == "__main__":
    main()
