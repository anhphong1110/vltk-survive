import numpy as np
from PIL import Image, ImageDraw, ImageFilter


IVORY = {
    0: "#100f13", 50: "#494952", 78: "#a1a5ac", 102: "#dbdbd8",
    133: "#eceae2", 172: "#f2efe0", 224: "#fffcec", 255: "#ffffff",
}
AMBER = {
    0: "#180c04", 35: "#4c240b", 68: "#995016", 111: "#d99a2b",
    150: "#e2a849", 207: "#ffd88a", 255: "#fff9df",
}


def ramp(level, stops):
    palette = np.array([list(bytes.fromhex(value[1:])) for value in stops.values()])
    return np.stack([np.interp(level, list(stops), channel) for channel in palette.T], axis=2)


def metalwork(size, tier):
    mask = Image.new("L", size)
    draw = ImageDraw.Draw(mask)
    center, y, width, height, base = {
        1: (167, 203, 56, 78, 287),
        2: (167, 159, 56, 78, 244),
        3: (161, 172, 55, 76, 256),
    }[tier]
    for w, h, value in [(width, height, 255), (26, 37, 0)]:
        draw.polygon([(center-w, y), (center, y-h), (center+w, y), (center, y+h)], value)
    for offset in range(1-tier, tier, 2):
        x = center + offset * (11 if tier == 2 else 9.5)
        draw.rectangle((x-7, base, x+6, base+36), 255)
    if tier == 2:
        corner = [(0, 0), (111, 0), (113, 43), (105, 65), (91, 86), (65, 101), (0, 115)]
        for dx in (-1, 1):
            for dy in (-1, 1):
                draw.polygon([(167 + dx*(167-x), 156 + dy*(156-y)) for x, y in corner], 255)
    if tier == 3:
        draw.polygon([(80, 0), (240, 0), (237, 54), (196, 54),
                      (164, 82), (132, 54), (83, 56)], 255)
        for side in (-1, 1):
            edge = [(0, 87), (66, 122), (67, 200), (47, 219),
                    (86, 236), (108, 256), (114, 286), (161, 286), (161, 330), (0, 330)]
            draw.polygon([(161 + side*(161-x), y) for x, y in edge], 255)
    return mask


def recolor(image, name):
    element, tier = name.split("-")
    pixels = np.asarray(image, dtype=float)
    rgb = pixels[:, :, :3]
    r, g, b = rgb.transpose(2, 0, 1)
    if element == "kim":
        mask = metalwork(image.size, int(tier))
        metal = np.asarray(mask.filter(ImageFilter.GaussianBlur(0.8))) / 255
        recess = np.asarray(mask.filter(ImageFilter.GaussianBlur(4))) / 255
        stone = ramp(0.3*r + 0.6*g + 0.1*b, IVORY)
        stone *= np.clip(1 - 1.7*recess, 0.24, 1)[:, :, None]
        bevel = image.getchannel("A").filter(ImageFilter.MinFilter(5))
        stone *= (0.64 + 0.36*np.clip(np.asarray(bevel)/223, 0, 1))[:, :, None]
    else:
        metal = np.clip((g - b + 8) / 21, 0, 1)
        stone = ramp((r+b)/2, AMBER)
    pixels[:, :, :3] = rgb * metal[:, :, None] + stone * (1-metal[:, :, None])
    return Image.fromarray(np.uint8(pixels))
