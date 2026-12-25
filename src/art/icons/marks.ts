import { ink, sideLight, trace, type Pen } from '../pen'
import type { Point } from '../../sim/arena'

export type Draw = (pen: Pen) => void

export type Ramp = readonly [string, string, string]

export const GOLD: Ramp = ['#fff0b0', '#f0c050', '#a86f20']
export const BRONZE: Ramp = ['#f0c088', '#c07a3a', '#6f3f1c']
export const WOOD: Ramp = ['#e0b078', '#a8713c', '#684020']
export const IRON: Ramp = ['#e8eef4', '#98a6b6', '#4e5a6a']
export const CLOTH: Ramp = ['#f4ead0', '#c8b48c', '#877250']
export const RED: Ramp = ['#ff9a78', '#d8432c', '#84201a']
export const BLUE: Ramp = ['#b8e4ff', '#4a9ae8', '#22528c']
export const GREEN: Ramp = ['#c4f0a8', '#5fb454', '#2c6a32']
export const BONE: Ramp = ['#ffffff', '#ece4cc', '#a89c80']

const LINE = 0.9

export function path(pen: Pen, data: string, [light, mid, dark]: Ramp): void {
  trace(pen, data)
  ink(pen, { fill: sideLight(pen, 3, 21, [light, mid, dark]), width: LINE })
}

export function polygon(pen: Pen, points: readonly number[], ramp: Ramp): void {
  const [x, y, ...rest] = points
  const lines: string[] = []
  for (let index = 0; index < rest.length; index += 2) lines.push(`L${rest[index]} ${rest[index + 1]}`)
  path(pen, `M${x} ${y}${lines.join('')}Z`, ramp)
}

const around = (x: number, y: number, rx: number, ry: number, steps: number, from = 0, sweep = Math.PI * 2): Point[] =>
  Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + (sweep * step) / steps
    return { x: x + Math.cos(angle) * rx, y: y + Math.sin(angle) * ry }
  })

const flat = (points: readonly Point[]) => points.flatMap((point) => [point.x, point.y])

export function disc(pen: Pen, x: number, y: number, rx: number, ramp: Ramp, ry = rx): void {
  polygon(pen, flat(around(x, y, rx, ry, 20)), ramp)
}

export function ring(pen: Pen, x: number, y: number, outer: number, inner: number, ramp: Ramp, squash = 1): void {
  polygon(pen, flat([...around(x, y, outer, outer * squash, 24), ...around(x, y, inner, inner * squash, 24).reverse()]), ramp)
}

export function arc(pen: Pen, x: number, y: number, outer: number, inner: number, from: number, sweep: number, ramp: Ramp): void {
  polygon(pen, flat([...around(x, y, outer, outer, 14, from, sweep), ...around(x, y, inner, inner, 14, from, sweep).reverse()]), ramp)
}

export function bar(pen: Pen, x1: number, y1: number, x2: number, y2: number, width: number, ramp: Ramp): void {
  const length = Math.hypot(x2 - x1, y2 - y1)
  const sideX = ((y1 - y2) / length) * (width / 2)
  const sideY = ((x2 - x1) / length) * (width / 2)
  polygon(pen, [x1 + sideX, y1 + sideY, x2 + sideX, y2 + sideY, x2 - sideX, y2 - sideY, x1 - sideX, y1 - sideY], ramp)
}
