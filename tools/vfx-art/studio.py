import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ART = HERE.parents[1] / "public/assets/art"
SPRITES = json.loads((HERE.parents[1] / "src/art/effects/sheets.json").read_text())
sys.path.insert(1, str(HERE.parent / "con-lon-art"))

from canvas import RAMPS, SCALE, TURN, blurred, colored, periodic_noise, sample, smooth, spot, strokes

DEPTH = 0.69
RAMPS["fire"] = [
    (0.0, (93, 14, 9)),
    (0.18, (185, 28, 8)),
    (0.38, (255, 65, 9)),
    (0.55, (255, 124, 14)),
    (0.74, (255, 190, 43)),
    (0.9, (255, 228, 105)),
    (1.0, (255, 252, 217)),
]
PLUME = periodic_noise(517, roughness=1.72)
CINDERS = periodic_noise(429, roughness=1.32)


def polygon(frame, points):
    mask = Image.new("L", frame.shape[::-1])
    ImageDraw.Draw(mask).polygon([(x * SCALE, y * SCALE) for x, y in points], fill=255)
    return np.asarray(mask, dtype=float) / 255


def curve(p, q, r, s):
    t = np.linspace(0, 1, 36)[:, None]
    return (1 - t)**3 * p + 3 * (1 - t)**2 * t * q + 3 * (1 - t) * t**2 * r + t**3 * s


def turbulence(x, y, t):
    eddy = sample(PLUME, x, y + t) - 0.5
    return sample(CINDERS, x + 0.17 * eddy, y + t + 0.15 * eddy) * 0.32 + eddy * 0.68 + 0.34


def burn(frame, level, opacity=1, glow=6):
    level = np.maximum(level, 0)
    if glow:
        haze = blurred(np.minimum(level, 1), glow)
        frame.over(colored("fire", 0.22 + haze * 0.6), np.minimum(haze * 1.8, 0.72) * opacity)
    frame.over(colored("fire", level), smooth(0, 0.23, level) * opacity)


def motes(frame, paths):
    dots = strokes(frame, paths, 0.44)
    frame.light(blurred(dots, 2.6) * 1.9, "fire", 0.83)
    frame.light(1.58 * dots, "ember")


def rising(frame, t, seed, count, x, y, reach, lift):
    rng = np.random.default_rng(seed)
    paths = []
    for _ in range(count):
        age = (t + rng.random()) % 1
        a, r = rng.uniform(0, TURN), rng.uniform(0.75, 1.07) * reach
        drift = np.sin(TURN * age + a) * 4
        px = x + np.cos(a) * r + drift
        py = y + np.sin(a) * r * DEPTH - lift * rng.uniform(0.3, 1) * age
        paths.append(([(px, py), (px + drift * 0.25, py - rng.uniform(1, 4))],
                      rng.uniform(0.8, 2.4), np.sin(np.pi * age)**1.2))
    motes(frame, paths)


def flare(frame, x, y, size, gain):
    frame.light(spot(frame, x, y, size, 0.7) * 0.7, "fire", gain)
    frame.light(spot(frame, x, y, size * 1.35, 0.055) * 1.2, "ivory", gain)
