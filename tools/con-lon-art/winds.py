import numpy as np

from canvas import TURN, Frame, blurred, ellipse_ring, periodic_noise, puffs, sample, smooth, spot, star, strokes
from thunder import forked, glowing, jagged, sparks


def spun(frame, axis, top, bottom, profile, tilt, shear, turn, noise, folds):
    height = np.clip((frame.y - top) / (bottom - top), 0, 1)
    walls = []
    for facing in (-1, 1):
        level = height
        for _ in range(4):
            wide = profile(level)
            across = np.clip((frame.x - axis) / wide, -1, 1)
            depth = np.sqrt(1 - across**2)
            level = np.clip((frame.y - facing * tilt * wide * depth - top) / (bottom - top), 0, 1)
        wide = profile(level)
        across = (frame.x - axis) / wide
        inside = smooth(1.02, 0.95, np.abs(across))
        bearing = np.arcsin(np.clip(across, -1, 1)) if facing > 0 else np.pi - np.arcsin(np.clip(across, -1, 1))
        thread = sample(noise, (bearing / TURN + shear * level) * folds + turn, level * 1.3)
        rim = 1 + 0.9 * smooth(0.6, 1, np.abs(across))
        raw = (frame.y - facing * tilt * wide * np.sqrt(np.clip(1 - across**2, 0, 1)) - top) / (bottom - top)
        walls.append((inside * smooth(-0.03, 0.03, raw) * smooth(1.03, 0.97, raw), thread, rim, level))
    return walls


def dust_vortex(count=14):
    streaks = periodic_noise(51, roughness=1.25, stretch=0.22)
    torn = periodic_noise(52, roughness=1.5)
    profile = lambda level: 80 - 34 * level**1.4
    frames = []
    for index in range(count):
        t = index / (count - 1)
        rng = np.random.default_rng(610 + index)
        frame = Frame(256, 256)
        life = smooth(-0.08, 0.14, t) * (1 - smooth(0.68, 1, t))
        blaze = np.exp(-(((t - 0.45) / 0.17) ** 2))
        layout = np.random.default_rng(53)
        clumps = []
        for number in range(16):
            lift = np.mod(number / 16 + t * 0.5, 1)
            angle = number * 2.4 + t * 9
            clumps.append((128 + np.cos(angle) * (38 + 34 * lift), 208 - 118 * lift + np.sin(angle) * 17, layout.uniform(20, 32)))
        clumps.sort(key=lambda clump: clump[1])
        puffs(frame, clumps, "dust", t, 0.78 * life)
        for wall, (mask, thread, rim, level) in enumerate(spun(frame, 128, 70, 214, profile, 0.32, 0.4, t * 2.0, streaks, 2)):
            weight = (0.35, 1.0)[wall]
            tufts = smooth(0.3, 0.75, sample(torn, frame.x / 130 - t * 0.5, frame.y / 130 + t * 0.2) + 0.9 * level)
            body = mask * tufts * smooth(0.35, 0.85, thread)
            frame.light(np.clip(body * (0.55 + 0.5 * thread), 0, 1) * weight, "dust", 0.62 * life)
            frame.light(mask * smooth(0.86, 0.99, thread) * tufts * weight * (0.55 + 0.5 * blaze), "ivory", 0.8 * life)
        frame.light(1.05 * blaze * spot(frame, 128, 172, 46, 0.95), "ivory", 0.9)
        for ember in range(5):
            x, y = 128 + 34 * np.sin(ember * 2.1 + t * 7), 190 - np.mod(ember * 23 + t * 80, 96)
            frame.light(0.8 * spot(frame, x, y, 2.6, 2.4), "ember", 0.9 * life)
        for offset in (0, 0.34, 0.67):
            phase = np.mod(t * 1.25 + offset, 1)
            wide = 24 + 62 * np.sin(phase * np.pi * 0.62)
            ring = ellipse_ring(frame, 128, 210 - 120 * phase, wide, wide * 0.4, 2.0)
            strength = np.sin(phase * np.pi) ** 0.6 * life
            frame.light(blurred(ring, 5) * 1.7 * strength, "ivory", 0.8)
            frame.light(ring * strength, "ivory")
        if index % 3 != 2:
            paths = []
            for _ in range(2):
                side = rng.choice([-1, 1])
                paths += forked(rng, (128 + side * 30, 104 + rng.uniform(-14, 14)), (128 + side * rng.uniform(56, 92), 196), 9, 1, 26, 2.2)
            glowing(frame, paths, halo=5, strength=life)
        frames.append(frame)
    return frames


def storm_funnel(count=12):
    streaks = periodic_noise(66, roughness=1.15, stretch=0.16)
    grain = periodic_noise(67, roughness=0.9)
    profile = lambda level: 20 + 76 * np.clip(1 - level * 1.12, 0, 1) ** 1.7 + 6 * level
    frames = []
    for index in range(count):
        t = index / count
        rng = np.random.default_rng(660 + index)
        frame = Frame(256, 320)
        dx, dy = (frame.x - 128) / 118, (frame.y - 84) / 52
        radius, angle = np.hypot(dx, dy), np.arctan2(dy, dx) / TURN
        swirl = sample(streaks, (angle + radius * 0.45) * 2 - t, radius * 0.9)
        crown = smooth(0.32, 0.86, swirl) * smooth(1.05, 0.62, radius) * smooth(0.12, 0.34, radius)
        frame.light(0.42 * spot(frame, 128, 250, 74, 0.75), "mist", 0.5)
        frame.light(0.92 * crown, "straw", 0.9)
        frame.light(crown * smooth(0.82, 0.99, swirl) * 1.3, "ivory")
        for mask, thread, rim, level in spun(frame, 128, 88, 262, profile, 0.34, 0.6, -t, streaks, 1):
            body = mask * (0.35 + 0.65 * smooth(0.2, 0.8, thread)) * rim * smooth(1.05, 0.7, level * 0.9)
            frame.light(0.62 * body, "straw", 0.62)
            frame.light(mask * smooth(0.86, 0.99, thread) * 1.1, "ivory", 0.9)
        for size, y in ((62, 96), (44, 132), (25, 204)):
            ring = ellipse_ring(frame, 128, y, size, size * 0.4, 1.6) * (0.5 + 0.5 * np.cos(np.arctan2(frame.y - y, frame.x - 128) + t * TURN + size))
            frame.light(ring + 0.6 * blurred(ring, 3), "ivory")
        dome = spot(frame, 128, 262, 46, 0.72)
        crumbs = smooth(0.5, 0.75, sample(grain, frame.x / 90, frame.y / 90 - t))
        frame.light(0.85 * dome * (0.35 + crumbs), "straw", 0.9)
        frame.light(0.9 * spot(frame, 128, 226, 18), "ivory")
        paths = []
        for side in (-1, 1):
            if (index + side) % 4 == 0:
                continue
            start = (128 + side * 26, 196 + rng.uniform(-10, 10))
            paths += forked(rng, start, (128 + side * rng.uniform(70, 108), 214 + rng.uniform(-28, 44)), 13, 1, 30, 1.9)
        glowing(frame, paths, halo=5)
        sparks(frame, rng, 128, 226, 16, 74, squash=0.8)
        frames.append(frame)
    return frames


def star_orb(count=12):
    frames = []
    for index in range(count):
        t = index / (count - 1)
        rng = np.random.default_rng(440 + index)
        frame = Frame(192, 192)
        size = 22 + 58 * smooth(0, 0.7, t)
        life = 1 - smooth(0.72, 1, t)
        frame.light(0.4 * smooth(1.06, 0.6, np.hypot(frame.x - 96, frame.y - 96) / size) * life, "straw", 0.75)
        loops = []
        for loop in range(8):
            turn, flat = loop * 0.8 + t * 2.6, 0.34 + 0.5 * abs(np.sin(loop * 1.7 + t * 2))
            points = []
            for a in np.linspace(0, TURN, 48):
                px, py = np.cos(a) * size * 0.95, np.sin(a) * size * flat
                points.append((96 + px * np.cos(turn) - py * np.sin(turn), 96 + px * np.sin(turn) + py * np.cos(turn)))
            loops.append((points, 1.7, 0.85))
        threads = strokes(frame, loops)
        frame.light(blurred(threads, 3) * 1.3 * life, "gold", 0.85)
        frame.light(threads * 0.9 * life, "gold")
        frame.light(1.35 * (1 - smooth(0.1, 0.55, t)) * (spot(frame, 96, 96, 20) + star(frame, 96, 96, 88, 2.6, 0.4)), "ivory")
        for twinkle in range(4):
            angle = twinkle * 1.7 + t * 3
            frame.light(life * star(frame, 96 + np.cos(angle) * size * 0.8, 96 + np.sin(angle) * size * 0.8, 17, 1.2), "ivory")
        lashes = [(jagged(rng, (96 + np.cos(a) * size, 96 + np.sin(a) * size), (96 + np.cos(a + 0.7) * size * 1.12, 96 + np.sin(a + 0.7) * size * 1.12), 6, 4), 1.5, 0.95) for a in rng.uniform(0, TURN, 3)]
        glowing(frame, lashes, halo=4)
        sparks(frame, rng, 96, 96, 14, size * 1.1, "gold")
        frame.fade(1 - 0.75 * smooth(0.8, 1, t))
        frames.append(frame)
    return frames


def gale(count=10):
    streaks = periodic_noise(71, roughness=1.35, stretch=0.16)
    torn = periodic_noise(72, roughness=1.6)
    profile = lambda level: 9 + 46 * np.clip(1 - level, 0, 1) ** 1.5 + 5 * np.sin(level * 9)
    frames = []
    for index in range(count):
        t = index / count
        rng = np.random.default_rng(320 + index)
        frame = Frame(160, 192)
        skirt = [(80 + np.cos(a + t * TURN) * 26, 162 + np.sin(a + t * TURN) * 9, 14) for a in np.arange(6) / 6 * TURN]
        puffs(frame, sorted(skirt, key=lambda clump: clump[1]), "dust", 0, 0.62)
        for wall, (mask, thread, rim, level) in enumerate(spun(frame, 80, 22, 164, profile, 0.3, 0.7, t, streaks, 1)):
            weight = (0.5, 1.0)[wall]
            ragged = smooth(0.0, 0.42, level + 0.5 * (sample(torn, frame.x / 110, frame.y / 110 - t) - 0.35))
            frame.light(mask * ragged * (0.3 + 0.6 * thread) * weight, "dust", 0.85)
            frame.light(mask * ragged * smooth(0.8, 0.98, thread) * weight, "mist", 0.9)
        for y, wide in ((58, 40), (92, 25), (124, 15)):
            sweep = 0.5 + 0.5 * np.cos(np.arctan2((frame.y - y) * 3, frame.x - 80) - t * TURN + y)
            ring = ellipse_ring(frame, 80, y, wide, wide * 0.3, 1.5) * sweep
            frame.light(ring + 0.7 * blurred(ring, 3), "ivory")
        sway = 18 * np.sin(t * TURN)
        glowing(frame, [(jagged(rng, (80 + sway, 40), (80, 162), 12, 5), 2.2, 1.0)], halo=6)
        sparks(frame, rng, 80, 160, 10, 34, "gold", 0.5)
        frames.append(frame)
    return frames


def wind_ring(count=12):
    streaks = periodic_noise(81, roughness=1.2, stretch=0.2)
    frames = []
    for index in range(count):
        t = index / (count - 1)
        frame = Frame(384, 288)
        dx, dy = (frame.x - 192) / 184, (frame.y - 144) / 134
        radius, angle = np.hypot(dx, dy), np.arctan2(dy, dx) / TURN
        front = 0.22 + 0.74 * smooth(-0.2, 0.85, t)
        swirl = sample(streaks, (angle - radius * 0.4) * 2 + t * 0.9, radius * 0.8)
        trail = smooth(front - 0.52, front - 0.04, radius) * smooth(front + 0.02, front - 0.02, radius)
        life = 1 - smooth(0.45, 1, t)
        frame.light(trail * smooth(0.3, 0.85, swirl) * 0.85, "dust", 0.72 * life)
        frame.light(trail * smooth(0.8, 0.98, swirl), "ivory", 0.85 * life)
        edge = np.exp(-(((radius - front) / 0.012) ** 2))
        frame.light((edge + 0.8 * blurred(edge, 5)) * (0.65 + 0.35 * np.cos(angle * TURN * 2 - t * 5)), "ivory", life)
        frames.append(frame)
    return frames


def clear_guard(count=12):
    halves = ([], [])
    for index in range(count):
        t = index / count
        frames = (Frame(224, 176), Frame(224, 176))
        for comet in range(3):
            lead = (t / 3 + comet / 3) * TURN
            for step in range(46):
                share = step / 45
                bearing = lead - share * 1.45
                x, y = 112 + np.cos(bearing) * 84, 92 + np.sin(bearing) * 40
                frame = frames[0] if np.sin(bearing) >= 0 else frames[1]
                size = 13 * (1 - share) ** 0.7 + 2
                level = (0.75 * (1 - share) + 0.06) * spot(frame, x, y, size, 0.85)
                frame.trace = np.maximum(getattr(frame, "trace", 0), level)
        for half, frame in zip(halves, frames):
            trace = getattr(frame, "trace", np.zeros(frame.shape))
            frame.light(blurred(trace, 6) * 1.1, "azure", 0.75)
            frame.light(np.clip(trace * 1.35, 0, 1), "azure")
            half.append(frame)
    return halves[0] + halves[1]
