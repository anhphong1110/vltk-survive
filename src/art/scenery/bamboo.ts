import type { Rng } from '../../rules/rng'
import { oval, shape, stroke, type Pen } from '../pen'

const LEAVES = ['#243a26', '#2f4a2e', '#3b5a36', '#4a6c40']
const STALKS = [
  { body: '#35543a', light: '#557a4a' },
  { body: '#46603a', light: '#6a8850' },
  { body: '#2c4633', light: '#466b48' },
]

export const between = (rng: Rng, low: number, high: number) => low + rng.next() * (high - low)

export function leaf(pen: Pen, x: number, y: number, angle: number, length: number, color: string): void {
  pen.save()
  pen.translate(x, y)
  pen.rotate(angle)
  const half = length * 0.16
  shape(pen, `M0,0 Q${length * 0.45},${-half} ${length},0 Q${length * 0.45},${half} 0,0 Z`, { fill: color, line: null })
  pen.restore()
}

export function foliage(pen: Pen, rng: Rng, x: number, y: number, clusters: number): void {
  for (let cluster = 0; cluster < clusters; cluster++) {
    const cx = x + between(rng, -28, 28)
    const cy = y + between(rng, -18, 20)
    const color = LEAVES[Math.floor((cluster / clusters) * LEAVES.length)]
    for (let blade = 0; blade < 6; blade++) leaf(pen, cx, cy, between(rng, 0.25, Math.PI - 0.25), between(rng, 12, 24), color)
  }
}

function stalk(pen: Pen, rng: Rng, x: number, base: number, height: number): void {
  const lean = between(rng, -0.1, 0.1)
  const thickness = between(rng, 5, 8)
  const { body, light } = rng.pick(STALKS)
  const top = x + lean * height
  stroke(pen, `M${x},${base} L${top},${base - height}`, '#17241a', thickness + 2)
  stroke(pen, `M${x},${base} L${top},${base - height}`, body, thickness)
  stroke(pen, `M${x - thickness * 0.2},${base} L${top - thickness * 0.2},${base - height}`, light, thickness * 0.25)
  for (let up = between(rng, 14, 24); up < height; up += between(rng, 18, 28)) {
    const at = x + lean * up
    stroke(pen, `M${at - thickness / 2 - 1},${base - up} L${at + thickness / 2 + 1},${base - up}`, '#7a8a52', 1.5)
    if (rng.next() < 0.3) {
      const side = rng.next() < 0.5 ? 0 : Math.PI
      for (let blade = 0; blade < 3; blade++) leaf(pen, at, base - up, side + between(rng, -0.3, 0.8), between(rng, 12, 20), rng.pick(LEAVES))
    }
  }
  foliage(pen, rng, top, base - height, 6)
}

export function clump(pen: Pen, rng: Rng, x: number, base: number, height: number): void {
  oval(pen, x, base + 3, 26, 8, { fill: '#241d19', line: null })
  for (let index = 0; index < 4; index++) {
    stalk(pen, rng, x + (index - 1.5) * between(rng, 7, 11), base + between(rng, -5, 5), height * between(rng, 0.7, 1.15))
  }
}
