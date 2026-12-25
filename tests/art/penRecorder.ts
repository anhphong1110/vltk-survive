import type { Pen } from '../../src/art/pen'
import type { Point } from '../../src/sim/arena'

export interface Mark {
  kind: 'fill' | 'stroke'
  points: Point[]
  style: string
  alpha: number
}

type Matrix = [number, number, number, number, number, number]

const CORNERS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

function gradient(type: 'linear' | 'radial') {
  const stops: string[] = []
  return { addColorStop: (_at: number, color: string) => void stops.push(color), toString: () => `${type}(${stops.join()})` }
}

export function recordPen(draw: (pen: Pen) => void): Mark[] {
  const marks: Mark[] = []
  let matrix: Matrix = [1, 0, 0, 1, 0, 0]
  let path: Point[] = []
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
    marks.push({ kind, points: [...path], style: String(style), alpha: pen.globalAlpha })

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
    },
    closePath: () => {},
    moveTo: add,
    lineTo: add,
    quadraticCurveTo: add,
    ellipse: (x: number, y: number, rx: number, ry: number) => {
      for (const [dx, dy] of CORNERS) add(x + dx * rx, y + dy * ry)
    },
    fill: () => void mark('fill', pen.fillStyle),
    stroke: () => void mark('stroke', pen.strokeStyle),
    createLinearGradient: () => gradient('linear'),
    createRadialGradient: () => gradient('radial'),
  }
  draw(pen)
  return marks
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
