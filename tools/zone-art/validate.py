import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


ROOT = Path(__file__).resolve().parents[2]
ZONES = ROOT / "public/assets/art/zones"
MANIFEST = ROOT / "src/art/zones/zones.json"


def seam(pixels, axis):
    rows = np.moveaxis(pixels.astype(np.float32), axis, 0)
    assert np.array_equal(rows[0], rows[-1]), f"open seam on axis {axis}"
    typical = abs(np.diff(rows, axis=0)).mean()
    for i in (0, -2):
        assert abs(rows[i + 1] - rows[i]).mean() < 2 * typical + 1, f"edge stripe on axis {axis}"


def floor_checks(image):
    assert image.format == "WEBP" and image.size == (1600, 1104) and image.mode == "RGB"
    pixels = np.asarray(image)
    seam(pixels, 0)
    seam(pixels, 1)
    luma = np.asarray(image.convert("L"))
    cells = luma.reshape(12, 92, 16, 100).mean(axis=(1, 3))
    assert 36 < luma.mean() < 112 and 2 < luma.std() < 15
    assert np.ptp(cells) < 20 and luma.max() < 155
    assert (pixels[:, :, 0].astype(int) - pixels[:, :, 1]).max() < 35
    return f"floor μ={luma.mean():.1f} σ={luma.std():.1f} peak={luma.max()} patch Δ={np.ptp(cells):.1f}"


def strip_checks(image):
    assert image.format == "WEBP" and image.size == (1600, 400) and image.mode == "RGBA"
    pixels = np.asarray(image)
    seam(pixels, 1)
    alpha = pixels[:, :, 3].astype(int)
    assert alpha[0].max() == 0 and alpha[80:].min() == 255
    assert np.diff(alpha, axis=0).min() >= 0 and np.diff(alpha, axis=0).max() <= 6


def prop_checks(image, prop):
    assert image.format == "WEBP" and image.mode == "RGBA"
    assert 512 <= max(image.size) <= 1024 and list(image.size) == prop["size"]
    assert prop["base"] == [image.width / 2, image.height]
    alpha = image.getchannel("A")
    a = np.asarray(alpha)
    assert not a[0].any() and not a[:, [0, -1]].any() and a[-1].max() > 64
    assert (a == 0).mean() > 0.04 and (a == 255).mean() > 0.08
    assert (a == 255).sum() > (a > 0).sum() * 0.80
    assert ((a > 0) & (a < 255)).any()
    assert not ((a > 0) & (np.asarray(alpha.filter(ImageFilter.MaxFilter(7))) < 70)).any()
    r, g, b = np.asarray(image, dtype=int)[:, :, :3].transpose(2, 0, 1)
    assert not ((a > 0) & (np.minimum(r, b) - g > 100)).any()


def validate(zone, entry):
    assert re.fullmatch("#[0-9a-fA-F]{6}", entry["baseColor"])
    folder = ZONES / zone
    report = floor_checks(Image.open(folder / "floor.webp"))
    strip_checks(Image.open(folder / "border.webp"))
    props = entry["props"]
    assert 5 <= len(props) <= 7 and len({p["file"] for p in props}) == len(props)
    roles = [p["role"] for p in props]
    assert roles.count("border") >= 2 and roles.count("landmark") == 1 and "filler" in roles
    assert set(roles) == {"border", "landmark", "filler"}
    for prop in props:
        prop_checks(Image.open(folder / prop["file"]), prop)
    assert Image.open(ROOT / f"review/zones-{zone}.png").size == (2560, 1440)
    print(f"{zone}: {len(props)} props, {report}")


if __name__ == "__main__":
    assert MANIFEST.exists(), "missing zone exports"
    entries = json.loads(MANIFEST.read_text())
    sources = json.loads(Path(__file__).with_name("sources.json").read_text())["zones"]
    if not sys.argv[1:]:
        assert entries.keys() == sources.keys(), "source and export zones differ"
    for name in sys.argv[1:] or entries:
        assert entries[name]["baseColor"] == sources[name]["baseColor"]
        assert [p["file"] for p in entries[name]["props"]] == [
            label + ".webp" for label, _, _ in sources[name]["props"]
        ]
        validate(name, entries[name])
