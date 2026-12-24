import type { Rng } from '../../rules/rng'
import { dot, ellipse, type Raster } from './raster'

const STALK = { edge: 0x16231a, shade: 0x243a27, body: 0x35543a, light: 0x4b6e45, node: 0x6b7a48 }
const LEAVES = [0x1d3524, 0x27462c, 0x335834, 0x42693b]

export function between(rng: Rng, min: number, max: number): number {
  return min + rng.next() * (max - min)
}

export function stalk(raster: Raster, rng: Rng, x: number, base: number, height: number): void {
  const lean = between(rng, -0.09, 0.09)
  const thickness = rng.next() < 0.5 ? 5 : 7
  ellipse(raster, x + 3, base + 1, thickness + 3, 3, 0x0a0f0c, 0.55)
  const joint = Math.round(between(rng, 16, 24))
  for (let up = 0; up < height; up++) {
    const left = x + lean * up - thickness / 2
    for (let across = -1; across <= thickness; across++) dot(raster, left + across, base - up, stalkColor(across, thickness, up % joint))
    if (up % joint === 0 && up > 0 && rng.next() < 0.4) sprig(raster, rng, left + (rng.next() < 0.5 ? 0 : thickness), base - up)
  }
  foliage(raster, rng, x + lean * height, base - height, 9)
}

function stalkColor(across: number, thickness: number, fromNode: number): number {
  if (across < 0 || across >= thickness) return STALK.edge
  if (fromNode === 0) return STALK.edge
  if (fromNode === 1) return STALK.node
  if (across === 1) return STALK.light
  return across >= thickness - 2 ? STALK.shade : STALK.body
}

export function leaf(raster: Raster, x: number, y: number, angle: number, length: number, color: number, alpha = 1): void {
  for (let step = 0; step < length; step++) {
    const px = x + Math.cos(angle) * step
    const py = y + Math.sin(angle) * step
    dot(raster, px, py, color, alpha)
    if (step > 1 && step < length - 3) dot(raster, px, py + 1, color, alpha * 0.85)
  }
}

function sprig(raster: Raster, rng: Rng, x: number, y: number): void {
  const side = rng.next() < 0.5 ? 0 : Math.PI
  for (let blade = 0; blade < 3; blade++) {
    leaf(raster, x, y, side + between(rng, -0.2, 0.9), between(rng, 8, 14), rng.pick(LEAVES))
  }
}

export function foliage(raster: Raster, rng: Rng, x: number, y: number, clusters: number): void {
  for (let cluster = 0; cluster < clusters; cluster++) {
    const cx = x + between(rng, -26, 26)
    const cy = y + between(rng, -16, 18)
    const color = LEAVES[Math.min(LEAVES.length - 1, Math.floor((cluster / clusters) * LEAVES.length))]
    for (let blade = 0; blade < 7; blade++) {
      leaf(raster, cx, cy, between(rng, 0.25, Math.PI - 0.25), between(rng, 8, 15), color)
    }
  }
}

export function shoot(raster: Raster, rng: Rng, x: number, y: number): void {
  const height = Math.round(between(rng, 12, 18))
  const lean = between(rng, -0.25, 0.25)
  ellipse(raster, x + 2, y + 1, 6, 2.5, 0x0a0f0c, 0.45)
  for (let up = 0; up < height; up++) {
    const half = Math.round(((height - up) / height) * 2.6)
    for (let across = -half; across <= half; across++) {
      const scale = (up + Math.abs(across)) % 5 === 0
      dot(raster, x + across + lean * up, y - up, scale ? 0x2a2a1a : across < 0 ? 0x55603a : 0x3b472b)
    }
  }
  leaf(raster, x + lean * height, y - height, -Math.PI / 2 + lean * 3, 5, 0x57743c)
}

export function stump(raster: Raster, x: number, y: number): void {
  ellipse(raster, x + 3, y + 7, 10, 4, 0x0a0f0c, 0.45)
  for (let down = 0; down < 7; down++) {
    for (let across = -5; across <= 5; across++) dot(raster, x + across, y + down, across > 1 ? STALK.shade : STALK.body)
  }
  ellipse(raster, x, y, 5, 3, STALK.node)
  ellipse(raster, x, y, 3, 1.6, 0x2a3320)
}
