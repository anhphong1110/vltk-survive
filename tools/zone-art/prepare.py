import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps


def bitmap(data):
    return Image.fromarray(data.round().clip(0, 255).astype(np.uint8))


def quilt(data, overlap):
    end, start = data[:, -overlap:], data[:, :overlap]
    h = len(data)
    costs = np.square(end - start).mean(axis=2)
    costs[:, :5] = costs[:, -5:] = np.inf
    for i in range(1, h):
        above = costs[i - 1]
        costs[i, 1:-1] += np.minimum(np.minimum(above[:-2], above[2:]), above[1:-1])
    path = np.empty(h, int)
    path[-1] = costs[-1].argmin()
    for i in range(h - 2, -1, -1):
        x = path[i + 1]
        path[i] = x - 1 + costs[i, x - 1:x + 2].argmin()
    blend = ((np.arange(overlap) - path[:, None]) / 8 + 0.5).clip(0, 1)[:, :, None]
    join = end * (1 - blend) + start * blend
    result = np.concatenate((join, data[:, overlap:-overlap]), axis=1)
    return np.roll(result, result.shape[1] // 2, axis=1)


def repair(image, size, vertical):
    pixels = np.asarray(image, np.float32)
    pixels = quilt(pixels, image.width // 12)
    if vertical:
        pixels = quilt(pixels.transpose(1, 0, 2), image.height // 10).transpose(1, 0, 2)
    enlarged = bitmap(pixels).resize((size[0] - 1, size[1] - int(vertical)), Image.Resampling.LANCZOS)
    return Image.fromarray(np.pad(np.asarray(enlarged), ((0, int(vertical)), (0, 1), (0, 0)), "wrap"))


def floor_tile(image, zone):
    width = min(image.width, zone.get("sampleWidth", round(image.height * 1600 / 1104)))
    left = (image.width - width) // 2
    image = image.crop((left, 0, left + width, image.height))
    rgb = np.asarray(image, np.float32)
    gray = image.convert("L")
    luma = np.asarray(gray, np.float32)
    detail = luma - np.asarray(gray.filter(ImageFilter.GaussianBlur(36)), np.float32)
    detail *= zone["contrast"] / max(detail.std(), 1.0)
    chroma = rgb - luma[:, :, None]
    chroma -= chroma.mean(axis=(0, 1))
    grade = zone["floorColor"] + (34 * np.tanh(detail / 34))[:, :, None]
    graded = bitmap(grade + chroma.clip(-22, 22) * zone.get("saturation", 0.55))
    return repair(graded, (1600, 1104), True)


def ground_strip(image):
    strip = repair(image, (1600, 400), False)
    t = np.clip(np.arange(400) / 80, 0, 1)
    fade = t * t * (3 - 2 * t)
    strip.putalpha(bitmap(np.tile(fade[:, None] * 255, (1, 1600))))
    return strip


def level(image, slope):
    if not slope:
        return image
    offset = slope * image.width
    size = image.width, image.height + round(abs(offset))
    matrix = (1, 0, 0, slope, 1, -max(0, offset))
    return image.transform(size, Image.Transform.AFFINE, matrix, Image.Resampling.BICUBIC)


def isolated(cut, long_edge, slope):
    a = np.asarray(cut.getchannel("A"), np.float32)
    connected = bitmap((a > 60) * 255).filter(ImageFilter.MaxFilter(5))
    center = a.shape[0] // 2, a.shape[1] // 2
    ys, xs = np.where(a > 220)
    nearest = ((ys - center[0]) ** 2 + (xs - center[1]) ** 2).argmin()
    ImageDraw.floodfill(connected, (int(xs[nearest]), int(ys[nearest])), 128)
    a = np.where(np.asarray(connected) == 128, (a - 40) * 255 / 150, 0)
    cut.putalpha(bitmap(a))
    cut = level(cut, slope)
    cut = ImageOps.expand(cut.crop(cut.getbbox()), 3)
    scale = long_edge / max(cut.size)
    size = tuple(round(n * scale) for n in cut.size)
    sprite = cut.resize(size, Image.Resampling.LANCZOS)
    alpha = sprite.getchannel("A")
    a = np.asarray(alpha)
    a = np.where((a < 12) | (np.asarray(alpha.filter(ImageFilter.MaxFilter(7))) < 90), 0, a)
    sprite.putalpha(Image.fromarray(np.where(a > 243, 255, a).astype(np.uint8)))
    bottom = sprite.getchannel("A").point(lambda p: 255 if p > 64 else 0).getbbox()[3]
    return sprite.crop((0, bottom - sprite.height, sprite.width, bottom))
