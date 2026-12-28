import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

from prepare import floor_tile, ground_strip, isolated
from validate import MANIFEST, ROOT, ZONES, validate


TOOLS = Path(__file__).resolve().parent
ROLES = ("landmark", "filler", "filler", "border", "border", "filler")


def plate(name, zone, kind):
    path = TOOLS / "originals" / f"{name}-{kind}.png"
    assert hashlib.sha256(path.read_bytes()).hexdigest() == zone[kind]["sha256"], path
    return Image.open(path)


def cells(sheet, grid):
    x1, x2, y, *lower = grid
    for top, bottom in [(0, y), (y, sheet.height)]:
        if top and lower:
            x1, x2 = lower
        for left, right in [(0, x1), (x1, x2), (x2, sheet.width)]:
            yield sheet.crop((left, top, right, bottom))


def save(image, path):
    image.save(path, lossless=True, method=4)


def export(name, zone):
    folder = ZONES / name
    folder.mkdir(exist_ok=True, parents=True)
    terrain = plate(name, zone, "terrain").convert("RGB")
    bottom, top = zone["bounds"]
    floor = floor_tile(terrain.crop((0, 0, terrain.width, bottom)), zone)
    strip = ground_strip(terrain.crop((0, top, terrain.width, terrain.height)))
    save(floor, folder / "floor.webp")
    save(strip, folder / "border.webp")
    objects = cells(plate(name, zone, "objects"), zone["grid"])
    props = []
    for cell, (label, length, preview), role in zip(objects, zone["props"], ROLES, strict=True):
        sprite = isolated(cell, length, zone.get("slopes", {}).get(label, 0))
        file = label + ".webp"
        save(sprite, folder / file)
        props.append({
            "file": file, "size": list(sprite.size), "base": [sprite.width / 2, sprite.height],
            "role": role, "displayLongEdge": preview,
        })
    return {"baseColor": zone["baseColor"], "props": props}


def resized(image, long_edge):
    size = tuple(round(n * long_edge / max(image.size)) for n in image.size)
    return image.resize(size, Image.Resampling.LANCZOS)


def review(name, entry):
    folder = ZONES / name
    scene = Image.new("RGBA", (2560, 1440), entry["baseColor"])
    floor = Image.open(folder / "floor.webp").convert("RGBA")
    strip = Image.open(folder / "border.webp")
    upper = strip.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    side = strip.transpose(Image.Transpose.ROTATE_270)
    for y in (-620, 484):
        for x in (-515, 1085):
            scene.alpha_composite(floor, (x, y))
    for x in (0, 1600):
        scene.alpha_composite(strip, (x, -294))
        scene.alpha_composite(upper, (x, 106))
    for y in (0, 1600):
        scene.alpha_composite(side, (0, y))
    sprites = [resized(Image.open(folder / p["file"]), p["displayLongEdge"]) for p in entry["props"]]

    def place(i, x, y, scale=1):
        part = sprites[i]
        if scale != 1:
            part = resized(part, round(max(part.size) * scale))
        scene.alpha_composite(part, (x - part.width // 2, y - part.height))

    if name == "maDien":
        for x in (260, 637, 2053, 2420):
            place(1, x, 412, .84)
    else:
        for x, y, scale in [(70, 378, 1.1), (440, 315, .9), (811, 340, 1.2),
                            (1840, 353, .98), (2170, 310, .8), (2490, 374, 1.22)]:
            place(1, x, y, scale)
    for i, x in enumerate([85, 452, 819, 1870, 2237, 2604]):
        place(3 + i % 2, x, 455)
    place(0, 1344, 493)
    place(2, 941, 476)
    place(2, 1754, 469)
    for x, y in [(689, 492), (2065, 491), (2400, 463), (312, 601), (266, 978), (319, 1419)]:
        place(5, x, y)
    for x, y, scale in [(110, 703, 1.12), (66, 1142, .92), (90, 1582, 1.12)]:
        place(1, 185 if name == "maDien" else x, y, scale)
    place(2, 274, 841)
    place(2, 287, 1301)
    foes = Image.open(ROOT / "public/assets/art/stage/foes.png").convert("RGBA")
    for row, col, x, y in [(0, 0, 640, 830), (2, 2, 1430, 786), (3, 3, 2200, 885),
                           (3, 0, 965, 1222), (0, 3, 1746, 1110), (2, 0, 2048, 1395)]:
        foe = foes.crop((160 * col, 160 * row, 160 * col + 160, 160 * row + 160))
        foe = foe.crop(foe.getbbox())
        foe = foe.resize((round(190 * foe.width / foe.height), 190), Image.Resampling.LANCZOS)
        scene.alpha_composite(foe, (x - foe.width // 2, y - 190))
    scene.convert("RGB").save(ROOT / f"review/zones-{name}.png")


if __name__ == "__main__":
    sources = json.loads((TOOLS / "sources.json").read_text())["zones"]
    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    for name in sys.argv[1:] or sources:
        entry = export(name, sources[name])
        review(name, entry)
        validate(name, entry)
        manifest[name] = entry
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
