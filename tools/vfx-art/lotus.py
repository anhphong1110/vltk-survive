import numpy as np

from studio import DEPTH, TURN, burn, colored, flare, rising, smooth, spot, turbulence
from canvas import ellipse_ring, star


def petal(frame, start, end, breadth, bend, warmth, grain):
    dx, dy = end[0] - start[0], end[1] - start[1]
    length = np.hypot(dx, dy)
    x, y = frame.x - start[0], frame.y - start[1]
    u = np.clip((x * dx + y * dy) / length**2, 0, 1)
    opening = np.sin(np.pi * u)
    v = (x * dy - y * dx) / length - bend * opening
    width = breadth * opening**0.86 * (1.24 - 0.6 * u)
    ridge = abs(v) / np.maximum(width, 0.25)
    lip = width - abs(v) + 1.4 * (grain - 0.5) * opening
    vein = np.exp(-((v - bend * 0.44 * opening) / 1.2)**2)
    rim = np.exp(-((lip - 1.6) / 1.6)**2)
    wash = warmth + 0.36 * (1 - u) - 0.21 * ridge + 0.22 * (grain - 0.5)
    color = wash + 0.62 * rim + vein * 0.32 * opening + 0.15 * (v > 0) * opening
    alpha = smooth(-0.7, 0.65, lip) * smooth(0, 0.04, opening)
    frame.over(colored("fire", color), alpha)


def lotus(frame, t):
    phase = TURN * t
    x, y = frame.x - 96, frame.y - 120
    flutter = np.sin(phase)
    grain = turbulence(x / 80, y / 86, t)
    glow = spot(frame, 96, 105, 54, 0.82)
    frame.light(0.58 * glow, "fire")
    halo = ellipse_ring(frame, 96, 120, 63 + 2 * flutter, (63 + 2 * flutter) * DEPTH, 1.4)
    frame.light(halo * (0.36 + grain * 0.5), "ember", 0.7)
    up = np.clip(-y / 107, 0, 1.5)
    flame_x = x + 28 * up * (grain - 0.5) + 6 * np.sin(phase + 9 * up)
    whorl = np.exp(-(flame_x / (55 - 24 * up))**2)
    plume = (1.28 - up) * whorl + 0.86 * (grain - 0.68)
    plume *= smooth(78, 37, abs(x)) * smooth(-0.05, 0.1, -y / 107)
    burn(frame, plume * smooth(1.02, 0.69, up), 0.86)
    bob = 3 * np.cos(phase)
    root = (96, 121 + bob)
    for side in (-1, 1):
        petal(frame, root, (96 + side * (35 + 5 * flutter), 49 + bob), 14, side * 5, 0.34, grain)
        petal(frame, root, (96 + side * (58 - 3 * flutter), 75 - bob), 16, side * 8, 0.33, grain)
    petal(frame, root, (96 + 4 * flutter, 32 - bob), 17, -5 * flutter, 0.53, grain)
    for side in (-1, 1):
        petal(frame, root, (96 + side * (24 - 3 * flutter), 68 + bob), 12, side * 4, 0.54, grain)
        petal(frame, root, (96 + side * (66 + flutter), 103 + bob), 14, side * 6, 0.35, grain)
    flame = spot(frame, 96, 103 + bob, 18, 1.34)
    frame.light((1.58 + 0.16 * flutter) * flame, "fire")
    for side in (-1, 1):
        petal(frame, root, (96 + side * 52, 136 - bob), 13, -side * 7, 0.33, grain)
        petal(frame, root, (96 + side * (38 - 4 * flutter), 96 + bob), 9, side * 8, 0.44, grain)
    petal(frame, (96, 150 + bob), (96, 111 + bob), 12, 0, 0.39, grain)
    flare(frame, 96, 110 + bob, 22, 1)
    frame.light(star(frame, 96, 108 + bob, 32 + 8 * flutter, 1.9, 0.1), "ivory")
    rising(frame, t, 141, 38, 96, 116, 69, 61)


def ring(frame, t):
    x, y = frame.x - 112, frame.y - 96
    a, r = np.arctan2(y / DEPTH, x), np.hypot(x, y / DEPTH)
    u = a / TURN
    grain = turbulence(x / 51, y / 54, t)
    roll = 0.5 + 0.5 * np.cos(a * 5 - t * TURN + 1.6 * np.sin(a * 3))
    height = 6 + 14 * roll + 20 * grain
    up = np.clip((90 - r) / height, 0, 1)
    heat = 0.55 + 0.3 * roll + 0.75 * (grain - 0.5)
    wash = heat * (1 - up)**1.8 * smooth(96, 89, r)
    burn(frame, wash, 0.78, 5)
    boundary = np.exp(-((r - 90) / 1.28)**2)
    flame = np.exp(-((r - 85 + (grain - 0.4) * 8) / 1.9)**2)
    pulse = np.cos(TURN * (u * 6 + t) + 3 * np.cos(3 * a))
    ribbon = np.exp(-((r - 79 + 4 * pulse) / 1.05)**2)
    frame.light(boundary * (0.93 + 0.13 * pulse) + flame * heat + ribbon * (0.48 + 0.48 * pulse), "ember")
    rising(frame, t, 290, 53, 112, 94, 88, 25)
