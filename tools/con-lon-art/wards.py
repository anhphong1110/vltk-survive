from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import map_coordinates

from canvas import SCALE, TURN, Frame, blurred, ellipse_ring, periodic_noise, puffs, sample, smooth, spot, star, strokes
from thunder import forked, glowing, jagged, sparks

FONT = "/usr/share/fonts/truetype/droid/DroidSansFallbackFull.ttf"
TRIGRAMS = [(1, 1, 1), (1, 1, 0), (1, 0, 1), (1, 0, 0), (0, 1, 1), (0, 1, 0), (0, 0, 1), (0, 0, 0)]
FLATNESS = 0.72


@lru_cache
def fret_tile():
    tile = Image.new("L", (256, 128), 0)
    pen = ImageDraw.Draw(tile)
    pen.rounded_rectangle((14, 8, 242, 120), 22, outline=255, width=9)
    for left, right in ((30, 118), (138, 226)):
        pen.rounded_rectangle((left, 24, right, 60), 12, outline=255, width=9)
        pen.rounded_rectangle((left, 70, right, 104), 12, outline=255, width=9)
        middle = (left + right) // 2
        pen.line((middle, 24, middle, 48), fill=255, width=9)
        pen.line((left + 18, 87, right - 18, 87), fill=255, width=8)
    pen.rectangle((120, 34, 136, 50), fill=0)
    return np.asarray(tile, float) / 255


def tile_at(tile, u, v):
    return map_coordinates(tile, [v * (tile.shape[0] - 1), u * (tile.shape[1] - 1)], order=1, mode="constant")


def band(value, low, high, soft=0.012):
    return smooth(low - soft, low + soft, value) * (1 - smooth(high - soft, high + soft, value))


def trigrams(radius, angle, low, high):
    level = np.zeros_like(radius)
    slot = np.mod(angle / TURN * 8, 8)
    across = np.mod(slot, 1) - 0.5
    for index, lines in enumerate(TRIGRAMS):
        here = np.floor(slot) == index
        for row, solid in enumerate(lines):
            start = low + (high - low) * row / 3
            bar = band(radius, start, start + (high - low) * 0.2, 0.006) * band(across, -0.3, 0.3, 0.02)
            level += here * bar * (1 if solid else 1 - band(across, -0.06, 0.06, 0.015))
    return level


def ward_array(ramp="gold", count=12):
    grain = periodic_noise(5, roughness=1.4, stretch=0.35)
    frames = []
    for index in range(count):
        t = index / count
        frame = Frame(384, 288)
        dx, dy = (frame.x - 192) / 182, (frame.y - 144) / (182 * FLATNESS)
        radius, angle = np.hypot(dx, dy), np.mod(np.arctan2(dy, dx), TURN)
        turned = np.mod(angle + t * TURN / 8, TURN)
        rays = 0.6 + 0.8 * sample(grain, angle / TURN * 2 + t, np.full_like(radius, 0.3))
        frame.over(np.array([0.1, 0.07, 0.02]), 0.42 * band(radius, 0.3, 0.97, 0.05))
        frame.light(0.26 * band(radius, 0.4, 0.96, 0.1) * rays, ramp, 0.6)
        slot = turned / TURN * 8
        across = np.mod(slot, 1)
        block = tile_at(fret_tile(), np.clip((across - 0.05) / 0.9, 0, 1), np.clip((0.955 - radius) / 0.215, 0, 1))
        fret = block * band(radius, 0.74, 0.955) * band(across, 0.05, 0.95, 0.01)
        inner = trigrams(radius, angle, 0.53, 0.67) * (0.72 + 0.28 * np.cos(angle * 1 - t * TURN))
        lines = sum(np.exp(-(((radius - at) / 0.0065) ** 2)) for at in (0.975, 0.72, 0.5))
        ink = np.clip(fret + inner + lines, 0, 1)
        frame.light(blurred(ink, 4) * 0.95, ramp, 0.8)
        frame.light(ink * (0.8 + 0.2 * np.cos(angle - t * TURN)), ramp)
        frames.append(frame)
    return frames


def letters(frame, text, x, y, size):
    plane = Image.new("L", (frame.shape[1], frame.shape[0]), 0)
    font = ImageFont.truetype(FONT, round(size * SCALE))
    ImageDraw.Draw(plane).text((x * SCALE, y * SCALE), text, font=font, fill=255, anchor="mm", stroke_width=round(size * SCALE * 0.022))
    return np.asarray(plane, float) / 255


def brushed(level, frame, seed=3, sway=3.0):
    grain = periodic_noise(seed, roughness=1.5)
    push = lambda shift: (sample(grain, frame.x / 90 + shift, frame.y / 90) - 0.5) * sway * SCALE
    ys, xs = np.mgrid[0 : level.shape[0], 0 : level.shape[1]].astype(float)
    bent = map_coordinates(level, [ys + push(0), xs + push(0.4)], order=1, mode="constant")
    dry = sample(periodic_noise(seed + 1, roughness=0.7, stretch=4), frame.x / 60, frame.y / 60)
    return np.clip(blurred(bent, 0.5) * (0.72 + 0.5 * dry), 0, 1)


def paper(frame, x, y, w, h, turn=0.0, shine=None, blaze=0.0):
    dx, dy = frame.x - x, frame.y - y
    u = (dx * np.cos(turn) + dy * np.sin(turn)) / w + 0.5
    v = (-dx * np.sin(turn) + dy * np.cos(turn)) / h + 0.5
    soft = 1.4 / w
    mask = band(u, 0, 1, soft) * band(v, 0, 1, soft * w / h)
    grain = sample(periodic_noise(12, roughness=1.2, stretch=0.4), u * 0.6, v * 0.6)
    tone = 0.62 + 0.3 * grain - 0.25 * np.abs(u - 0.5) - 0.12 * v
    base = np.array([0.98, 0.76, 0.24]) * tone[..., None] * 1.18
    frame.over(np.clip(base, 0, 1), mask)
    border = mask * (1 - band(u, 0.07, 0.93, 0.02) * band(v, 0.04, 0.96, 0.012))
    frame.over(np.array([0.45, 0.2, 0.04]), 0.75 * border)
    ink = np.zeros_like(u)
    for at, width in ((0.12, 0.62), (0.2, 0.4), (0.8, 0.7), (0.88, 0.5)):
        ink += band(v, at - 0.013, at + 0.013, 0.006) * band(u, 0.5 - width / 2, 0.5 + width / 2, 0.02)
    spine = band(u, 0.46, 0.54, 0.02) * band(v, 0.12, 0.88)
    curls = np.exp(-(((np.abs(u - 0.5) - 0.2 - 0.09 * np.sin(v * 38)) / 0.045) ** 2)) * band(v, 0.25, 0.76)
    seals = sum(np.exp(-(((np.hypot((u - 0.5) * w / h, v - at) - 0.07) / 0.016) ** 2)) for at in (0.36, 0.52, 0.68))
    frame.over(np.array([0.62, 0.1, 0.05]), mask * np.clip(ink + spine + curls + seals, 0, 1) * 0.94)
    if shine is not None:
        frame.light(mask * np.exp(-(((v - shine) / 0.06) ** 2)) * 1.1, "ivory")
    if blaze > 0:
        frame.light(mask * blaze, "gold")
        frame.light(blurred(mask, 9) * blaze * 0.9, "gold", 0.8)


def rune_rain(frame, rng_seed, t, ramp="ember"):
    rng = np.random.default_rng(rng_seed)
    level = np.zeros(frame.shape)
    streaks = []
    for column in range(6):
        angle = column / 6 * TURN + 0.4
        x = 128 + np.cos(angle) * 88
        y = 176 + np.sin(angle) * 44 - 120 * np.mod(t * 1.1 + rng.uniform(0, 1), 1)
        for mark in range(5):
            shape = rng.uniform(-2.4, 2.4, (4, 2)) + (x, y + mark * 7)
            streaks.append((shape, 1.2, 1.0))
        level += 0.25 * np.exp(-(((frame.x - x) / 1.4) ** 2)) * band(frame.y, y - 34, y + 34, 12)
    marks = strokes(frame, streaks)
    frame.light(level + blurred(marks, 2.4) * 1.3, ramp, 0.75)
    frame.light(marks, "gold")


def standing_ward(count=14):
    frames = []
    for index in range(count):
        t = index / (count - 1)
        rng = np.random.default_rng(60 + index)
        frame = Frame(256, 256)
        life = smooth(0, 0.12, t) * (1 - smooth(0.74, 1, t))
        layout = np.random.default_rng(23)
        clumps = [(128 + np.cos(a + t * 0.7) * 94, 180 + np.sin(a + t * 0.7) * 48, layout.uniform(17, 27)) for a in np.arange(10) / 10 * TURN]
        puffs(frame, sorted(clumps, key=lambda clump: clump[1]), "mist", t, 0.4 * life)
        beam = np.exp(-(((frame.x - 128) / 15) ** 2)) * band(frame.y, 96, 188, 14)
        threads = 0.6 + 0.4 * np.cos((frame.x - 128) * 1.5 + index)
        frame.light(0.85 * beam * threads * life, "ivory", 0.8)
        rim = ellipse_ring(frame, 128, 186, 22, 9, 2.2)
        frame.light((rim + 0.6 * blurred(rim, 4)) * life, "ivory")
        if t < 0.9:
            drop = 1 - smooth(0, 0.16, t)
            paper(frame, 128, 112 - 60 * drop, 30, 66, 0.05 * np.sin(index), shine=np.mod(t * 2.4, 1.3), blaze=0.35 * max(0, 1 - t * 5))
            frame.fade(1 if t < 0.74 else 1 - smooth(0.74, 0.95, t))
        rune_rain(frame, 8, t)
        burst = np.exp(-(((t - 0.2) / 0.13) ** 2))
        frame.light(1.3 * burst * (star(frame, 128, 112, 104, 3) + spot(frame, 128, 112, 22)), "ivory")
        sparks(frame, rng, 128, 112, 24, 20 + 70 * t, "gold", value=1 - 0.7 * t)
        frame.fade(1 - smooth(0.86, 1, t))
        frames.append(frame)
    return frames


def crater(frame, t, seed):
    rough = periodic_noise(seed, roughness=1.5)
    cx, cy = 160, 336
    dx, dy = (frame.x - cx) / 118, (frame.y - cy) / 74
    radius, angle = np.hypot(dx, dy), np.arctan2(dy, dx) / TURN
    grow = 0.35 + 0.65 * smooth(0, 0.4, t)
    wobble = 0.07 * (sample(rough, angle * 3, np.full_like(angle, 0.2 + t * 0.12)) - 0.5) * 2
    edge = radius / grow + wobble
    melt = 1 - smooth(0.45, 1, t)
    lava = np.exp(-(((edge - 0.88) / 0.1) ** 2)) * (0.55 + 0.7 * sample(rough, angle * 6, radius * 0.7 + t * 0.3))
    frame.over(np.array([0.12, 0.05, 0.02]), 0.6 * smooth(1.0, 0.75, edge) * (1 - 0.6 * smooth(0.7, 1, t)))
    glass = smooth(0.84, 0.55, edge) * (0.55 + 0.6 * sample(rough, frame.x / 130 + t * 0.2, frame.y / 90))
    frame.light(glass * melt, "ivory", 0.82)
    frame.light(blurred(lava, 5) * (0.5 + 0.6 * melt), "ember", 0.8)
    frame.light(lava * (0.45 + 0.65 * melt), "ember")


def judgement(count=14):
    frames = []
    for index in range(count):
        rng = np.random.default_rng(500 + index)
        t = index / (count - 1)
        frame = Frame(320, 416)
        foot = (160, 332)
        crater(frame, t, 19)
        strike = 1 - smooth(0.42, 0.78, t)
        if strike > 0:
            column = np.exp(-(((frame.x - 160) / 21) ** 2)) * (1 - smooth(326, 342, frame.y)) * smooth(-20, 60, frame.y)
            frame.light(0.62 * column * strike, "gold", 0.85)
            glowing(frame, forked(rng, (160 + rng.uniform(-8, 8), 8), foot, 17, 3, 92, 4.8), "ivory", 10, strike)
            glowing(frame, [(jagged(rng, (158, 10), foot, 34), 2, 0.9), (jagged(rng, (166, 10), foot, 26), 1.6, 0.85)], "gold", 6, strike)
        if t < 0.55:
            for side in (-1, 1):
                at = (160 + side * 82, 330 + side * 14)
                glowing(frame, forked(rng, (at[0] - side * 12, 150), at, 14, 2, 46, 2.6), "gold", 6, 0.95 * (1 - t))
                frame.light(star(frame, *at, 34, 1.8), "ivory", 1 - t)
                sparks(frame, rng, *at, 16, 30, "gold")
        frame.light(1.4 * strike * (spot(frame, *foot, 34, 0.55) + star(frame, *foot, 118, 3)), "ivory")
        shards = np.random.default_rng(6)
        chips = []
        for _ in range(26):
            angle, pace = shards.uniform(0, TURN), shards.uniform(0.5, 1)
            far = (40 + 105 * pace * smooth(0, 0.85, t)) * 1.05
            x, y = 160 + np.cos(angle) * far, 326 + np.sin(angle) * far * 0.6 - 74 * pace * np.sin(min(1, t * 1.15) * np.pi)
            size = shards.uniform(2, 5)
            chips.append(([(x, y), (x + size, y + size * 0.6), (x + size * 0.3, y + size * 1.3), (x, y)], 1.8, 1.0))
        frame.light(strokes(frame, chips) * (0.95 - 0.4 * t), "dust", 1 - smooth(0.7, 1, t))
        frame.fade(1 - smooth(0.72, 1, t))
        frames.append(frame)
    return frames


def glyph_seal(text, ramp, count=12):
    frames = []
    for index in range(count):
        t = index / (count - 1)
        rng = np.random.default_rng(220 + index)
        frame = Frame(256, 256)
        spin = 0.5 + t * 2.4
        swell = 0.55 + 0.45 * smooth(0, 0.3, t)
        frame.light(0.4 * spot(frame, 128, 128, 74 * swell), ramp, 0.8)
        for size, width in ((92, 2.2), (72, 1.5)):
            ring = ellipse_ring(frame, 128, 128, size * swell, size * swell, width)
            sweep = 0.45 + 0.55 * np.cos(np.arctan2(frame.y - 128, frame.x - 128) - spin * 3)
            frame.light((ring + 0.8 * blurred(ring, 4)) * sweep, ramp)
        for slip in range(6):
            angle = slip / 6 * TURN + spin
            far = 98 * swell + 7 * np.sin(t * 9 + slip)
            paper(frame, 128 + np.cos(angle) * far, 128 + np.sin(angle) * far, 17, 36, angle + np.pi / 2, blaze=0.15)
        sign = brushed(letters(frame, text, 128, 126, 104 * (1.5 - 0.5 * smooth(0, 0.25, t))), frame)
        frame.over(np.array([0.05, 0.12, 0.05]) if ramp == "jade" else np.array([0.2, 0.1, 0.02]), np.clip(blurred(sign, 5) * 1.6, 0, 0.72))
        frame.light(blurred(sign, 4) * 1.1, ramp, 0.75)
        frame.light(np.clip(sign * 1.25, 0, 1), "ivory" if ramp != "jade" else "jade")
        frame.light(1.3 * (1 - smooth(0, 0.3, t)) * star(frame, 128, 128, 118, 3), "ivory")
        sparks(frame, rng, 128, 128, 14, 56 + 50 * t, ramp)
        frame.fade(smooth(-0.1, 0.1, t) * (1 - smooth(0.68, 1, t)))
        frames.append(frame)
    return frames


def lying_talisman(count=12):
    frames = []
    for index in range(count):
        t = index / count
        frame = Frame(128, 176)
        pulse = 0.5 + 0.5 * np.cos(t * TURN)
        frame.light((0.3 + 0.25 * pulse) * spot(frame, 64, 92, 52, 1.25), "ember", 0.9)
        paper(frame, 64, 90, 54, 112, 0.0, shine=t * 1.4 - 0.2, blaze=0.12 * pulse)
        sign = brushed(letters(frame, "束", 64, 90, 58), frame, 9, 2)
        frame.light(blurred(sign, 5) * (0.5 + 0.9 * pulse), "ember", 0.95)
        frame.light(sign * (0.35 + 0.65 * pulse), "ivory")
        frames.append(frame)
    return frames
