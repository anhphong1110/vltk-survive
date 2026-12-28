import argparse
import hashlib
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from figure import HERE, ROOT, check, isolate, load, save, unmix, write_sheet


def boxes(source, columns, rows):
    labels, largest = isolate(unmix(source), columns * rows)
    figures = []
    for label in largest:
        y, x = np.where(labels == label)
        left, top, right, bottom = map(int, (x.min(), y.min(), x.max() + 1, y.max() + 1))
        box = [max(0, left - 4), max(0, top - 4), min(source.width, right + 4), min(source.height, bottom + 4)]
        figures.append((box, right - left, bottom - top))
    figures.sort(key=lambda item: item[0][1] + item[0][3])
    for i in range(0, len(figures), columns):
        yield from sorted(figures[i:i + columns], key=lambda item: item[0][0])


def ingest(args):
    key = args.key
    source = Image.open(args.file).convert("RGB")
    path = HERE / f"{key}-source.webp"
    count = args.columns * args.rows
    side = 384 if count in (4, 10) else 256
    cuts, widths, heights = zip(*boxes(source, args.columns, args.rows))
    source.save(path, lossless=True, method=6)
    scale = min((side - 16) / max(widths), (round(side * 0.95) - 9) / max(heights))
    settings = {
        "source": path.name,
        "isolate": True,
        "cell": side,
        "scale": round(scale, 5),
        "standingHeight": round(np.median(heights[:6]) * scale),
        "gameHeight": args.height,
        "frames": [{"box": box} for box in cuts],
    }
    if args.legacy:
        settings["legacy"] = args.legacy
    save(HERE / f"{key}.json", settings)
    sources = load(HERE / "sources.json")
    record = {
        "tool": "Copilot image_generation",
        "generations": args.generations,
        "references": args.refs or ["public/assets/art/stage/foes.png", "public/assets/art/stage/more.png"],
        "prompt": sys.stdin.read().strip(),
        "source": path.name,
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "settings": f"{key}.json",
        "processing": "Lossless source archive; unmix green, key cyan cloth to neutral and white alpha, slice, align, resize, encode lossy WebP with lossless alpha, validate decoded pair.",
    }
    if args.legacy:
        record["references"] = [f"public/assets/art/stage/{args.legacy[0]}.png row {args.legacy[1]}"]
    sources[key] = record
    save(HERE / "sources.json", sources)
    print("scale", settings["scale"], "standing", settings["standingHeight"])
    write_sheet(key, settings)
    check(key, ROOT / "review/check.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("key")
    parser.add_argument("file", type=Path)
    parser.add_argument("columns", type=int)
    parser.add_argument("rows", type=int)
    parser.add_argument("height", type=int)
    parser.add_argument("--legacy", nargs=2, metavar=("SHEET", "ROW"))
    parser.add_argument("--refs", nargs="+")
    parser.add_argument("--generations", type=int, default=1)
    ingest(parser.parse_args())
