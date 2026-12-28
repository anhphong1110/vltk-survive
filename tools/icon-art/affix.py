from math import cos, radians, sin

from PIL import Image, ImageDraw

SCALE = 4
PAPER = "#F0E7D3"


def points(coords):
    return [(round(SCALE*x), round(SCALE*y)) for x, y in coords]


def turn(coords, degrees):
    c, s = cos(radians(degrees)), sin(radians(degrees))
    return [(128 + x*c - y*s, 128 + x*s + y*c) for x, y in coords]


def broken_disc(draw):
    for start in range(0, 360, 120):
        draw.arc(points([(20, 20), (236, 236)]), start+10, start+110, 255, SCALE*56)


def shield(draw):
    draw.polygon(points([(26, 20), (230, 20), (216, 159), (128, 236), (40, 159)]), 255)
    for x in (55, 165):
        draw.rectangle(points([(x, 48), (x+36, 84)]), 0)
    draw.polygon(points([(111, 20), (145, 20), (128, 172)]), 0)


def speed(draw):
    for x in (20, 133):
        draw.polygon(points([(x, 44), (x+50, 44), (x+103, 128),
                             (x+50, 212), (x, 212), (x+50, 128)]), 255)


def split(draw):
    draw.ellipse(points([(20, 20), (236, 236)]), 255)
    draw.polygon(points([(125, 12), (172, 12), (128, 111), (178, 111),
                         (122, 244), (81, 244), (125, 145), (76, 145)]), 0)


def fire(draw):
    draw.polygon(points([(83, 186), (60, 173), (45, 154), (39, 126),
                         (45, 100), (67, 64), (68, 94), (81, 113),
                         (90, 87), (112, 60), (124, 37), (125, 20),
                         (147, 39), (164, 69), (169, 101), (163, 121),
                         (186, 103), (197, 75), (214, 112), (215, 141),
                         (207, 162), (187, 180), (157, 188), (157, 165),
                         (150, 149), (127, 120), (119, 143), (102, 166),
                         (101, 187)]), 255)
    draw.rectangle(points([(39, 206), (217, 236)]), 255)


def frost(draw):
    branch = [(-13, 0), (-13, -48), (-39, -69), (-26, -88),
              (-13, -78), (-13, -108), (13, -108), (13, -78),
              (26, -88), (39, -69), (13, -48), (13, 0)]
    for angle in range(0, 360, 60):
        draw.polygon(points(turn(branch, angle)), 255)
    draw.polygon(points([(128, 71), (177, 128), (128, 185), (79, 128)]), 255)
    draw.polygon(points([(128, 100), (150, 128), (128, 156), (106, 128)]), 0)


def chain(draw):
    link = [(-54, -14), (-54, -99), (54, -99), (54, -14),
            (26, -14), (26, -71), (-26, -71), (-26, -14)]
    for angle in (45, 225):
        draw.polygon(points(turn(link, angle)), 255)
    draw.polygon(points(turn([(-13, -50), (13, -50), (13, 50), (-13, 50)], 45)), 255)


def rebound(draw):
    draw.rectangle(points([(206, 26), (236, 230)]), 255)
    draw.polygon(points([(40, 34), (91, 34), (188, 127), (99, 208),
                         (119, 233), (20, 231), (24, 136), (50, 164),
                         (119, 123)]), 255)


MARKS = {
    "tanKhi": broken_disc, "hoGiap": shield, "tocHanh": speed, "phanTach": split,
    "hoaHoan": fire, "hanSuong": frost, "lienKet": chain, "phanChan": rebound,
}


def mark(name):
    mask = Image.new("L", (256*SCALE, 256*SCALE))
    MARKS[name](ImageDraw.Draw(mask))
    mask = mask.resize((256, 256), Image.Resampling.LANCZOS)
    image = Image.new("RGB", mask.size, PAPER)
    image.putalpha(mask.point(lambda p: 0 if p < 8 else 255 if p > 247 else p))
    return image
