from functools import lru_cache

import numpy as np
from PIL import Image
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates

from studio import HERE, TURN, blurred, rising, smooth, turbulence


@lru_cache(None)
def painting(box):
    with Image.open(HERE / "sources/spirits.webp") as atlas:
        keyed = np.asarray(atlas.crop(box), dtype=float) / 255
    peak = keyed.max(axis=-1)
    keyed *= smooth(0.035, 0.12, peak)[..., None]
    alpha = np.maximum(peak**0.78, gaussian_filter(peak, 5)*0.86)
    alpha *= smooth(0.035, 0.12, peak)
    return np.dstack((keyed, alpha))


def sample_paint(box, x, y):
    layers = painting(box).transpose(2, 0, 1)
    coords = y-box[1], x-box[0]
    *pigment, alpha = (map_coordinates(layer, coords, order=1) for layer in layers)
    return np.dstack(pigment), alpha


def unmix(rgb, alpha):
    return np.clip(rgb/np.maximum(alpha[..., None], 1e-4), 0, 1)


RAISED = (80, 0, 520, 640)
SPREAD = (550, 0, 1254, 640)
FOLDED = (85, 640, 545, 1254)
POSES = (RAISED, SPREAD, FOLDED)
CENTRES = np.array([(315, 225), (900, 235), (315, 780)])
SCALES = np.array([(0.425, 0.37), (0.43, 0.418), (0.42, 0.382)])
LANDMARKS = np.array([
    [(352, 133), (943, 151), (389, 697)],
    [(374, 136), (966, 155), (413, 706)],
    [(310, 130), (891, 146), (337, 685)],
    [(338, 165), (920, 186), (360, 727)],
    [(339, 229), (925, 243), (349, 780)],
    [(298, 216), (871, 225), (307, 753)],
    [(367, 215), (952, 221), (383, 764)],
    [(276, 180), (808, 191), (268, 729)],
    [(391, 164), (996, 203), (402, 755)],
    [(225, 66), (665, 146), (229, 762)],
    [(413, 54), (1116, 158), (444, 792)],
    [(166, 120), (602, 204), (165, 843)],
    [(448, 136), (1193, 204), (473, 861)],
    [(146, 222), (595, 267), (171, 942)],
    [(462, 227), (1204, 258), (475, 952)],
    [(212, 296), (705, 306), (229, 1001)],
    [(429, 293), (1101, 312), (430, 1000)],
    [(263, 275), (795, 294), (260, 898)],
    [(379, 270), (1020, 302), (402, 907)],
    [(306, 297), (891, 307), (301, 848)],
    [(278, 377), (861, 384), (314, 937)],
    [(224, 425), (795, 430), (255, 995)],
    [(293, 456), (868, 463), (342, 985)],
    [(351, 511), (932, 515), (320, 1052)],
    [(410, 506), (994, 503), (393, 1068)],
    [(297, 571), (874, 559), (304, 1111)],
    [(313, 626), (893, 614), (343, 1229)],
]).transpose(1, 0, 2)


def morph(frame, t, wind):
    pose = smooth(0, 0.37, t) + smooth(0.4, 0.71, t)
    first = min(int(pose), 1)
    pair = slice(first, first+2)
    weights = np.array([1-(pose-first), pose-first])
    relative = (LANDMARKS-CENTRES[:, None])*SCALES[:, None]
    target = np.average(relative[pair], axis=0, weights=weights)
    source = LANDMARKS[pair].transpose(1, 0, 2).reshape(-1, 4)
    warp = RBFInterpolator(target, source, smoothing=10)
    chest = 91 - 30*smooth(0.05, 0.8, t)
    tail = smooth(chest+34, 230, frame.y)
    sway = np.sin(frame.y/32 - TURN*t)*tail*15
    flutter = smooth(19, 100, abs(frame.x-160)) + tail
    x = frame.x - 160 + sway + wind*flutter*6
    y = frame.y - chest + wind*flutter*5
    gy, gx = np.mgrid[-110:211:4, -192:193:4]
    field = warp(np.column_stack((gx.ravel(), gy.ravel()))).reshape(*gx.shape, 4)
    coords = (y+110)/4, (x+192)/4
    maps = [map_coordinates(channel, coords, order=3) for channel in field.transpose(2, 0, 1)]
    rgb, alpha = np.zeros_like(frame.rgb), np.zeros_like(frame.alpha)
    blend = smooth(0.17, 0.83, weights)
    for box, w, u, v in zip(POSES[pair], blend, maps[::2], maps[1::2]):
        if w:
            color, coverage = sample_paint(box, u, v)
            rgb += color*w
            alpha += coverage*w
    return rgb, alpha, chest


def phoenix(frame, t):
    wind = turbulence(frame.x/74, frame.y/88, t*0.93)-0.5
    rgb, alpha, chest = morph(frame, t, wind)
    fire = unmix(rgb, alpha) * (1.2, 1.14, 0.97)
    heat = blurred(rgb[..., 0], 5)
    rising(frame, t, 242, 69, 160, 151, 121, 78)
    frame.light(heat*(0.88 + wind*0.75), "fire", 0.85)
    frame.over(np.clip(fire, 0, 1), alpha)
    frame.light(blurred(rgb[..., 1]**2, 2)*1.4, "fire", 0.31)
    core = np.exp(-((frame.y-chest-3)/18)**2)
    frame.light(rgb[..., 1]**3*core*1.3, "ivory", 0.68)
    dissolve = smooth(0.55, 1, t)
    frame.fade_by(smooth(dissolve-0.28, dissolve+0.23, 0.55+wind+heat*0.43))
    frame.fade(1-smooth(0.51, 1, t))


def fish(frame, t):
    phase = TURN*(t % 1)
    x, y = frame.x-56, frame.y-56
    radius = np.hypot(x, y)
    turn = phase + 0.095*np.sin(phase*2-radius/6)*smooth(12, 40, radius)
    u = (x*np.cos(turn)-y*np.sin(turn))*5.55
    v = (y*np.cos(turn)+x*np.sin(turn))*5.7
    pulse = 1 + 0.055*np.cos(phase*2+v/37)*smooth(18, 40, radius)
    sx, sy = 923+u*pulse, 943+v*pulse
    for ex, ey in [(844, 1021), (968, 905)]:
        dx, dy = sx-ex, sy-ey
        focus = 0.68*np.exp(-(dx**2+dy**2)/22**2)
        sx, sy = sx-dx*focus, sy-dy*focus
    rgb, alpha = sample_paint((655, 660, 1200, 1220), sx, sy)
    jade = smooth(35, -22, u+0.13*v+180*smooth(96, 130, sy-943))
    tint = np.array((1.15, 1.05, 0.86)) + jade[..., None]*(-0.33, 0.14, 0.28)
    paint = unmix(rgb, alpha)*tint
    gleam = smooth(0.78, 1, rgb[..., 1]) * (0.72 + 0.28*np.cos(phase*2+v/49))
    paint += gleam[..., None]*0.25
    glow = blurred(alpha, 3)*0.71
    frame.light(glow*jade, "jade", 0.66)
    frame.light(glow*(1-jade), "gold", 0.66)
    frame.over(np.clip(paint, 0, 1), alpha*0.95)
