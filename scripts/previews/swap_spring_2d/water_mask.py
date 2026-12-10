"""Water mask from the land's own layers: water is wherever the dry plate differs from the painting (the dry plate
changed nothing else), limited to the GPU mask's neighbourhood. Falls are traced by hand (FALLS: outline and the way
the water runs down it, in painting px); pools are the rest. Writes R = pool, G = fall (soft edges)."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from PIL import ImageDraw

# Word Waterfall's falls (painting px, 1664x928): outline and direction of travel.
FALLS = [
    ([(20, 0), (170, 0), (300, 40), (305, 160), (275, 255), (60, 255), (25, 120)], (0, 1)),
    ([(115, 250), (155, 250), (155, 325), (115, 325)], (0, 1)),
    ([(585, 295), (700, 290), (745, 420), (750, 565), (595, 565)], (0, 1)),
    ([(922, 252), (975, 252), (975, 428), (922, 428)], (0, 1)),
    ([(1082, 318), (1195, 318), (1195, 525), (1078, 525)], (0, 1)),
    ([(1248, 262), (1328, 262), (1330, 368), (1248, 368)], (0, 1)),
    ([(1452, 285), (1520, 285), (1522, 385), (1452, 385)], (0, 1)),
    ([(430, 765), (665, 765), (665, 928), (430, 928)], (0, 1)),
    ([(1195, 588), (1262, 588), (1262, 722), (1195, 722)], (0, 1)),
    ([(1235, 765), (1598, 462), (1645, 492), (1300, 838)], (-0.75, 0.66)),
]

def build(land):
    m = np.asarray(Image.open(os.path.join(land, "map.webp")).convert("RGB")).astype(float)
    r = np.asarray(Image.open(os.path.join(land, "dry.webp")).convert("RGB")).astype(float)
    old = np.asarray(Image.open(os.path.join(land, "water_mask.webp")).convert("RGB"))
    diff = nd.gaussian_filter(np.abs(m - r).sum(-1), 1.5)
    region = nd.binary_dilation((old[..., 0] > 128) | (old[..., 1] > 128), iterations=24)
    w = (diff > 60) & region
    w = nd.binary_opening(w, iterations=2); w = nd.binary_closing(w, iterations=4); w = nd.binary_fill_holes(w)
    lab, n = nd.label(w); sizes = nd.sum(w, lab, range(1, n + 1)); w = np.isin(lab, np.where(sizes > 400)[0] + 1)
    poly = Image.new("L", (m.shape[1], m.shape[0]), 0); dr = ImageDraw.Draw(poly)
    dirx = np.zeros(w.shape); diry = np.zeros(w.shape)
    for k, (pts, (dx, dy)) in enumerate(FALLS):
        one = Image.new("L", poly.size, 0); ImageDraw.Draw(one).polygon(pts, fill=255)
        a = np.asarray(one) > 0; dirx[a] = dx; diry[a] = dy; dr.polygon(pts, fill=255)
    fall = w & (np.asarray(poly) > 0)
    pool = w & ~fall
    ws = np.clip(nd.gaussian_filter(w.astype(float), 1.2), 0, 1)
    fs = np.clip(nd.gaussian_filter(fall.astype(float), 7.0) * 1.15, 0, 1) * ws   # falls fade into their pools
    out = np.zeros(m.shape, np.uint8); out[..., 0] = ((ws - fs) * 255).astype(np.uint8); out[..., 1] = (fs * 255).astype(np.uint8)
    build.dir = (dirx, diry)
    return Image.fromarray(out), m, pool, fall

if __name__ == "__main__":
    img, m, pool, fall = build(sys.argv[1])
    img.save(sys.argv[2])
    if len(sys.argv) > 3:
        viz = (m * 0.5).astype(np.uint8); viz[pool] = [0, 140, 255]; viz[fall] = [255, 180, 0]
        Image.fromarray(viz).resize((1248, 696)).save(sys.argv[3])
