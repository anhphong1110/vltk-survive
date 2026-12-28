import numpy as np

from studio import TURN, blurred, colored, curve, polygon, smooth, spot, strokes
from canvas import star
from thunder import glowing, jagged


def blade(frame, t):
    dx, dy = frame.x - 128, frame.y - 64
    edge = 9.5 - 0.024 * (dx + 44) - np.maximum(dx - 49, 0) * 0.192
    bounds = (dx >= -44) * (dx <= 84) * (np.abs(dy) <= edge)
    glint = np.exp(-(((dx + 60 - 165 * t + 82.5) % 165 - 82.5) / 16)**2)
    facet = 0.61 + 0.19 * (dy > 0) + 0.23 * np.abs(dy) / np.maximum(edge, 1)
    frame.over(colored("ivory", facet + 0.4 * glint), bounds.astype(float))
    frame.over(colored("gold", 0.35 + 0.53 * glint), bounds * smooth(2.3, 1.3, abs(dy)))
    rails = [([(84, 64), (212, 64)], 1, 0.98)]
    for s in (-1, 1):
        rails.append(([(85, 64 + s * 9), (177, 64 + s * 7), (212, 64)], 1.8, 1))
        for j in range(3):
            x = 106 + j * 11
            rails.append(([(x, 64), (x + 4, 64 + s * 3), (x + 8, 64)], 1.3, 0.85))
    glowing(frame, rails, halo=5, strength=0.9)


def hilt(frame, phase):
    knots = []
    for s in (-1, 1):
        sway = 8 * np.sin(phase + s)
        silk = curve((50, 64), (34, 64 + 14 * s), (30, 64 + sway), (7, 64 + 18 * s + sway))
        knots.append((silk, 1.7, 0.91))
        wing = [(75, 0), (81, 15), (76, 28), (86, 24), (96, 11), (107, 8), (103, 5), (95, 4)]
        outline = [(x, 64 + y * s) for x, y in wing]
        frame.over(colored("gold", 0.19 + 0.6 * abs(frame.y - 64) / 28), polygon(frame, outline))
        knots.extend([(outline, 2.3, 0.97), ([(83, 64 + 16*s), (94, 64 + 6*s)], 1.6, 0.84)])
    handle = [(46, 64), (78, 64)]
    frame.over((0.44, 0.26, 0.056), strokes(frame, [(handle, 9, 1)]))
    for s in (-1, 1):
        knots.append(([(47, 64 + 4*s), (79, 64 + 4*s)], 1.8, 0.82))
    for x in range(50, 78, 6):
        knots.append(([(x, 60), (x + 4, 68)], 1.4, 0.86))
    for x, r in [(46, 6), (84, 11)]:
        diamond = [(x-r, 64), (x, 64-r), (x+r, 64), (x, 64+r), (x-r, 64)]
        frame.over((0.8, 0.46, 0.05), polygon(frame, diamond))
        knots.append((diamond, 2.5, 1))
    glowing(frame, knots, "gold", halo=6)
    frame.light(1.45 * spot(frame, 84, 64, 5), "ivory")


def crackle(frame, t):
    rng = np.random.default_rng(814)
    paths = []
    for s in (-1, 1):
        for j in range(4):
            u = (t + j / 4 + s * 0.13) % 1
            x = 22 + 165 * u
            length = rng.uniform(40, 65)
            root = (x - length * 0.42, 64 + s * 8)
            elbow = (x, 64 + s * (19 + 22 * np.sin(u * TURN + s * 0.5 + j * 1.1)**2))
            tip = (x + length * 0.58, 64 + s * 5)
            power = np.sin(np.pi * u)**0.65
            knee = jagged(rng, root, elbow, 8, 3)
            paths.append((knee + jagged(rng, elbow, tip, 8, 3), rng.uniform(1.4, 2.9), power))
            twig = (x + rng.uniform(-22, 22), elbow[1] + s * rng.uniform(6, 15))
            paths.append((jagged(rng, knee[5], twig, 5, 3), 1.2, 0.85 * power))
    glowing(frame, paths, halo=7)


def sword(frame, t):
    phase = t * TURN
    wake = spot(frame, 122, 64, 74, 0.29)
    frame.light(0.47 * wake, "gold")
    stream = []
    for s in (-1, 1):
        for j in range(3):
            wave = s * (18 + 10 * j + 7 * np.sin(phase + j))
            path = curve((10, 64 + wave), (73, 64 + wave * 0.85), (149, 64 - wave * 0.36), (212, 64))
            stream.append((path, 1.6 - j * 0.4, 1 - j * 0.2))
    frame.light(blurred(strokes(frame, stream), 0.6) * wake * 1.2, "ivory")
    crackle(frame, t)
    blade(frame, t)
    hilt(frame, phase)
    frame.light((0.85 + 0.28 * np.cos(phase * 2)) * star(frame, 209, 64, 34, 1.5, 0.16), "ivory")
    frame.light((0.75 - 0.2 * np.cos(phase * 2)) * star(frame, 84, 64, 30, 1.5, -0.23), "ivory")
    frame.fade_by(smooth(4, 19, frame.x))
