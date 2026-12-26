from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

SCALE = 2
TURN = 2 * np.pi

RAMPS = {
    "ivory": [(0.0, (214, 176, 92)), (0.3, (246, 220, 142)), (0.6, (255, 245, 206)), (1.0, (255, 255, 250))],
    "gold": [(0.0, (150, 92, 10)), (0.35, (214, 158, 30)), (0.7, (255, 222, 104)), (1.0, (255, 252, 226))],
    "straw": [(0.0, (142, 128, 18)), (0.35, (214, 200, 46)), (0.7, (248, 240, 122)), (1.0, (255, 255, 232))],
    "smoke": [(0.0, (118, 100, 44)), (0.4, (190, 170, 88)), (0.75, (234, 220, 152)), (1.0, (255, 251, 226))],
    "ember": [(0.0, (120, 26, 6)), (0.35, (226, 84, 18)), (0.7, (255, 176, 70)), (1.0, (255, 246, 214))],
    "jade": [(0.0, (8, 88, 40)), (0.35, (40, 176, 84)), (0.7, (142, 246, 158)), (1.0, (240, 255, 236))],
    "azure": [(0.0, (12, 70, 160)), (0.35, (40, 152, 236)), (0.7, (134, 232, 255)), (1.0, (242, 254, 255))],
    "dust": [(0.0, (92, 74, 48)), (0.4, (164, 138, 94)), (0.75, (222, 200, 152)), (1.0, (255, 246, 214))],
    "mist": [(0.0, (92, 94, 92)), (0.5, (150, 152, 146)), (1.0, (226, 226, 216))],
    "violet": [(0.0, (62, 34, 110)), (0.4, (140, 92, 214)), (0.75, (214, 180, 255)), (1.0, (252, 246, 255))],
}


def colored(ramp, level):
    stops = RAMPS[ramp]
    at = [stop for stop, _ in stops]
    level = np.clip(level, 0, 1)
    return np.stack([np.interp(level, at, [color[c] / 255 for _, color in stops]) for c in range(3)], axis=-1)


class Frame:
    def __init__(self, width, height):
        self.w, self.h = width, height
        self.shape = (height * SCALE, width * SCALE)
        self.rgb = np.zeros((*self.shape, 3))
        self.alpha = np.zeros(self.shape)
        ys, xs = np.mgrid[0 : self.shape[0], 0 : self.shape[1]]
        self.x, self.y = (xs + 0.5) / SCALE, (ys + 0.5) / SCALE

    def light(self, level, ramp="ivory", strength=1.0):
        level = np.maximum(level, 0)
        alpha = np.clip(level * 1.35, 0, 1) * strength
        self.over(colored(ramp, level), alpha)

    def over(self, color, alpha):
        alpha = np.clip(alpha, 0, 1)
        self.rgb = np.asarray(color) * alpha[..., None] + self.rgb * (1 - alpha[..., None])
        self.alpha = alpha + self.alpha * (1 - alpha)

    def fade(self, share):
        self.rgb = self.rgb * share
        self.alpha = self.alpha * share

    def keep_inside(self, margin=5):
        edge = np.minimum.reduce([self.x, self.y, self.w - self.x, self.h - self.y])
        self.fade_by(np.clip((edge - 1.5) / margin, 0, 1))

    def fade_by(self, mask):
        self.rgb = self.rgb * mask[..., None]
        self.alpha = self.alpha * mask

    def image(self):
        self.keep_inside()
        small = lambda plane: plane.reshape(self.h, SCALE, self.w, SCALE).mean(axis=(1, 3))
        alpha = small(self.alpha)
        rgb = np.stack([small(self.rgb[..., c]) for c in range(3)], axis=-1)
        plain = rgb / np.maximum(alpha, 1e-3)[..., None]
        pixels = np.dstack([np.clip(plain, 0, 1), np.clip(alpha, 0, 1)])
        return Image.fromarray((pixels * 255 + 0.5).astype(np.uint8), "RGBA")


def strokes(frame, paths, blur=0.0):
    plane = Image.new("L", (frame.shape[1], frame.shape[0]), 0)
    pen = ImageDraw.Draw(plane)
    for path, width, value in paths:
        points = [(x * SCALE, y * SCALE) for x, y in path]
        thick = max(1, round(width * SCALE))
        pen.line(points, fill=round(255 * value), width=thick, joint="curve")
    level = np.asarray(plane, dtype=float) / 255
    return gaussian_filter(level, blur * SCALE) if blur else level


def blurred(level, radius):
    return gaussian_filter(level, radius * SCALE)


def spot(frame, x, y, radius, squash=1.0):
    return np.exp(-(((frame.x - x) / radius) ** 2 + ((frame.y - y) / (radius * squash)) ** 2))


def ellipse_ring(frame, x, y, rx, ry, width):
    distance = np.hypot((frame.x - x) / max(rx, 0.1), (frame.y - y) / max(ry, 0.1))
    return np.exp(-(((distance - 1) * min(rx, ry) / width) ** 2))


def star(frame, x, y, reach, width=1.2, turn=0.0):
    dx, dy = frame.x - x, frame.y - y
    along, across = dx * np.cos(turn) + dy * np.sin(turn), -dx * np.sin(turn) + dy * np.cos(turn)
    ray = lambda a, b: np.exp(-np.abs(b) / width) * np.clip(1 - np.abs(a) / reach, 0, 1) ** 2
    return ray(along, across) + ray(across, along)


def periodic_noise(seed, size=256, roughness=1.6, stretch=1.0):
    rng = np.random.default_rng(seed)
    spectrum = np.fft.fft2(rng.normal(size=(size, size)))
    fy, fx = np.meshgrid(np.fft.fftfreq(size) * size, np.fft.fftfreq(size) * size, indexing="ij")
    distance = np.hypot(fx * stretch, fy)
    distance[0, 0] = 1
    field = np.fft.ifft2(spectrum * distance**-roughness * (distance > 1.5)).real
    ranks = field.ravel().argsort().argsort().reshape(field.shape)
    return ranks / ranks.max()


def sample(noise, u, v):
    size = noise.shape[0]
    return map_coordinates(noise, [np.mod(v, 1) * size, np.mod(u, 1) * size], order=1, mode="grid-wrap")


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def puffs(frame, clumps, ramp, age, strength=1.0):
    grain = periodic_noise(58, roughness=1.7)
    for number, (x, y, radius) in enumerate(clumps):
        dx, dy = (frame.x - x) / radius, (frame.y - y) / (radius * 0.86)
        curl = sample(grain, frame.x / 150 + number * 0.37 + age * 0.1, frame.y / 150 - age * 0.16) - 0.5
        distance = np.hypot(dx, dy) + 0.85 * curl
        tone = 0.56 - 0.34 * dy - 0.12 * dx + 0.55 * curl
        frame.over(colored(ramp, tone), smooth(1.0, 0.25, distance) * strength)


def save_sheet(frames, path: Path, columns):
    images = [frame.image() for frame in frames]
    w, h = images[0].size
    rows = -(-len(images) // columns)
    sheet = Image.new("RGBA", (columns * w, rows * h))
    for index, image in enumerate(images):
        sheet.paste(image, (index % columns * w, index // columns * h))
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path, "WEBP", quality=86, alpha_quality=92, method=6)
    return sheet.size
