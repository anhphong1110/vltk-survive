import type { Rng } from '../../rules/rng'
import { dot, ellipse, type Raster } from './raster'

export interface StoneColors {
  shadow: number
  edge: number
  body: number
  light: number
  cap: number
}

export function between(rng: Rng, min: number, max: number): number {
  return min + rng.next() * (max - min)
}

export function scatter(raster: Raster, rng: Rng, count: number, place: (x: number, y: number) => void): void {
  for (let item = 0; item < count; item++) place(between(rng, 0, raster.width), between(rng, 0, raster.height))
}

export function valueNoise(rng: Rng, width: number, height: number, cell: number): (x: number, y: number) => number {
  const columns = Math.ceil(width / cell) + 2
  const values = Array.from({ length: columns * (Math.ceil(height / cell) + 2) }, () => rng.next())
  const smooth = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => {
    const column = Math.floor(x / cell)
    const row = Math.floor(y / cell)
    const u = smooth(x / cell - column)
    const v = smooth(y / cell - row)
    const at = row * columns + column
    const top = values[at] + (values[at + 1] - values[at]) * u
    const bottom = values[at + columns] + (values[at + columns + 1] - values[at + columns]) * u
    return top + (bottom - top) * v
  }
}

export function block(raster: Raster, x: number, y: number, width: number, height: number, color: number, alpha = 1): void {
  for (let down = 0; down < height; down++) {
    for (let across = 0; across < width; across++) dot(raster, x + across, y + down, color, alpha)
  }
}

export function glow(raster: Raster, cx: number, cy: number, rx: number, ry: number, color: number, strength: number): void {
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      const distance = Math.hypot(x / rx, y / ry)
      if (distance < 1) dot(raster, cx + x, cy + y, color, strength * (1 - distance))
    }
  }
}

export function stone(raster: Raster, rng: Rng, x: number, y: number, rx: number, tall: boolean, colors: StoneColors): void {
  const ry = rx * (tall ? 0.7 : 0.5)
  ellipse(raster, x + 3, y + ry * 0.6, rx + 2, ry, colors.shadow, 0.55)
  ellipse(raster, x, y, rx + 1, ry + 1, colors.edge)
  ellipse(raster, x, y, rx, ry, colors.body)
  ellipse(raster, x - rx * 0.22, y - ry * 0.3, rx * 0.6, ry * 0.5, colors.light)
  for (let speck = 0; speck < rx * 2; speck++) {
    const px = x + between(rng, -rx, rx) * 0.7
    const py = y + between(rng, -ry, ry) * 0.7
    dot(raster, px, py, rng.next() < 0.5 ? colors.edge : colors.light, 0.7)
  }
  if (tall) ellipse(raster, x + between(rng, -rx, rx) * 0.3, y - ry * 0.65, rx * 0.55, ry * 0.3, colors.cap)
}

export function shadeBorders(raster: Raster, color: number): void {
  const { width, height } = raster
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const edge = Math.min(x, width - 1 - x, y * 1.4, (height - 1 - y) * 1.4)
      if (edge < 90) dot(raster, x, y, color, 0.5 * (1 - edge / 90) ** 2)
    }
  }
}
