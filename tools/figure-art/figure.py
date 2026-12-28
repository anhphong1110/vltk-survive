import argparse
import json
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ART = ROOT / "public/assets/art/foes"
FRAMES = ROOT / "src/art/foes/frames.json"
MOSS = (70, 75, 60)


def load(path):
    return json.loads(path.read_text()) if path.exists() else {}


def save(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def cells(sheet):
    side = sheet.height
    return [sheet.crop((x, 0, x + side, side)) for x in range(0, sheet.width, side)]


def metadata(settings):
    side = settings["cell"]
    return {
        "cell": side,
        "run": 0 if "legacy" in settings else 6,
        "windup": 4 if side == 384 else 2,
        "feetY": 365 if side == 384 else 243,
        "centerX": side // 2,
        "standingHeight": settings["standingHeight"],
    }


def paths(key, meta):
    name = key if meta["run"] else f"{key}-windup"
    return [ART / f"{name}{suffix}.webp" for suffix in ("", "-mask")]


def fringe(cell):
    pixels = np.asarray(cell)
    alpha = cell.getchannel("A")
    edge = np.asarray(alpha.filter(ImageFilter.MinFilter(3))) < 64
    brightness = pixels[..., :3].min(axis=2)
    core = np.where(pixels[..., 3] >= 220, brightness, 0)
    core[edge] = 0
    support = Image.fromarray(core).filter(ImageFilter.MaxFilter(7))
    return edge & (brightness >= 206) & (pixels[..., 3] > 8) & (np.asarray(support) < 148)


def validate(art, mask, meta):
    side = meta["cell"]
    size = (side * (meta["run"] + meta["windup"]), side)
    for name, sheet in (("art", art), ("mask", mask)):
        if sheet.size != size or sheet.mode != "RGBA":
            raise ValueError(f"{name}: expected {size} RGBA, got {sheet.size} {sheet.mode}")
        for index, cell in enumerate(cells(sheet)):
            bounds = cell.getbbox()
            if not bounds:
                raise ValueError(f"{name} {index}: empty")
            left, top, right, bottom = bounds
            if min(left, top) == 0 or max(right, bottom) == side:
                raise ValueError(f"{name} {index}: touches border")
            if name == "art":
                if abs(bottom - 1 - meta["feetY"]) > 3:
                    raise ValueError(f"art {index}: feet at {bottom - 1}")
                if fringe(cell).any():
                    raise ValueError(f"art {index}: light fringe")
    ink = np.asarray(mask)
    if np.any(ink[ink[..., 3] > 0, :3] != 255):
        raise ValueError("mask contains non-white pixels")
    if np.any(ink[..., 3] > np.asarray(art)[..., 3]):
        raise ValueError("mask extends beyond figure")


def unmix(source):
    rgb = np.asarray(source.convert("RGB"), dtype=np.float32)
    r, g, b = rgb.transpose(2, 0, 1)
    backdrop = np.median(rgb[(g - np.maximum(r, b)) > 140], axis=0)
    spill = np.maximum(0, g - np.maximum(r, b) - 2)
    alpha = 1 - np.clip(spill / (backdrop[1] - 43), 0, 1)
    alpha[alpha < 0.10] = 0
    matte = alpha[..., None]
    color = (rgb - backdrop * (1 - matte)) / np.maximum(matte, 0.01)
    color[..., 1] = np.minimum(color[..., 1], (color[..., 0] + color[..., 2]) * 0.5 + 8)
    rgba = np.dstack((color, alpha * 255)).clip(0, 255).round().astype(np.uint8)
    return Image.fromarray(rgba)


def components(sheet):
    alpha = np.asarray(sheet)[..., 3]
    labels = np.zeros_like(alpha, dtype=np.int32)
    parents = [0]

    def root(index):
        while parents[index] != index:
            parents[index] = parents[parents[index]]
            index = parents[index]
        return index

    for y, row in enumerate(alpha):
        edges = np.flatnonzero(np.diff(row > 0, prepend=False, append=False))
        for x, end in edges.reshape(-1, 2):
            above = labels[y - 1, max(0, x - 1):end + 1]
            neighbors = {root(i) for i in above if i}
            if neighbors:
                label = min(neighbors)
                for n in neighbors:
                    parents[n] = label
            else:
                label = len(parents)
                parents.append(label)
            labels[y, x:end] = label
    return np.array([root(i) for i in range(len(parents))])[labels]


def isolate(sheet, count):
    labels = components(sheet)
    areas = np.bincount(labels.ravel())
    largest = np.argsort(areas[1:])[::-1][:count] + 1
    if len(largest) != count or areas[largest[-1]] < areas[largest[0]] * 0.12:
        raise ValueError("poses overlap or are missing")
    return labels, largest


def polygon_mask(size, points, x, y):
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).polygon([(u - x, v - y) for u, v in points], 255)
    return mask


def slice_frame(sheet, frame, labels=None):
    x, y, right, bottom = frame["box"]
    figure = sheet.crop((x, y, right, bottom))
    if labels is not None:
        region = labels[y:bottom, x:right]
        main = np.bincount(region.ravel())[1:].argmax() + 1
        figure.paste((0, 0, 0, 0), mask=Image.fromarray(region != main))
    for points in frame.get("erase", []):
        figure.paste((0, 0, 0, 0), mask=polygon_mask(figure.size, points, x, y))
    back = Image.new("RGBA", figure.size)
    for layer in frame.get("behind", []):
        points = layer["polygon"]
        xs, ys = zip(*points)
        part = sheet.crop((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
        keep = polygon_mask(part.size, points, min(xs), min(ys))
        part.paste((0, 0, 0, 0), mask=keep.point(lambda p: 255 - p))
        part = part.point([round(i * layer["light"]) for i in range(256)] * 3 + list(range(256)))
        u, v = layer["at"]
        back.alpha_composite(part, (u - x, v - y))
    back.alpha_composite(figure)
    return back


def extract_cloth(figure, frame, separate_blue):
    rgba = np.asarray(figure, dtype=np.float32)
    red, green, blue, alpha = rgba.transpose(2, 0, 1)
    cyan = np.minimum((green - red) * 1.7, blue - red)
    if separate_blue:
        cyan[green - red < 0.47 * (blue - red)] = 0
    if "cloth" in frame:
        region = polygon_mask(figure.size, frame["cloth"], *frame["box"][:2])
        cyan[np.asarray(region) == 0] = 0
    mask = np.clip((cyan - 12) / 32, 0, 1) * alpha
    gray = 0.3 * red + 0.59 * green + 0.11 * blue
    rgba[cyan > 7, :3] = gray[cyan > 7, None]
    return Image.fromarray(rgba.astype(np.uint8)), Image.fromarray(mask.astype(np.uint8))


def place(figure, cloth, scale, meta, center):
    side = meta["cell"]
    size = tuple(round(d * scale) for d in figure.size)
    figure = figure.resize(size, Image.Resampling.LANCZOS)
    alpha = figure.getchannel("A").point(lambda a: a if a >= 20 else 0)
    figure.putalpha(alpha)
    left, top, right, bottom = alpha.getbbox()
    dx = round(meta["centerX"] - (center * scale if center else (left + right) / 2))
    dy = meta["feetY"] + 1 - bottom
    if min(left + dx, top + dy) <= 0 or right + dx >= side:
        raise ValueError("figure does not fit: reduce scale")
    coverage = cloth.resize(size, Image.Resampling.LANCZOS).point(lambda a: a if a >= 10 else 0)
    mask = Image.new("RGBA", size, "white")
    mask.putalpha(Image.fromarray(np.minimum(coverage, alpha)))
    art_cell = Image.new("RGBA", (side, side))
    mask_cell = Image.new("RGBA", (side, side))
    art_cell.paste(figure, (dx, dy))
    mask_cell.paste(mask, (dx, dy))
    return art_cell, mask_cell


def build(settings, meta):
    sheet = unmix(Image.open(HERE / settings["source"]))
    count = meta["run"] + meta["windup"]
    side = meta["cell"]
    art = Image.new("RGBA", (side * count, side))
    mask = Image.new("RGBA", art.size)
    if len(settings["frames"]) != count:
        raise ValueError(f"expected {count} frames")
    labels = isolate(sheet, count)[0] if settings.get("isolate") else None
    for i, frame in enumerate(settings["frames"]):
        if "source" in frame:
            repaint = unmix(Image.open(HERE / frame["source"]))
            figure = slice_frame(repaint, frame, isolate(repaint, 1)[0])
        else:
            figure = slice_frame(sheet, frame, labels)
        if "rotation" in frame:
            figure = figure.rotate(frame["rotation"], resample=Image.Resampling.BICUBIC)
        figure, cloth = extract_cloth(figure, frame, settings.get("separateBlue", False))
        center = frame["center"] - frame["box"][0] if "center" in frame else None
        scale = settings["scale"] * frame.get("factor", 1)
        aligned, accent = place(figure, cloth, scale, meta, center)
        art.paste(aligned, (i * side, 0))
        mask.paste(accent, (i * side, 0))
    return art, mask


def encode(art):
    for quality in ((85, 80, 76, 72) if art.width >= 3000 else (96, 92, 88, 84, 80, 76, 72)):
        data = BytesIO()
        art.save(data, "WEBP", quality=quality, method=6, alpha_quality=100)
        if data.tell() <= 120 * 1024:
            break
    return data.getvalue()


def write_sheet(key, settings):
    meta = metadata(settings)
    art, mask = build(settings, meta)
    for attempt in range(9):
        data = encode(art)
        decoded = Image.open(BytesIO(data))
        specks = np.hstack([fringe(c) for c in cells(decoded)])
        if not specks.any():
            break
        rgba = np.array(art)
        rgba[specks, :3] = rgba[specks, :3] * 0.64
        art = Image.fromarray(rgba)
    validate(decoded, mask, meta)
    out, tint = paths(key, meta)
    out.write_bytes(data)
    mask.save(tint, lossless=True, method=6)
    frames = load(FRAMES)
    frames[key] = meta
    save(FRAMES, frames)


def check(key, preview=None):
    meta = load(FRAMES)[key]
    out, tint = paths(key, meta)
    art, mask = Image.open(out), Image.open(tint)
    validate(art, mask, meta)
    areas = [round(100 * np.asarray(m)[..., 3].sum() / np.asarray(a)[..., 3].sum())
             for a, m in zip(cells(art), cells(mask))]
    print(f"{key} {out.stat().st_size // 1024} KiB, accent % {areas}")
    if preview:
        image = Image.new("RGB", art.size, MOSS)
        image.paste(art, mask=art)
        image.save(preview)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["build", "validate"])
    parser.add_argument("figure")
    parser.add_argument("--preview", type=Path)
    args = parser.parse_args()
    for key in load(HERE / "sources.json") if args.figure == "all" else [args.figure]:
        if args.action == "build":
            write_sheet(key, load(HERE / f"{key}.json"))
        check(key, args.preview)


if __name__ == "__main__":
    main()
