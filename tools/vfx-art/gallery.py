from math import cos, sin, tan

from PIL import Image

from review import ASH, DUSK, GOLD, GRASS, INK, OUT, SKILLS, SWORD, actor, cells, label, orbit, play, review_palette, save_motion
from studio import DEPTH, SPRITES

THUNDER = [
    ("Lôi Kiếm Trận", "3 × R28", 220),
    ("Liệt Địa Chấn", "R190   /   70°", 140),
    ("Lôi Trượng Trấn", "B   /   R80", 85),
    ("Thiên Lôi Võng", "R115", 160),
    ("Bàn Thạch Lôi Giáp", "6 s", 260),
    ("Lôi Trống", "A   /   R95–165", 440),
]


def sector(pic, name, ms, x, y, radius, half, lanes):
    s = SPRITES[name]
    index = int(ms*s["fps"]/1000)
    if not 0 <= index < s["frames"]:
        return
    src = cells(name)[index]
    zoom = radius/s["radius"]
    k = tan(half/lanes)/tan(0.26)
    for i in range(lanes):
        a = -half + (i+0.5)*2*half/lanes
        xx, xy = cos(a)/zoom, sin(a)/(DEPTH*zoom)
        yx, yy = -DEPTH*sin(a)/(zoom*k), cos(a)/(zoom*k)
        mat = (xx, xy, src.width*s["footX"]-x*xx-y*xy, yx, yy, src.height*s["footY"]-x*yx-y*yy)
        im = src.transform(pic.size, Image.Transform.AFFINE, mat, Image.Resampling.BILINEAR)
        pic.paste(im, (0, 0), im)


def thunder(pic, i, ms):
    nova = "thunder/nova"
    if i == 0:
        orbit(pic, SWORD, ms)
    elif i == 1:
        form = SKILLS["lietDiaChan"]["base"]
        sector(pic, "thunder/lietDiaChan", ms, 44, 148, form["radius"], form["halfAngle"], form["lanes"])
        actor(pic, 186, 156)
    elif i == 2:
        play(pic, nova, ms, 160, 196, 80)
        actor(pic, 160, 196)
        play(pic, "thunder/loiTruongTran", ms, 160, 196, 80)
    elif i == 3:
        play(pic, "thunder/thienLoiVong", ms, 160, 143, 115, opacity=0.84)
        actor(pic, 160, 143)
    elif i == 4:
        play(pic, nova, ms - 380, 160, 168, 95)
        actor(pic, 160, 168)
        play(pic, "thunder/banThachLoiGiap", ms, 160, 126, 60, opacity=0.8)
    else:
        for j in range(3):
            play(pic, nova, ms - 180*j, 168, 132, 95+35*j)
        actor(pic, 168, 132)


def compose(cards, painter, ms, cols, title):
    rows = (len(cards)+cols-1)//cols
    pic = Image.new("RGB", (cols*340, rows*294+40), INK)
    label(pic, (12, 19), title, 18, GOLD, True)
    label(pic, (pic.width-12, 19), "Thổ phỉ    95 px     /     1 px = 1 su     /     Trúc Lâm", 13, ASH, align="rm")
    for i, (name, legend, pose) in enumerate(cards):
        panel = (GRASS if ms is None else DUSK).crop((70, 264, 406, 526))
        painter(panel, i, pose if ms is None else ms)
        x, y = i%cols*340 + 2, i//cols*294 + 40
        pic.paste(panel, (x, y))
        label(pic, (x+8, y+275), name, 15, GOLD, True)
        label(pic, (x+328, y+275), legend, 12, ASH, align="rm")
    return pic


def gallery(name, cards, painter, title, cols=3, duration=800):
    OUT.mkdir(exist_ok=True)
    poster = compose(cards, painter, None, cols, title)
    if name == "variants":
        poster = poster.quantize(palette=review_palette(poster, name, 160), dither=Image.Dither.NONE)
    else:
        poster = poster.quantize(160)
    poster.save(OUT/(name+".png"), optimize=True)
    save_motion(name, lambda ms: compose(cards, painter, ms, cols, title), duration)


if __name__ == "__main__":
    gallery("thunder", THUNDER, thunder, "HUYỀN LÔI")
