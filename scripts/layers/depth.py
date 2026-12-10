"""Depth map of a land's dry plate with Depth Anything V2 Large (GPU brief §4.3 step 2).

Inputs:  public/sprites/lands/<land>/dry.webp (the chosen dry plate).
Outputs: E:/tmp/layers/<land>/depth16.png (16-bit, near = white) and public/sprites/lands/<land>/depth.webp
         (8-bit, lossless WebP, same size as the painting).
Model:   depth-anything/Depth-Anything-V2-Large-hf from Hugging Face, run through transformers on the GPU.
         Licence: CC-BY-NC-4.0 (the Small model is Apache-2.0); noted in docs/previews/README.md.
Usage:   python scripts/layers/depth.py waterfall
"""

from __future__ import annotations  # type hints may name classes before they exist

import argparse  # reads the land id
from pathlib import Path  # file paths

import numpy as np  # array maths for normalising
import torch  # runs the model on the GPU
from PIL import Image  # picture I/O
from transformers import AutoImageProcessor, AutoModelForDepthEstimation  # the Depth Anything V2 model and its pre-processing

import layers_common as lc  # the land's size and folders

MODEL = "depth-anything/Depth-Anything-V2-Large-hf"  # the brief asks for Large


def depth(land: str) -> Path:
    """Estimate depth for the land's dry plate; write depth16.png (scratch) and depth.webp (public)."""
    plate = Image.open(lc.public_dir(land) / "dry.webp").convert("RGB")  # the chosen dry plate
    proc = AutoImageProcessor.from_pretrained(MODEL)  # resizes and normalises the picture the way the model was trained
    model = AutoModelForDepthEstimation.from_pretrained(MODEL).to("cuda").eval()  # the network, on the GPU, inference mode
    with torch.no_grad():  # no gradients: inference only
        inputs = proc(images=plate, return_tensors="pt").to("cuda")  # the plate as a normalised tensor batch of one
        pred = model(**inputs).predicted_depth  # relative inverse depth: larger means nearer the camera
    pred = torch.nn.functional.interpolate(pred.unsqueeze(1), size=plate.size[::-1], mode="bicubic", align_corners=False)  # back to the plate's pixel grid
    d = pred.squeeze().float().cpu().numpy()  # as a float array, height x width
    lo, hi = np.percentile(d, 0.5), np.percentile(d, 99.5)  # robust range: ignore the extreme half-percent at each end
    n = np.clip((d - lo) / (hi - lo), 0.0, 1.0)  # 0 = farthest, 1 = nearest (near = white, as the brief asks)
    d16 = (n * 65535.0 + 0.5).astype(np.uint16)  # 16-bit levels
    out16 = lc.scratch(land) / "depth16.png"  # the 16-bit copy stays out of git
    Image.fromarray(d16).save(out16)  # PNG keeps all 16 bits (PIL mode I;16)
    out8 = lc.public_dir(land) / "depth.webp"  # the shipped 8-bit copy
    Image.fromarray((n * 255.0 + 0.5).astype(np.uint8), "L").save(out8, "WEBP", lossless=True)  # lossless: depth must not ring
    print(f"[depth] {land}: {out16} and {out8}", flush=True)  # progress line
    return out8  # the shipped file


def main() -> None:
    """Command line: one land id."""
    ap = argparse.ArgumentParser()  # parser
    ap.add_argument("land")  # e.g. waterfall
    depth(ap.parse_args().land)  # run it


if __name__ == "__main__":  # only when run as a script
    main()  # go
