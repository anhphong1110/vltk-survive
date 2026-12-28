import numpy as np

from studio import CINDERS, DEPTH, TURN, burn, flare, motes, sample, smooth, spot, turbulence
from canvas import star


def slash(frame, t):
    x, y = frame.x - 160, frame.y - 128
    stretch = 0.85
    a = np.arctan2(y / stretch, x)
    r = np.hypot(x, y / stretch)
    start = -2.66 + 4.12 * t**1.85
    end = 0.32 + 2.37 * smooth(-0.06, 0.49, t)
    u = np.clip((a - start) / (end - start), 0, 1)
    arc = np.sin(np.pi * u)**0.72
    width = arc * (14 + u * 19) * (1 - 0.58 * t)
    rim = 116 - 15 * (1 - u)**2 - 4 * t
    d = rim - r
    noise = turbulence(a * 0.43 - t, d / 62, 0.5 * t)
    swirl = sample(CINDERS, a * 0.31 - t * 1.6, r / 104 + noise * 0.3)
    hot = np.exp(-((d - width * 0.3) / (width * 0.44 + 0.1))**2)
    wake = d / (width + 0.8) + 1.6 * (noise - 0.5) + 0.7 * (swirl - 0.5)
    fire = (1.19 - 0.73 * wake) * smooth(-0.45, 0.23, wake)
    heat = (hot * 0.75 + np.maximum(fire, 0) * 0.8) * smooth(0, 0.55, arc)
    burn(frame, heat * smooth(-4, 3, d) * smooth(26, 62, r), glow=8)
    cutting = np.exp(-((d - 1.6) / (3.1 * arc + 0.1))**2)
    echo = np.exp(-((d + 8 * arc) / (1.5 * arc + 0.1))**2)
    inner = np.exp(-((d - 1.53 * width) / (1.7 * arc + 0.1))**2)
    frame.light((cutting * 1.3 + echo * 0.86 + inner * noise) * smooth(0.04, 0.37, arc), "ember")
    rng = np.random.default_rng(335)
    paths = []
    for _ in range(65):
        angle = rng.uniform(-2.65, 2.55)
        lag = rng.uniform(0.02, 0.23)
        age = t - lag - max(0, angle) * 0.11
        radius = rng.uniform(59, 112) + 25 * age
        size = rng.uniform(0.9, 2.8)
        if age < 0:
            continue
        path = [(radius * np.cos(angle + v) + 160, radius * np.sin(angle + v) * stretch + 128)
                for v in np.linspace(age, age + 0.027 * size, 5)]
        paths.append((path, 0.65 * size, 1 - age * 0.42))
    motes(frame, paths)
    glint = start + 0.81 * (end - start)
    tip = (160 + 106 * np.cos(glint), 128 + stretch * 106 * np.sin(glint))
    flare(frame, *tip, 21, 1 - t)
    frame.light(star(frame, *tip, 47, 1.6, glint), "ivory", 1 - t)
    frame.fade(1 - smooth(0.64, 1, t))


def blast(frame, t):
    x, y = frame.x - 128, (frame.y - 92)/DEPTH
    r, a = np.hypot(x, y), np.arctan2(y, x)
    radius = 34 + 74*(1 - (1-min(1, t*1.48))**2)
    wind = turbulence(x/86, y/86, 0.46*t)
    curl = a + r/92 - t*0.68 + 0.22*wind
    blades = np.sin(curl*13 + np.sin(4*a)) + 0.5*np.cos(7*a + t*3)
    distance = r-radius
    heat = np.exp(-((distance + 5 + 5*blades + 22*(wind-0.5))/(11 - 5*t))**2)
    burn(frame, heat*(0.76 + 0.52*wind), glow=5)
    lip = np.exp(-((distance - 1.3)/1.86)**2)
    strand = np.exp(-((distance + 14 + 4*np.cos(curl*6))/1.6)**2)
    frame.light(lip + strand*(0.42+wind), "ember")
    rng = np.random.default_rng(201)
    paths = []
    for _ in range(71):
        angle = rng.uniform(0, TURN)
        reach = radius * rng.uniform(0.64, 1.11)
        d = np.array([np.cos(angle), np.sin(angle)*DEPTH])
        paths.append(([(128,92) + d*k for k in (reach-6, reach)], rng.uniform(1, 2.4), 0.89))
    motes(frame, paths)
    frame.fade_by(smooth(0.54, 0.78, r/radius)*smooth(125, 113, r))
    frame.fade(1-smooth(0.52, 1, t))


def reaper(frame, t):
    x, y = frame.x-16, (frame.y-121)/DEPTH
    r, a = np.hypot(x, y), np.arctan2(y, x)
    edge = 158-r
    lead = -0.45 + 2.04*smooth(-0.18, 0.55, t)
    u = np.clip((lead-a)/2.92, 0, 1)
    span = np.sin(np.pi*u)**0.66
    noise = turbulence(a*0.6-t, r/68, t)
    width = 14 + 32*span
    wake = edge/width + 0.8*(noise-0.5) + 0.12*np.sin(16*a-t*9)
    burn(frame, np.maximum(1.18-wake, 0)*span*smooth(-6, 5, edge), glow=6)
    core = np.exp(-((edge-3)/(1+6*span))**2)
    strand = np.exp(-((edge-14-16*span)/1.95)**2)
    frame.light((1.4*core + strand)*smooth(0,0.36,span), "ember")
    frame.light(np.exp(-((edge+4)/1.2)**2)*0.84, "ember")
    frame.fade_by(smooth(0, 6, x)*smooth(177, 168, r))
    frame.fade(1 - smooth(0.59, 1, t))


def burst(frame, t):
    x, y = frame.x - 96, frame.y - 96 + 10 * t
    a, r = np.arctan2(y, x), np.hypot(x, y)
    radius = 17 + 47 * smooth(-0.11, 0.61, t)
    noise = turbulence(x / 67, y / 72, t * 0.56)
    twirl = a + 0.013 * r - t * 0.83 + 0.19 * noise
    tongues = np.cos(twirl * 9 + 0.7 * np.sin(a * 5))
    lip = radius + (4 + 7 * t) * tongues + 24 * (noise - 0.5)
    thick = 14 * (1 - 0.59 * t)
    power = 1.17 - 0.56 * t
    corona = power * np.exp(-((r - lip) / thick)**2)
    ribs = np.exp(-((r - radius) / 28)**2) * (0.58 + 0.42 * tongues)
    burn(frame, corona + (0.23 + 0.5 * (noise - 0.5)) * ribs)
    ring = np.exp(-((r - 1.03 * radius) / 1.68)**2)
    frame.light(ring * (0.8 + noise * 0.36), "ember", 1 - t)
    flash = 1 - smooth(0.1, 0.55, t)
    frame.light(1.72 * spot(frame, 96, 96, 31 + 28 * t), "fire", flash)
    paths = []
    rng = np.random.default_rng(343)
    for _ in range(54):
        angle, speed = rng.uniform(0, TURN), rng.uniform(0.44, 1.08)
        reach = speed * (30 + 54 * (1 - (1 - t)**2))
        size = rng.uniform(0.7, 2.3)
        path = [(96 + np.cos(angle) * d, 96 + np.sin(angle) * d - 15 * speed * t)
                for d in (reach, reach - 6 * size * (1 - t))]
        paths.append((path, size, rng.uniform(0.62, 1)))
    motes(frame, paths)
    frame.light(1.5 * star(frame, 96, 96, 90, 3.4, -0.22), "ivory", flash)
    frame.light(1.24 * spot(frame, 96, 96, 21 + 15 * t), "ivory", flash)
    frame.fade_by(smooth(91, 70, r))
    frame.fade(1 - smooth(0.38, 1, t))
