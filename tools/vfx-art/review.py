import json
from functools import lru_cache
from math import atan2, cos, degrees, radians, sin, tau

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from studio import ART, DEPTH, HERE, SPRITES

OUT = HERE / "review"
SWORD, CUT, LOTUS = "thunder/loiKiemTran", "fire/viemBocTram", "fire/cuuDuongLienHoa"
RING, BURST = "fire/ring", "fire/burst"
BLAST = "fire/blast"
SKILLS = json.loads((HERE / "recipes.json").read_text())["skills"]
STAGE = ART / "stage"
GRASS = Image.open(ART / "zones/trucLam/floor.webp").resize((960, 662), Image.Resampling.LANCZOS)
GRASS = GRASS.crop((0, 61, 960, 601)).convert("RGB")
DUSK = Image.blend(Image.new("RGB", GRASS.size, "#172527"), GRASS.filter(ImageFilter.GaussianBlur(1.4)), 0.45)
DUSK = DUSK.quantize(5).convert("RGB")
GRASS = GRASS.filter(ImageFilter.GaussianBlur(0.75)).quantize(20).convert("RGB")
INK, GOLD, CREAM, ASH = "#111819", "#efbd65", "#fff4d7", "#b0b5a7"
CARDS = [
    (SWORD, "Lôi Kiếm Trận", 28, 2),
    (CUT, "Viêm Bộc Trảm", 55, 3),
    (LOTUS, "Cửu Dương Liên Hoa", 22, 6),
    (RING, "Vệt lửa", 30, 1),
    (BURST, "Hỏa kích", 26, 2),
]


@lru_cache(None)
def font(size, bold):
    for face in (("Arial Bold.ttf", "DejaVuSans-Bold.ttf") if bold else ("Arial.ttf", "DejaVuSans.ttf")):
        try:
            return ImageFont.truetype(face, size)
        except OSError:
            pass
    return ImageFont.load_default(size)


def label(pic, xy, text, size=13, color=CREAM, bold=False, align="lm", shadow=False):
    ImageDraw.Draw(pic).text(xy, text, fill=color, font=font(size, bold), anchor=align,
                             stroke_width=int(shadow), stroke_fill=INK)


@lru_cache(None)
def cells(name):
    s = SPRITES[name]
    sheet = Image.open(ART / (name + ".webp")).convert("RGBA")
    w, h = s["width"], s["height"]
    result = []
    for i in range(s["frames"]):
        x, y = i % s["columns"] * w, i // s["columns"] * h
        result.append(sheet.crop((x, y, x + w, y + h)))
    return result


def enemy():
    box = (0, 0, 160, 160)
    foe = Image.open(STAGE / "foes.png").crop(box).convert("RGBA")
    accents = Image.open(STAGE / "accents.png").crop(box).convert("RGBA")
    scarf = ImageChops.multiply(accents, Image.new("RGBA", foe.size, "#3f9bff"))
    combined = Image.alpha_composite(foe, scarf)
    return combined.crop((0, 18, 160, 153)).resize((113, 95), Image.Resampling.LANCZOS)


FOE = enemy()


def actor(pic, x, y):
    ImageDraw.Draw(pic, "RGBA").ellipse((x - 24, y - 8, x + 24, y + 8), fill=(0, 0, 0, 115))
    pic.paste(FOE, (x - 56, y - 95), FOE)


def draw(pic, name, i, x, y, radius, angle=0, opacity=1, height=1):
    s = SPRITES[name]
    im = cells(name)[i]
    factor = radius / s["radius"]
    size = round(im.width * factor), round(im.height * factor * height)
    im = im.resize(size, Image.Resampling.LANCZOS)
    dx, dy = (s["footX"] - 0.5)*im.width, (s["footY"] - 0.5)*im.height
    if angle:
        assert s["rotate"]
        a = radians(angle)
        dx, dy = dx*cos(a) - dy*sin(a), dx*sin(a) + dy*cos(a)
        im = im.rotate(-angle, Image.Resampling.BICUBIC, expand=True)
    origin = (round(x - dx - im.width/2), round(y - dy - im.height/2))
    mask = im.getchannel("A")
    if opacity != 1:
        mask = mask.point(lambda value: round(value * opacity))
    pic.paste(im, origin, mask)


def tile(name, idx, radius):
    pic = GRASS.crop((120, 374, 304, 514))
    if name == CUT:
        actor(pic, 95, 112)
        draw(pic, name, idx, 88, 70, radius)
    elif name == RING:
        draw(pic, name, idx, 92, 108, radius)
        actor(pic, 92, 108)
    else:
        actor(pic, 47, 118)
        draw(pic, name, idx, 125, 76, radius)
    label(pic, (8, 12), f"{idx + 1:02}", 12, CREAM, True, shadow=True)
    return pic


def sheet():
    pic = Image.new("RGB", (1430, 1568), INK)
    label(pic, (22, 31), "HUYỀN LÔI   /   LIỆT HỎA", 23, GOLD, True)
    label(pic, (1412, 32), "PILOT     /     1 : 1   gameplay scale     •     Thổ phỉ   95 px     •     Trúc Lâm     /     0.69 depth", 15, ASH, align="rm")
    for row, (name, title, radius, pose) in enumerate(CARDS):
        y = 65 + row * 300
        s = SPRITES[name]
        ImageDraw.Draw(pic).rectangle((18, y, 282, y + 283), fill="#1f2828")
        label(pic, (32, y + 23), title, 20, CREAM, True)
        label(pic, (32, y + 47), name, 13, ASH)
        detail = cells(name)[pose].copy()
        detail.thumbnail((252, 164), Image.Resampling.LANCZOS)
        pic.paste(detail, (150 - detail.width // 2, y + 146 - detail.height // 2), detail)
        mode = "LOOP" if s["loop"] else "ONCE"
        label(pic, (32, y + 243), f"{mode}    /    {s['frames']} frames    /    {s['fps']:.4g} fps", 13, GOLD, True)
        label(pic, (32, y + 264), f"R {radius}    •    {s['width']} × {s['height']} px    •    detail above", 13, ASH)
        for i in range(12):
            if i < s["frames"]:
                panel = tile(name, i, radius)
            elif name == CUT:
                code = ("base", "a", "b")[i - 9]
                form = SKILLS["viemBocTram"][code]
                panel = GRASS.crop((120, 374, 304, 514))
                draw(panel, RING, 1, 92, 100, form["radius"])
                actor(panel, 92, 100)
                draw(panel, CUT, 2, 92, 70, form["radius"], form["angles"][0], height=0.7 if code == "b" else 1)
                label(panel, (8, 12), f"{code.upper()}   R {form['radius']}", 12, GOLD, True, shadow=True)
            else:
                use, r = [("CRIT", 41.6), ("KILL", 44), ("LOTUS", 45), ("A", 90)][i - 8]
                panel = GRASS.crop((120, 374, 304, 514))
                actor(panel, 92, 112)
                draw(panel, BLAST if r > 60 else BURST, 2 if r > 60 else 3, 92, 70, r)
                label(panel, (8, 12), f"{use}   R {r}", 12, GOLD, True, shadow=True)
            pic.paste(panel, (298 + 186 * (i % 6), y + 144 * (i // 6)))
    pic.quantize(160).save(OUT / "pilot.png", optimize=True)


def play(pic, name, ms, *args, **kwargs):
    s = SPRITES[name]
    i = int(ms * s["fps"] / 1000)
    if ms >= 0 and (s["loop"] or i < s["frames"]):
        draw(pic, name, i % s["frames"], *args, **kwargs)


def orbit(panel, name, ms):
    form = SKILLS[name.split("/")[1]]["base"]
    n, reach = form["count"], form["orbitRadius"]

    def points(time):
        for i in range(n):
            a = tau * (time / 1600 + i / n)
            yield 160 + reach * cos(a), 138 + reach * DEPTH * sin(a), a, i

    if name == LOTUS:
        for time in range(0, 1600, 500):
            age = (ms - time) % 1600
            if age >= 1500:
                continue
            for x, y, _, i in points(time):
                fade = min(1, (1500 - age) / 440)
                play(panel, RING, age + 200 * i, x, y, 30, opacity=0.35 * fade)
    actor(panel, 160 + reach, 138)
    for x, y, a, i in points(ms):
        angle = degrees(atan2(DEPTH * cos(a), -sin(a))) if name == SWORD else 0
        play(panel, name, ms + 800 * i / n, x, y - 28, form["radius"], angle)


def animation(ms):
    pic = Image.new("RGB", (644, 600), INK)
    for j, (name, title, radius, _) in enumerate([CARDS[i] for i in (0, 1, 2, 4)]):
        x, y = j % 2 * 324, j // 2 * 300
        panel = DUSK.crop((70, 264, 390, 528))
        if name in (SWORD, LOTUS):
            orbit(panel, name, ms)
            legend = f"{3 if name == SWORD else 4} × R {radius}    /    1.6 s"
        elif name == CUT:
            age = ms % 800
            if age < 240:
                play(panel, RING, age, 160, 141, radius, opacity=1 - age / 240)
            actor(panel, 160, 141)
            play(panel, CUT, age, 160, 99, radius, -30)
            play(panel, CUT, age - 180, 160, 99, radius, 30)
            legend = "2 × R 55    /    +180 ms"
        else:
            play(panel, BLAST, ms % 800 - 480, 160, 152, 90)
            actor(panel, 160, 152)
            for i, r in enumerate((26, 45)):
                play(panel, BURST, ms % 800 - 240 * i, 160, 104, r)
            legend = "R 26   /   45   /   90"
        pic.paste(panel, (x, y + 32))
        label(pic, (x + 8, y + 15), title, 15, GOLD, True)
        label(pic, (x + 310, y + 15), legend, 12, CREAM, align="rm")
    return pic


def review_palette(pic, name, count):
    accents = [63, 155, 255, 35, 83, 148]
    if name == "variants":
        accents.extend([79, 197, 108, 154, 244, 171, 18, 116, 54])
    colors = count - len(accents)//3
    palette = pic.quantize(colors, method=Image.Quantize.MEDIANCUT)
    palette.putpalette(palette.getpalette()[:colors*3] + accents)
    return palette


def save_motion(name, render, duration):
    times = [round(i*100/15)*10 for i in range(round(duration*15/1000))]
    intervals = [b-a for a,b in zip(times,times[1:]+[duration])]
    frames = [render(ms) for ms in times]
    sample = Image.new("RGB", (frames[0].width, frames[0].height*3))
    for j in range(3):
        sample.paste(frames[j*len(frames)//5], (0, j*frames[0].height))
    palette = review_palette(sample, name, 63)
    images = [pic.quantize(palette=palette, dither=Image.Dither.NONE) for pic in frames]
    images[0].save(OUT / f"{name}.gif", save_all=True, append_images=images[1:], loop=0, duration=intervals, optimize=True)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    sheet()
    save_motion("pilot", animation, 1600)
