from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from canvas import colored
from winds import storm_funnel

CELL, DRUM, PLATE = 256, 3, 5
SHEET = Path(__file__).resolve().parents[2] / "review/truc-lam/assets/icons.png"

sheet = Image.open(SHEET).convert("RGBA")
plate = np.asarray(sheet.crop((PLATE * CELL, 0, (PLATE + 1) * CELL, CELL)), float)
ys, xs = np.mgrid[0:CELL, 0:CELL]
edge = np.minimum.reduce([xs, ys, CELL - 1 - xs, CELL - 1 - ys])
rim = plate[24:32, 40:216, :3].mean(axis=(0, 1))
glow = np.exp(-(((xs - 128) / 78) ** 2 + ((ys - 132) / 78) ** 2))[..., None]
inner = rim * (1 - glow) + np.array([104, 56, 14]) * glow
blend = np.clip((edge - 22) / 12, 0, 1)[..., None]
canvas = plate[..., :3] * (1 - blend) + inner * blend

funnel = np.asarray(storm_funnel(1)[0].image().resize((184, 230), Image.LANCZOS), float) / 255
layer = np.zeros((CELL, CELL, 4))
layer[14:244, 36:220] = funnel
level = layer[..., :3].mean(axis=-1)
alpha = np.clip(layer[..., 3] * 1.25, 0, 1)
halo = gaussian_filter(alpha, 9)[..., None] * 0.55
canvas = canvas * (1 - halo) + np.array([236, 150, 34]) * halo
amber = colored("gold", np.clip(level * 1.15 - 0.12, 0, 1)) * 255
canvas = canvas * (1 - alpha[..., None]) + amber * alpha[..., None]

icon = np.dstack([np.clip(canvas, 0, 255), plate[..., 3]]).astype(np.uint8)
sheet.paste(Image.fromarray(icon, "RGBA"), (DRUM * CELL, 0))
sheet.save(SHEET, optimize=True)
