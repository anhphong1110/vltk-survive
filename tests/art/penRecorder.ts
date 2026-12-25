import type { Pen } from '../../src/art/pen'
import type { Point } from '../../src/sim/arena'

export interface Mark {
  kind: 'fill' | 'stroke'
  points: Point[]
  style: string
  alpha: number
  round: boolean
}

type Matrix = [number, number, number, number, number, number]

const RIM = Array.from({ length: 16 }, (_, step) => [Math.cos((step / 8) * Math.PI), Math.sin((step / 8) * Math.PI)])
const SAMPLES_PER_UNIT = 3

function gradient(type: 'linear' | 'radial') {
  const stops: string[] = []
  return { addColorStop: (_at: number, color: string) => void stops.push(color), toString: () => `${type}(${stops.join()})` }
}

export function recordPen(draw: (pen: Pen) => void): Mark[] {
  const marks: Mark[] = []
  let matrix: Matrix = [1, 0, 0, 1, 0, 0]
  let path: Point[] = []
  let round = false
  const saved: { matrix: Matrix; alpha: number }[] = []

  const place = (x: number, y: number): Point => {
    const [a, b, c, d, e, f] = matrix
    return { x: a * x + c * y + e, y: b * x + d * y + f }
  }
  const add = (...values: number[]) => {
    for (let index = 0; index < values.length; index += 2) path.push(place(values[index], values[index + 1]))
  }
  const transform = (a: number, b: number, c: number, d: number, e: number, f: number) => {
    const [p, q, r, s, t, u] = matrix
    matrix = [p * a + r * b, q * a + s * b, p * c + r * d, q * c + s * d, p * e + r * f + t, q * e + s * f + u]
  }
  const mark = (kind: Mark['kind'], style: unknown) =>
    marks.push({ kind, points: [...path], style: String(style), alpha: pen.globalAlpha, round })

  const pen: Pen = {
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    save: () => void saved.push({ matrix, alpha: pen.globalAlpha }),
    restore: () => {
      const state = saved.pop()!
      matrix = state.matrix
      pen.globalAlpha = state.alpha
    },
    translate: (x, y) => transform(1, 0, 0, 1, x, y),
    scale: (x, y) => transform(x, 0, 0, y, 0, 0),
    rotate: (angle) => transform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0),
    beginPath: () => {
      path = []
      round = false
    },
    closePath: () => {},
    moveTo: add,
    lineTo: add,
    quadraticCurveTo: add,
    ellipse: (x: number, y: number, rx: number, ry: number) => {
      round = true
      for (const [dx, dy] of RIM) add(x + dx * rx, y + dy * ry)
    },
    fill: () => void mark('fill', pen.fillStyle),
    stroke: () => void mark('stroke', pen.strokeStyle),
    createLinearGradient: () => gradient('linear'),
    createRadialGradient: () => gradient('radial'),
  }
  draw(pen)
  return marks
}

function covers(points: readonly Point[], x: number, y: number): boolean {
  let inside = false
  for (let index = 0, last = points.length - 1; index < points.length; last = index++) {
    const a = points[index]
    const b = points[last]
    if (a.y > y !== b.y > y && x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)) inside = !inside
  }
  return inside
}

export function visibleSamples(marks: readonly Mark[], width: number, height: number): (Mark | undefined)[] {
  const solid = marks.filter((mark) => mark.kind === 'fill' && !mark.style.startsWith('radial'))
  const samples = new Array<Mark | undefined>(width * height * SAMPLES_PER_UNIT ** 2)
  const columns = width * SAMPLES_PER_UNIT
  for (const mark of solid) {
    const { left, right, top, bottom } = boundsOf([mark])
    for (let row = Math.max(0, Math.floor(top * SAMPLES_PER_UNIT)); row < Math.min(height, bottom) * SAMPLES_PER_UNIT; row++) {
      for (let column = Math.max(0, Math.floor(left * SAMPLES_PER_UNIT)); column < Math.min(width, right) * SAMPLES_PER_UNIT; column++) {
        const x = (column + 0.5) / SAMPLES_PER_UNIT
        const y = (row + 0.5) / SAMPLES_PER_UNIT
        if (covers(mark.points, x, y)) samples[row * columns + column] = mark
      }
    }
  }
  return samples
}

export function luminanceOf(style: string): number {
  const colors = style.match(/#[0-9a-f]{6}/gi)!
  const total = colors.reduce((sum, color) => {
    const value = Number.parseInt(color.slice(1), 16)
    return sum + 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255)
  }, 0)
  return total / colors.length
}

export function boundsOf(marks: readonly Mark[]) {
  const points = marks.flatMap((mark) => mark.points)
  return {
    left: Math.min(...points.map((point) => point.x)),
    right: Math.max(...points.map((point) => point.x)),
    top: Math.min(...points.map((point) => point.y)),
    bottom: Math.max(...points.map((point) => point.y)),
  }
}
