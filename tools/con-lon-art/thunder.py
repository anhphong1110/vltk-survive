import numpy as np

from canvas import TURN, Frame, blurred, ellipse_ring, periodic_noise, puffs, sample, smooth, spot, star, strokes


def jagged(rng, start, end, spread, splits=5):
    path = [np.array(start, float), np.array(end, float)]
    for _ in range(splits):
        out = [path[0]]
        for a, b in zip(path, path[1:]):
            side = np.array([a[1] - b[1], b[0] - a[0]])
            side = side / (np.hypot(*side) or 1)
            out += [(a + b) / 2 + side * rng.uniform(-spread, spread), b]
        path, spread = out, spread * 0.54
    return path


def forked(rng, start, end, spread, forks, reach, width):
    trunk = jagged(rng, start, end, spread)
    paths = [(trunk, width, 1.0)]
    heading = np.arctan2(end[1] - start[1], end[0] - start[0])
    for _ in range(forks):
        root = trunk[rng.integers(3, len(trunk) - 3)]
        angle = heading + rng.choice([-1, 1]) * rng.uniform(0.35, 0.95)
        length = reach * rng.uniform(0.5, 1)
        tip = root + length * np.array([np.cos(angle), np.sin(angle)])
        branch = jagged(rng, root, tip, length * 0.16, 4)
        paths.append((branch, width * 0.55, 0.9))
        twig = branch[len(branch) // 2]
        bend = angle + rng.uniform(-0.8, 0.8)
        paths.append((jagged(rng, twig, twig + length * 0.4 * np.array([np.cos(bend), np.sin(bend)]), 3, 3), width * 0.35, 0.75))
    return paths


def glowing(frame, paths, ramp="ivory", halo=9, strength=1.0):
    core = strokes(frame, paths)
    frame.light(blurred(core, halo) * 1.5, ramp, 0.65 * strength)
    frame.light(blurred(core, halo * 0.32) * 1.35, ramp, 0.9 * strength)
    frame.light(np.clip(blurred(core, 0.7) * 1.7, 0, 1), ramp, strength)


def sparks(frame, rng, x, y, count, reach, ramp="ivory", squash=0.8, size=1.1, value=1.0):
    dots = []
    for _ in range(count):
        angle, far = rng.uniform(0, TURN), reach * rng.uniform(0.25, 1)
        at = np.array([x + np.cos(angle) * far, y + np.sin(angle) * far * squash])
        tail = at + np.array([np.cos(angle), np.sin(angle) * squash]) * rng.uniform(0.5, 4)
        dots.append(([at, tail], size * rng.uniform(0.7, 1.6), value * rng.uniform(0.6, 1)))
    level = strokes(frame, dots)
    frame.light(blurred(level, 2.2) * 1.4, ramp, 0.7)
    frame.light(level, ramp)


def cast_aura(count=10):
    frames = []
    for index in range(count):
        rng = np.random.default_rng(40 + index)
        t = index / (count - 1)
        frame = Frame(256, 256)
        gather = 1 - smooth(0, 0.75, t)
        frame.light(0.34 * spot(frame, 128, 128, 30 + 60 * gather) * (1 - 0.6 * t), "ivory", 0.8)
        paths = []
        for spoke in range(9):
            angle = spoke / 9 * TURN + 0.5 + t * 1.1
            far = 22 + 82 * gather + rng.uniform(-6, 6)
            near = max(4, far - 16 - 26 * t)
            outer = (128 + np.cos(angle) * far, 128 + np.sin(angle) * far)
            inner = (128 + np.cos(angle + 0.25 * gather) * near, 128 + np.sin(angle + 0.25 * gather) * near)
            paths.append((jagged(rng, outer, inner, 5, 4), 2.6, 1.0))
            frame.light(0.75 * spot(frame, *inner, 7), "ivory")
        glowing(frame, paths, halo=8)
        if t > 0.3:
            swell = np.sin(min(1, (t - 0.3) / 0.7) * np.pi) ** 0.7
            radius = 34 - 16 * t
            for side in (-1, 1):
                arc = [(128 + np.cos(a) * radius * 1.5, 128 + side * (np.sin(a) * radius + 9 * gather)) for a in np.linspace(0.25, np.pi - 0.25, 30)]
                level = strokes(frame, [(arc, 7 * swell + 1, 1.0)], 1.6)
                frame.light(blurred(level, 7) * 1.3, "ivory", 0.8)
                frame.light(level * 1.2, "ivory")
        if t > 0.6:
            flash = 1 - abs(t - 0.82) / 0.24
            frame.light(1.2 * max(flash, 0) * star(frame, 128, 128, 74, 2.6), "ivory")
        frame.fade(1 if t < 0.85 else 0.55)
        frames.append(frame)
    return frames


def chain_bolt(count=6):
    frames = []
    for index in range(count):
        rng = np.random.default_rng(90 + index)
        frame = Frame(512, 128)
        glowing(frame, forked(rng, (10, 64), (502, 64), 26, 7, 54, 4.6), halo=11)
        twin = jagged(rng, (10, 64), (502, 64), 34)
        glowing(frame, [(twin, 1.7, 0.85)], halo=5, strength=0.9)
        knots = np.linspace(60, 452, 5) + rng.uniform(-24, 24, 5)
        for knot in knots:
            frame.light(0.8 * spot(frame, knot, 64 + rng.uniform(-9, 9), 13, 0.8), "ivory", 0.8)
        frames.append(frame)
    return frames


def electric_burst(count=8, ramp="ivory", loop=False):
    frames = []
    for index in range(count):
        rng = np.random.default_rng(140 + index)
        t = index / (count - 1)
        grow = 0.75 if loop else 0.45 + 0.55 * smooth(0, 0.45, t)
        frame = Frame(192, 192)
        frame.light(0.42 * spot(frame, 96, 96, 62 * grow, 0.86), ramp, 0.85)
        ring = []
        for arc in range(5):
            start = arc / 5 * TURN + rng.uniform(0, 0.8)
            sweep = np.linspace(start, start + rng.uniform(0.9, 1.7), 9)
            wobble = 1 + rng.uniform(-0.18, 0.18, 9)
            points = [(96 + np.cos(a) * 48 * grow * k, 96 + np.sin(a) * 38 * grow * k) for a, k in zip(sweep, wobble)]
            ring.append((points, 4.2 * (1 - 0.5 * t), 1.0))
        glowing(frame, ring, ramp, 8)
        lashes = []
        for lash in range(7):
            angle = lash / 7 * TURN + rng.uniform(0, 0.7)
            near, far = 30 * grow, (58 + rng.uniform(0, 24)) * grow
            lashes.append((jagged(rng, (96 + np.cos(angle) * near, 96 + np.sin(angle) * near), (96 + np.cos(angle) * far, 96 + np.sin(angle) * far), 7, 4), 1.9, 0.9))
        glowing(frame, lashes, ramp, 5)
        if not loop:
            frame.light(1.25 * (1 - smooth(0, 0.5, t)) * (spot(frame, 96, 96, 30) + star(frame, 96, 96, 84, 2.4, 0.3)), ramp)
            sparks(frame, rng, 96, 96, 22, 34 + 50 * t, ramp)
            frame.fade(1 - smooth(0.6, 1.05, t))
        frames.append(frame)
    return frames


def heaven_pillar(count=8):
    frames = []
    width, height, foot = 160, 480, 440
    for index in range(count):
        rng = np.random.default_rng(700 + index)
        t = index / (count - 1)
        reach = foot if index > 0 else foot * 0.62
        frame = Frame(width, height)
        column = np.exp(-(((frame.x - 80) / 24) ** 2)) * smooth(-40, 90, frame.y) * (1 - smooth(reach - 8, reach + 10, frame.y))
        frame.light(0.62 * column * (1 - 0.5 * t), "ivory", 0.85)
        glowing(frame, forked(rng, (80 + rng.uniform(-6, 6), 8), (80, reach), 15, 3, 110, 5.2 * (1 - 0.45 * t)), halo=10, strength=1 - 0.25 * t)
        glowing(frame, [(jagged(rng, (80, 8), (80, reach), 22), 1.5, 0.85)], halo=4, strength=0.9 - 0.3 * t)
        slide = 20 + (foot - 45) * smooth(0, 0.95, t)
        for ring, (drop, size) in enumerate([(0, 22), (17, 15), (33, 19), (48, 11)]):
            y = slide + drop - 20
            if not 12 < y < foot + 6:
                continue
            halo = ellipse_ring(frame, 80, y, size * 1.25, size * 0.5, 1.7)
            fill = smooth(1.05, 0.2, np.hypot((frame.x - 80) / (size * 1.25), (frame.y - y) / (size * 0.5)))
            frame.light(0.35 * fill, "ivory", 0.6)
            frame.light(blurred(halo, 4) * 1.6, "ivory", 0.8)
            frame.light(halo * (1 - 0.12 * ring), "ivory")
        if index > 0:
            frame.light(1.2 * (1 - 0.6 * t) * (spot(frame, 80, foot, 26, 0.55) + star(frame, 80, foot, 72, 2.4)), "ivory")
            sparks(frame, rng, 80, foot - 4, 20, 30 + 32 * t, squash=0.7)
        frame.fade(1 - 0.7 * smooth(0.7, 1.0, t))
        frames.append(frame)
    return frames


def slanted_bolt(count=6):
    frames = []
    for index in range(count):
        rng = np.random.default_rng(812 + index)
        t = index / (count - 1)
        head = (40 + 56 * min(1, t * 1.7), 60 + 220 * min(1, t * 1.7))
        tail = (head[0] - 34, max(8, head[1] - 150))
        frame = Frame(144, 320)
        glowing(frame, forked(rng, tail, head, 11, 4, 40, 6.4 * (1 - 0.3 * t)), halo=11)
        frame.light(0.9 * spot(frame, *head, 15), "ivory")
        if t > 0.55:
            frame.light(1.2 * star(frame, 96, 280, 46, 2.2), "ivory")
            sparks(frame, rng, 96, 278, 16, 34, squash=0.6)
        frame.fade(1 - 0.6 * smooth(0.8, 1, t))
        frames.append(frame)
    return frames


def thunder_clap(count=14):
    frames = []
    for index in range(count):
        rng = np.random.default_rng(900 + index)
        t = index / (count - 1)
        frame = Frame(256, 256)
        rise = 34 * t
        spread = 30 + 56 * smooth(0, 0.6, t)
        layout = np.random.default_rng(77)
        clumps = []
        for number in range(17):
            angle, far = number * 2.4, (number / 17) ** 0.5 * 0.95
            size = layout.uniform(17, 30) * (0.55 + 0.6 * smooth(0, 0.7, t))
            clumps.append((128 + np.cos(angle) * far * spread, 176 - rise * layout.uniform(0.6, 1.5) + np.sin(angle) * far * spread * 0.55, size))
        clumps.sort(key=lambda clump: clump[1])
        puffs(frame, clumps, "smoke", t, 0.8 * smooth(0.03, 0.2, t) * (1 - smooth(0.45, 0.98, t)))
        for size, delay, tilt in ((1.0, 0.0, -14), (0.72, 0.06, 18), (1.25, 0.12, 5)):
            age = (t - delay) / 0.42
            if 0 < age < 1:
                rx = 12 + 88 * size * age**0.7
                loop = ellipse_ring(frame, 128 + tilt * age, 180, min(rx, 116), min(rx, 116) * 0.4, 2.1)
                frame.light(blurred(loop, 4) * 1.5 * (1 - age), "ivory", 0.9)
                frame.light(loop * (1 - age**2), "ivory")
        flash = 1 - smooth(0.02, 0.36, t)
        frame.light(1.4 * flash * (spot(frame, 128, 178, 20 + 24 * t * 3, 0.8) + star(frame, 128, 178, 96, 3)), "ivory")
        sparks(frame, rng, 128, 172 - rise, round(30 * (1 - t)) + 1, 20 + 84 * t, value=1 - 0.6 * t)
        frames.append(frame)
    return frames


def scorch():
    grain = periodic_noise(31, roughness=1.3)
    frames = []
    for index in range(4):
        rng = np.random.default_rng(300 + index)
        frame = Frame(192, 128)
        dx, dy = (frame.x - 96) / 78, (frame.y - 64) / 48
        ragged = np.hypot(dx, dy) + 0.42 * (sample(grain, frame.x / 190 + index * 0.23, frame.y / 190) - 0.5)
        frame.over(np.array([0.07, 0.055, 0.04]), 0.72 * smooth(0.95, 0.15, ragged))
        cracks = []
        for crack in range(8):
            angle = crack / 8 * TURN + rng.uniform(-0.3, 0.3)
            far = rng.uniform(0.6, 0.95)
            cracks.append((jagged(rng, (96, 64), (96 + np.cos(angle) * 78 * far, 64 + np.sin(angle) * 48 * far), 7, 4), 1.7, 1.0))
        level = strokes(frame, cracks)
        frame.over(np.array([0.03, 0.02, 0.01]), blurred(level, 1.2))
        glow = (1 - index / 3) ** 1.3
        frame.light(blurred(level, 3) * 1.6 * glow, "gold", 0.9)
        frame.light(level * glow, "ivory", 0.95 * glow)
        frames.append(frame)
    return frames
