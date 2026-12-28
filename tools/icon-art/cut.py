import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def silk_rosette(image):
    flower = image.crop((62, 143, 97, 171)).resize((52, 48), Image.Resampling.LANCZOS)
    y, x = np.indices((48, 52))
    mask = np.clip(1 - (((x-26)/26)**2 + ((y-24)/24)**2 - 0.65)*3, 0, 1)
    image.paste(flower, (94, 113), Image.fromarray(np.uint8(mask*255)))


def crown_inlay(crown, pendant):
    bolt = pendant.crop((69, 128, 112, 220)).convert("RGBA")
    r, g, b, _ = np.asarray(bolt, dtype=float).transpose(2, 0, 1)
    alpha = np.minimum((r - 130)/50, (r-b-25)/35)
    y, x = np.indices(alpha.shape)
    alpha[(x + y*0.4 < 22) | (x + y*0.4 > 60)] = 0
    bolt.putalpha(Image.fromarray(np.uint8(255*np.clip(alpha, 0, 1))))
    crown.alpha_composite(bolt.resize((31, 62), Image.Resampling.LANCZOS), (111, 46))
    return crown


def v1_cut(image, name):
    if name == "tuiThom":
        silk_rosette(image)
    rgb = np.asarray(image, dtype=float)
    mask = (rgb.max(axis=2) > 27) | (np.ptp(rgb, axis=2) >= 6)
    if name == "nonLa":
        mask[139:146, 179:185] |= np.ptp(rgb[139:146, 179:185], axis=2) >= 3
    matte = Image.fromarray(np.uint8(mask) * 255)
    if name == "muLongHac":
        ImageDraw.Draw(matte).polygon(
            [(110, 62), (198, 51), (190, 156), (192, 161),
             (187, 215), (117, 220)], fill=255
        )
    size = 9 if name in ("khanVan", "muLongHac") else 5
    matte = matte.filter(ImageFilter.MaxFilter(size)).filter(ImageFilter.MinFilter(size))
    ImageDraw.floodfill(matte, (0, 0), 128)
    if name == "nonLa":
        ImageDraw.floodfill(matte, (128, 163), 128)
    if name == "ngocBoiSongNgu":
        for point in [(122, 134), (118, 96), (123, 165)]:
            if not matte.getpixel(point):
                ImageDraw.floodfill(matte, point, 128)
    matte = matte.point(lambda p: 0 if p == 128 else 255)
    image.putalpha(matte.filter(ImageFilter.GaussianBlur(0.55)))
    return image


def generated_cut(image, threshold=40, solid=223):
    image = image.convert("RGBA")
    alpha = image.getchannel("A")
    image.putalpha(alpha.point(lambda a: round((a - threshold) * 255 / (solid - threshold))))
    return image


def isolate_equipment(source, n):
    pair = source.crop((0, 0, 680, 400))
    y, x = np.indices((400, 680))
    alpha = np.asarray(pair.getchannel("A"))
    pair.putalpha(Image.fromarray(np.where((x >= 375 - y * 0.16) == bool(n), alpha, 0)))
    return pair


def fit(image):
    bounds = image.getchannel("A").point(lambda p: 255 if p >= 100 else 0).getbbox()
    if not bounds:
        raise ValueError("Empty icon")
    x0, y0, x1, y1 = bounds
    scale = 216 / max(x1-x0, y1-y0)
    image = image.crop((x0-3, y0-3, x1+3, y1+3))
    size = tuple(round(dimension*scale) for dimension in image.size)
    icon = image.resize(size, Image.Resampling.LANCZOS)
    icon.putalpha(icon.getchannel("A").point(lambda p: 0 if p < 8 else 255 if p > 247 else p))
    canvas = Image.new("RGBA", (256, 256))
    canvas.paste(icon, ((256-icon.width)//2, (256-icon.height)//2))
    return canvas
