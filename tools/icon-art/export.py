import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from affix import mark
from cut import crown_inlay, fit, generated_cut, isolate_equipment, v1_cut
from gems import recolor

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ICONS = ROOT / "public/assets/art/icons"
SOURCES = json.loads((HERE / "sources.json").read_text())
GROUPS = [key for key, value in SOURCES.items() if isinstance(value, dict)]
ATLAS = Image.open(ROOT / SOURCES["reference"]).convert("RGB")
SIZE = 256
RESAMPLE = Image.Resampling.LANCZOS


def cell(image, n, columns, rows):
    x, y = n % columns, n // columns
    w, h = image.width / columns, image.height / rows
    return image.crop((round(x*w), round(y*h), round((x+1)*w), round((y+1)*h)))


def recut(n):
    return cell(ATLAS, n, 7, 6)


def framed(image, fire):
    tile = image.convert("RGB").resize((SIZE, SIZE), RESAMPLE)
    if not fire:
        rgb = np.array(tile, dtype=float)
        shadow = np.clip(1 - rgb[:, :, :1] / 175, 0, 1)
        tile = Image.fromarray((rgb + shadow * [22, 18, 5]).astype("uint8"))
    frame = recut(4)
    frame.paste(tile.resize((238, 238), RESAMPLE), (9, 9))
    return frame


def tiles(group):
    spec = SOURCES[group]
    for name in spec.get("vectors", []):
        yield name, mark(name)
    for name, n in spec.get("v1", {}).items():
        tile = recut(n)
        yield name, tile if group == "skills" else fit(v1_cut(tile, name))
    for sheet in spec.get("sheets", []):
        path = HERE / "sheets" / sheet["file"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != sheet["sha256"]:
            raise ValueError(f"Modified source {path}")
        cols = sheet["columns"]
        rows = math.ceil(len(sheet["ids"]) / cols)
        source = Image.open(path)
        for n, name in enumerate(sheet["ids"]):
            if sheet["file"] == "gear.png" and n < 2:
                tile = isolate_equipment(source, n)
            elif "x" in sheet:
                x, y = sheet["x"], sheet["y"]
                col, row = n % cols, n // cols
                tile = source.crop((x[col], y[row], x[col+1], y[row+1]))
            else:
                tile = cell(source, n, cols, rows)
            if group == "skills":
                yield name, framed(tile, sheet["file"] == "fire.png")
            elif group == "gem" and name.startswith(("kim-", "tho-")):
                yield name, fit(generated_cut(recolor(tile, name)))
            elif name == "thienLoiQuan":
                pendant = source.crop((1016, 400, 1355, 747))
                yield name, crown_inlay(fit(generated_cut(tile)), fit(generated_cut(pendant)))
            elif name == "anSiTruyenCong":
                yield name, fit(generated_cut(tile, threshold=224, solid=240))
            elif group == "pickup" and name == "gear":
                levels = [round(255 * (p / 255)**0.72) for p in range(256)]
                yield name, fit(generated_cut(tile).point(levels*3 + list(range(256))))
            else:
                yield name, fit(generated_cut(tile))


def review(group, names, full=False):
    large = 256 if full else 128
    width, height = large + 84, large + 40
    layout = {"manual": 4, "gem": 5, "event": 3, "affix": 4}
    columns = min(len(names), 4 if full else layout.get(group, 6))
    canvas = Image.new("RGB", (width*columns, height*math.ceil(len(names)/columns)), "#191614")
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default(size=14)
    for n, name in enumerate(names):
        x, y = n % columns * width, n // columns * height
        tile = Image.open(ICONS / group / f"{name}.webp").convert("RGBA")
        samples = [(large, 8, 8), (48, large + 20, large//2 - 16)]
        tiny = {"gem": 36, "pickup": 24, "affix": 16}.get(group)
        if tiny:
            samples.append((tiny, large + 44 - tiny//2, large//2 + 42))
        for size, left, top in samples:
            thumb = tile.resize((size, size), RESAMPLE)
            canvas.paste(thumb, (x + left, y + top), thumb)
        draw.text((x+10, y+large+14), name, font=font, fill="#e9cd96")
    path = ROOT / "review" / f"icons-{group}.png"
    canvas.save(path)


def export(group, full):
    directory = ICONS / group
    directory.mkdir(parents=True, exist_ok=True)
    names = []
    for name, tile in tiles(group):
        if name in names:
            raise ValueError(f"Duplicate {group}/{name}")
        tile.save(directory / f"{name}.webp", lossless=True, method=6)
        names.append(name)
    index = ICONS / "index.json"
    catalog = json.loads(index.read_text()) if index.exists() else {}
    catalog[group] = names
    index.write_text(json.dumps(catalog, indent=2, sort_keys=True) + "\n")
    review(group, names, full)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("group", choices=GROUPS, nargs="?")
    parser.add_argument("--full", action="store_true")
    args = parser.parse_args()
    for group in [args.group] if args.group else GROUPS:
        export(group, args.full)
