import numpy as np

from canvas import TURN, Frame, blurred, periodic_noise, sample, smooth, spot, star, strokes
from thunder import glowing, jagged, sparks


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
