from statistics import median

from PIL import Image, ImageDraw, ImageFont

from figure import ART, HERE, MOSS, ROOT, cells, load, paths


REVIEW = ROOT / "review"
FIGURES = load(ART / "frames.json")
MOBS = ["thietGiac", "dangDong", "tanSu", "monVe", "thuongBang", "hanVu", "hoaBinh", "voNhan", "thachMon"]
BOSSES = ["hanBangTruongLao", "huyetMaTuongQuan"]
LEGACY = ["thoPhi", "soi", "cungThu", "traiChu", "hoaDangNuong", "songSu0", "songSu1", "voDienTongSu"]


def strip(key):
    return Image.open(paths(key, FIGURES[key])[0])


def full_row(key):
    windups = strip(key)
    if key not in LEGACY:
        return windups
    sheet, row = load(HERE / f"{key}.json")["legacy"]
    source = Image.open(ART.parent / f"stage/{sheet}.png")
    y = int(row) * 160
    runs = cells(source.crop((0, y, source.width, y + 160)))
    sprites = [frame.crop(frame.getbbox()) for frame in runs]
    meta = FIGURES[key]
    side = meta["cell"]
    target = meta["standingHeight"] * (1.15 if key == "soi" else 1)
    scale = min(target / median(s.height for s in sprites), (side - 8) / max(s.width for s in sprites))
    result = Image.new("RGBA", (6 * side + windups.width, side))
    for index, sprite in enumerate(sprites):
        size = tuple(round(d * scale) for d in sprite.size)
        sprite = sprite.resize(size, Image.Resampling.LANCZOS)
        result.paste(sprite, (index * side + (side - sprite.width) // 2, meta["feetY"] + 1 - sprite.height))
    result.paste(windups, (6 * side, 0))
    return result


def title(canvas, position, text, size):
    draw = ImageDraw.Draw(canvas)
    draw.text(position, text, font=ImageFont.load_default(size=size), fill=(234, 219, 182), anchor="mm")


def contact(keys, name):
    width = max(strip(k).width for k in keys)
    height = sum(FIGURES[k]["cell"] + 32 for k in keys)
    canvas = Image.new("RGB", (width, height), MOSS)
    y = 0
    for key in keys:
        art = full_row(key)
        label = key + ("   |   existing run 0-5   /   new windup 6+" if key in LEGACY else "")
        title(canvas, (width // 2, y + 17), label, 20)
        canvas.paste(art, ((width - art.width) // 2, y + 32), art)
        y += art.height + 32
    canvas.save(REVIEW / name)


def lineup():
    groups = [MOBS + LEGACY[:3], BOSSES + LEGACY[3:]]
    canvas = Image.new("RGB", (1968, 510), MOSS)
    for keys, baseline in zip(groups, [161, 460]):
        for index, key in enumerate(keys):
            frame = cells(strip(key))[0]
            sprite = frame.crop(frame.getbbox())
            settings = load(HERE / f"{key}.json")
            scale = settings["gameHeight"] / FIGURES[key]["standingHeight"]
            sprite = sprite.resize(tuple(round(d * scale) for d in sprite.size), Image.Resampling.LANCZOS)
            center = round((index + 0.5) * canvas.width / len(keys))
            canvas.paste(sprite, (center - sprite.width // 2, baseline - sprite.height), sprite)
            title(canvas, (center, baseline + 23), key, 15)
    canvas.save(REVIEW / "foes-lineup.png")


if __name__ == "__main__":
    contact(MOBS, "foes-all-1.png")
    contact(BOSSES + LEGACY, "foes-all-2.png")
    lineup()
