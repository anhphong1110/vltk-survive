import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
ICONS = HERE.parents[1] / "public/assets/art/icons"


def gem_palette():
    errors = []
    for tier in range(1, 4):
        colors = {}
        for element in ("kim", "tho", "hoa"):
            path = ICONS / "gem" / f"{element}-{tier}.webp"
            with Image.open(path) as image:
                pixels = np.asarray(image.convert("RGBA").resize((36, 36), Image.Resampling.LANCZOS))
            colors[element] = np.median(pixels[8:28, 8:28, :3], axis=(0, 1))
        r, g, b = colors["kim"]
        if b < 160 or r - b > 48:
            errors.append(f"kim-{tier}: expected pale platinum at 36 px")
        r, g, b = colors["tho"]
        if not (r > g > b and g > 100 and g - b > 55):
            errors.append(f"tho-{tier}: expected amber at 36 px")
        for a, b in (("kim", "tho"), ("kim", "hoa"), ("tho", "hoa")):
            if np.linalg.norm(colors[a] - colors[b]) < 75:
                errors.append(f"{a}/{b} tier {tier}: insufficient separation at 36 px")
    return errors


def inspect(path, group):
    with Image.open(path) as image:
        if image.format != "WEBP" or image.size != (256, 256) or image.is_animated:
            return "not a single 256×256 WebP"
        pixels = np.asarray(image.convert("RGBA"))
    alpha = pixels[:, :, 3]
    if group == "skills":
        if alpha.min() != 255:
            return "skill frame not opaque"
        return
    if alpha[:8].any() or alpha[-8:].any() or alpha[:, :8].any() or alpha[:, -8:].any():
        return "alpha at edge"
    y, x = np.where(alpha >= 128)
    if not len(y) or not 205 <= max(np.ptp(y), np.ptp(x)) + 1 <= 225:
        return "object outside 80–88% range"
    edge = (alpha > 0) & (alpha < 255)
    if np.count_nonzero(alpha == 255) < 1200 or np.mean(edge) > 0.05:
        return "excess transparency or haze"
    if group != "affix" and np.count_nonzero(edge & (pixels[:, :, :3].min(axis=2) > 214)) > 100:
        return "possible light matte"
    nearby = np.asarray(Image.fromarray(alpha).filter(ImageFilter.MaxFilter(9)))
    if np.any((alpha > 0) & (nearby < 128)):
        return "detached translucent pixels"
    if group == "affix" and not np.all(pixels[alpha > 0, :3] == (240, 231, 211)):
        return "expected a single paper-white ink"


def validate(root, group):
    catalog = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", HERE / "catalog.mjs", root
    ]))
    index = ICONS / "index.json"
    actual = json.loads(index.read_text()) if index.exists() else {}
    groups = [group] if group else list(catalog)
    errors = []
    if not group and set(actual) != set(catalog):
        errors.append("index groups do not match v2")
    expected = set()
    for key in groups:
        if sorted(actual.get(key, [])) != sorted(catalog[key]):
            errors.append(f"{key}: index does not match v2")
        expected.update(ICONS / key / f"{icon}.webp" for icon in catalog[key])
    found = {p for p in (ICONS / (group or "")).rglob("*") if p.is_file() and p != index}
    for path in sorted(expected ^ found):
        errors.append(("missing " if path in expected else "extra ") + str(path.relative_to(ICONS)))
    for path in sorted(expected & found):
        error = inspect(path, path.parent.name)
        if error:
            errors.append(f"{path.name}: {error}")
    if "gem" in groups and not errors:
        errors.extend(gem_palette())
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"{len(expected)} WebPs verified against v2 in {len(groups)} group(s)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("v2", type=Path)
    parser.add_argument("group", nargs="?")
    args = parser.parse_args()
    validate(args.v2, args.group)
