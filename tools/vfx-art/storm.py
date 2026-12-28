import numpy as np

from studio import DEPTH, TURN, blurred, colored, polygon, smooth, spot, strokes
from canvas import ellipse_ring, star
from thunder import glowing, jagged


def arc(x, y, radius, start, end):
    return [(x + radius * np.cos(a), y + radius * DEPTH * np.sin(a)) for a in np.linspace(start, end, 28)]


def quake(frame, t):
    rng = np.random.default_rng(812)
    paths, rim, stones = [], [], []
    x, y = 12, 52
    for i, angle in enumerate((-0.173, 0, 0.173)):
        along = np.array([np.cos(angle), DEPTH * np.sin(angle)])
        trunk = jagged(rng, (x, y), (x, y) + along * 208, 12, 5)
        paths.append((trunk, 3.2 if i == 1 else 1.9, 1))
        for j in range(7, 30, 5):
            q = trunk[j]
            side = rng.choice([-1, 1])
            branch = q + [18, side * rng.uniform(6, 17)]
            paths.append((jagged(rng, q, branch, 4, 3), 1.1, 0.84))
            lift = np.sin(np.pi * t) * rng.uniform(8, 23)
            u, v = q + [9, side * 5 - lift]
            k = rng.uniform(2, 5) * (1 - 0.5*t)
            stones.append([(u - k, v), (u + 1, v - 1.2*k), (u + k, v), (u + 2, v + k)])
    for a in (-0.26, 0.26):
        rim.append(([(x, y), (x + 208 * np.cos(a), y + 208 * DEPTH * np.sin(a))], 1.1, 0.74))
    for radius in (208, 196, 158 + 46 * t):
        rim.append((arc(x, y, radius, -0.26, 0.26), 2 if radius == 208 else 1, 0.96))
    r = np.hypot(frame.x - x, (frame.y - y) / DEPTH)
    area = smooth(213, 203, r) * smooth(-1, 4, (frame.x - x) * DEPTH * np.tan(0.26) - abs(frame.y - y))
    frame.over((0.16, 0.10, 0.04), area * 0.28)
    core = strokes(frame, paths)
    frame.over((0.07, 0.05, 0.03), 2.8 * blurred(core, 3))
    front = 80 + 138 * smooth(-0.05, 0.45, t)
    energy = smooth(front + 10, front - 16, r) * (1 - 0.76 * smooth(0.48, 0.9, t))
    frame.light(blurred(core, 5) * 2.5 * energy, "gold")
    frame.light(blurred(core, 0.56) * 1.55 * energy)
    frame.fade_by(area)
    glowing(frame, rim, "gold", 5)
    for stone in stones:
        frame.over((0.32, 0.21, 0.1), polygon(frame, stone) * np.sin(np.pi*t))
    glowing(frame, [(rock[:3], 1.25, 1) for rock in stones], "gold", 3, np.sin(np.pi*t))
    frame.fade(1 - smooth(0.56, 1, t))


def staff(frame, t):
    rng = np.random.default_rng(461 + round(9 * t))
    x, y = 96, 176
    head = 35 + 15 * smooth(0, 0.19, t) - 10*t
    frame.light(0.46 * spot(frame, x, head + 56, 21, 3.1), "gold")
    cracks = []
    for i in range(6):
        a = i * TURN / 6 + t * 0.55
        bend = (x + 52 * np.cos(a), y - 57 + 24 * np.sin(a))
        tip = (x + 77 * np.cos(a + 0.2), y + 48 * np.sin(a + 0.2))
        cracks.append((jagged(rng, (x, y), tip, 9, 4), 2.5, 1))
        if i % 3 == 1:
            cracks.append((jagged(rng, (x, head), bend, 23), 2.4, 1))
            cracks.append((jagged(rng, bend, tip, 10, 4), 1.6, 0.88))
    glowing(frame, cracks, halo=7)
    finial = []
    for s in (-1, 1):
        wing = [(0, -27), (9, -6), (29, -19), (26, 5), (13, 22), (4, 24), (0, 42)]
        points = [(x + s * u, head + v) for u, v in wing]
        frame.over(colored("gold", 0.32 + 0.4 * np.sin((frame.y-head)/8)), polygon(frame, points))
        finial.extend([(points, 3, 1), ([(x, head + 15), (x + 22*s, head - 6), (x, head + 29)], 2, 0.93)])
        finial.append(([(x + s*4, head + 24), (x + s*3, y-18), (x, y)], 2.2, 1))
    for drop in [30, 38, 77, 84, 91, 112]:
        finial.append(([(x-7, head+drop), (x+7, head+drop)], 2.5, 0.9))
    glowing(frame, finial, "gold", 7)
    glowing(frame, [([(x, head + 17), (x, y)], 3, 0.95)], halo=6)
    for drop, r in [(0, 74), (18 + 88*t, 35 - 16*t)]:
        band = ellipse_ring(frame, x, y-drop, r, r * (DEPTH if drop == 0 else 0.33), 1.8)
        frame.light(blurred(band, 4)*1.6, "gold")
        frame.light(band, "ivory")
    for point, size in [(head, 32), (y, 74)]:
        frame.light(spot(frame, x, point, 12, 0.82) + star(frame, x, point, size, 2.7), "ivory")
    frame.fade(1 - smooth(0.46, 1, t))


def net(frame, t):
    phase = (t % 1) * TURN
    x, y, radius = 128, 96, 116
    paths, knots = [], []
    for i in range(8):
        angle = i * TURN / 8 + 0.125 * np.sin(phase)
        p = arc(x, y, 103, angle, angle)[0]
        q = arc(x, y, 103, angle + TURN * 3/8, angle + TURN * 3/8)[0]
        rng = np.random.default_rng(i)
        a, b = jagged(rng, p, q, 10), jagged(rng, p, q, 11)
        k = 0.5 + 0.5 * np.sin(2*phase + i)
        paths.append((np.array(a)*k + np.array(b)*(1-k), 1.6, 0.76 + 0.22*k))
        knots.append((arc(x, y, radius, angle - 0.398, angle + 0.398), 2.1, 0.96))
        knots.append((arc(x, y, 105, angle + 0.12, angle + 0.66), 1.2, 0.77))
        px, py = p
        knots.append(([(px - 9, py), (px, py - 7), (px + 9, py), (px, py + 7), (px - 9, py)], 2.3, 1))
        frame.light(spot(frame, *p, 9, 0.92) * (0.92 + 0.45 * k), "ivory")
    glowing(frame, paths, "ivory", 5, 0.57)
    glowing(frame, knots, "gold", 7)


def armor(frame, t):
    x, y = 96, 85
    for j in range(8):
        a = TURN * (j/8 + (t % 1)/4)
        px, py = x + 68 * np.cos(a), y + 42 * np.sin(a)
        paths = []
        for size in (1, 0.72):
            points = [(px + u*size, py + v*size) for u, v in
                      [(0,-23), (17,-16), (15,5), (0,24), (-15,5), (-17,-16), (0,-23)]]
            if size == 1:
                frame.over(colored("gold", 0.66 - abs(frame.x-px)/26), polygon(frame, points)*0.68)
            paths.append((points, size*2.15, 1))
        paths.append(([(px+4, py-14), (px-7, py+1), (px+5, py-1), (px-5, py+14)], 2.8, 1))
        glowing(frame, paths, "gold", 5, 0.81 + 0.18*np.sin(a))
    for offset in (-10, 10):
        ripple = ellipse_ring(frame, x, y + offset, 77, 47, 1.15)
        frame.light(ripple * (0.72 + 0.2*np.sin(t*TURN)), "ivory")


def nova(frame, t):
    rng = np.random.default_rng(75 + round(10*t))
    paths, rim = [], []
    radius = 110
    for i in range(12):
        a = TURN*i/12
        r = radius*(0.24 + 0.75*(1-(1-t)**3))
        p = arc(120, 88, r, a, a+0.55)
        paths.append((jagged(rng, p[0], p[-1], 5, 4), 2.2, 1))
        rim.append((arc(120, 88, radius, a, a + 0.53), 1.65, 1))
        q = arc(120, 88, 99, a+0.04, a+0.48)
        rim.append((q, 2.5, 0.92))
        rim.append(([(q[0]+np.array(q[-1]))/2, p[14]], 1.35, 0.85))
    glowing(frame, rim, "gold", 6)
    glowing(frame, paths, halo=7)
    frame.fade(1-smooth(0.28, 1, t))
